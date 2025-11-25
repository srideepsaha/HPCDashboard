from __future__ import annotations
from typing import Optional, List, Any, Dict, Tuple

from fastapi import APIRouter, HTTPException, Query, UploadFile, File, Body, Depends
from fastapi.responses import StreamingResponse
from fastapi.encoders import jsonable_encoder
from ..storage import insert_json_rows, fetch_json_rows, execute_sql, fetch_sql
import json
import asyncio
import re
from collections import defaultdict
from datetime import datetime, timezone, date, timedelta
from decimal import Decimal  # added for timestamp fix
from app.auth import clerk_auth_guard, _is_admin, _identity, ingest_or_clerk_guard

router = APIRouter(tags=["jobs"])

# =========================
# Live subscribers (SSE)
# =========================

_job_subs: dict[str, set[asyncio.Queue]] = defaultdict(set)
_overview_subs: list[dict] = []  # [{"q": queue, "user": str|None, "is_admin": bool}]


async def _broadcast_rows(rows: list[dict]):
    """Fan out raw rows to per-job subscribers + ping overview."""
    job_last_row: dict[str, dict] = {}

    for r in rows:
        jid = r.get("job_id")
        if not jid:
            continue

        # persist notifications for job_start/job_end
        try:
            _insert_user_notification_from_row(r)
        except Exception:
            # don't let notifications break streams
            pass

        # per-job SSE subscribers
        for q in list(_job_subs.get(jid, [])):
            try:
                q.put_nowait(r)
            except asyncio.QueueFull:
                pass

        # remember last row for this job_id
        job_last_row[jid] = r

    # overview SSE: send one card per job, enriched with the last ingested row
    for jid, src_row in job_last_row.items():
        await _broadcast_overview_card(jid, src_row)



async def _broadcast_overview_card(job_id: str, src_row: Optional[dict] = None):
    """Emit one row from vw_job_overview for dashboards/toasts."""
    rows = fetch_json_rows(
        "vw_job_overview", where_sql="job_id = %s", params=[job_id], order_sql="LIMIT 1"
    )
    if not rows:
        return
    card = rows[0]

    # NEW: annotate card with event/exit info from the ingest row if present
    if src_row:
        for key in ("event", "exit_status", "exit_reason", "su_actual"):
            if key in src_row and src_row[key] is not None:
                card[key] = src_row[key]

    for sub in list(_overview_subs):
        q, user, is_admin = sub["q"], sub["user"], sub["is_admin"]
        if is_admin or card.get("user_id") == user:
            try:
                q.put_nowait(card)
            except asyncio.QueueFull:
                pass


def _sse_response(gen):
    """Common SSE response with anti-buffering headers for proxies/CDNs."""
    return StreamingResponse(
        gen,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/jobs/{job_id}/stream", summary="SSE: per-job live rows")
async def job_stream(
    job_id: str, credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    if not credentials:
        raise HTTPException(401, "Auth required")

    # User check: non-admin must own the job
    decoded = credentials.decoded
    user_id = _identity(decoded)
    is_admin = _is_admin(decoded)
    if not is_admin:
        allowed = fetch_json_rows(
            "vw_job_overview",
            where_sql="job_id = %s AND user_id = %s",
            params=[job_id, user_id],
            order_sql="LIMIT 1",
        )
        if not allowed:
            raise HTTPException(403, "Not authorised")

    q: asyncio.Queue = asyncio.Queue(maxsize=1000)
    _job_subs[job_id].add(q)

    async def gen():
        try:
            yield ":ok\n\n"
            while True:
                row = await q.get()
                safe_row = jsonable_encoder(row)
                yield f"data: {json.dumps(safe_row)}\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            _job_subs[job_id].discard(q)

    return _sse_response(gen())


@router.get("/jobs/stream", summary="SSE: overview (cards) for new/updated jobs")
async def jobs_overview_stream(
    credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None,
):
    # User check
    if not credentials:
        raise HTTPException(401, "Auth required")

    decoded = credentials.decoded
    user_id = _identity(decoded)
    is_admin = _is_admin(decoded)

    q: asyncio.Queue = asyncio.Queue(maxsize=1000)
    _overview_subs.append({"q": q, "user": user_id, "is_admin": is_admin})

    async def gen():
        try:
            yield ":ok\n\n"
            while True:
                card = await q.get()
                safe_card = jsonable_encoder(card)
                yield f"data: {json.dumps(safe_card)}\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            try:
                _overview_subs.remove({"q": q, "user": user_id, "is_admin": is_admin})
            except ValueError:
                _overview_subs[:] = [s for s in _overview_subs if s.get("q") is not q]

    return _sse_response(gen())


# =========================
# Helpers
# =========================

def _insert_user_notification_from_row(row: dict):
    """
    Persist a notification for a job_start/job_end row into hpc_user_notification.
    Expects:
      - row['user_id']   (string user name, e.g. 'ss5270')
      - row['job_id']
      - row['event'] in {'job_start', 'job_end'}
      - optionally row['exit_status']
    """
    user_id = (row.get("user_id") or "").strip()
    job_id = (row.get("job_id") or "").strip()
    event = row.get("event")

    if not user_id or not job_id or event not in ("job_start", "job_end"):
        return  # nothing to do

    # Build the message + job_status we want to store
    if event == "job_start":
        message = f"Job {job_id} has started and is now running."
        # job_status = "active"
    else:  # job_end
        exit_status = row.get("exit_status")
        success = False
        try:
            success = (exit_status is not None and int(exit_status) == 0)
        except Exception:
            success = False
        status_text = "completed successfully" if success else "finished with errors"
        message = f"Job {job_id} {status_text}."
        # job_status = "completed" if success else "incomplete"

    # Insert into hpc_user_notification, resolving uid + jid from user_id / job_id
    try:
        execute_sql(
            """
            INSERT INTO hpc_user_notification (uid, message, related_id, created_at, read)
            SELECT u.uid, %s, j.jid, NOW(), false
            FROM hpc_user u
            LEFT JOIN hpc_job j ON j.job_id = %s
            WHERE u.user_id = %s
            """,
            (message, job_id, user_id),
        )
    except Exception:
        # Never break ingest/SSE if notifications fail
        pass

def _last_end_from_overview(job_id: str) -> Optional[dict]:
    rows = fetch_json_rows(
        "vw_job_overview",
        where_sql="job_id = %s",
        params=[job_id],
        order_sql="LIMIT 1",
    )
    if not rows:
        return None
    o = rows[0]
    # If the view doesn’t expose these yet, update the view to include them.
    return {
        "t": _to_epoch_seconds(o.get("end_t")),
        "su_actual": o.get("su_actual"),
        "exit_status": o.get("exit_status"),
        "exit_reason": o.get("exit_reason"),
    }

def _job_exists(job_id: str) -> bool:
    rows = fetch_json_rows(
        "vw_job_overview", where_sql="job_id = %s", params=[job_id], order_sql="LIMIT 1"
    )
    return bool(rows)


def _parse_bulk_raw(raw: str) -> list[dict]:
    # Try strict JSON first (object or array). Otherwise NDJSON.
    try:
        obj = json.loads(raw)
        rows = obj if isinstance(obj, list) else [obj]
    except Exception:
        try:
            rows = [json.loads(ln) for ln in raw.splitlines() if ln.strip()]
        except Exception:
            raise HTTPException(400, "No valid JSON objects found")
    if not rows:
        raise HTTPException(400, "No valid JSON objects found")

    # Validate each row is dict and has job_id
    # Can comment out this block of code if there are performance issues
    for i, r in enumerate(rows):
        if not isinstance(r, dict):
            raise HTTPException(400, f"Record at index {i} is not a JSON object")
        if not isinstance(r.get("job_id"), str) or not r["job_id"].strip():
            raise HTTPException(400, f"Record at index {i} missing valid 'job_id'")
    return rows


def _job_started(rows: list[dict]):
    # For each job_id, ensure either the job already exists, or the first record for that job within this payload is a job_start.
    first_seen: dict[str, dict] = {}  # first record for the job_id from this batch
    jobs_not_started: list[str] = []
    for r in rows:
        jid = r["job_id"]
        if jid not in first_seen:
            first_seen[jid] = r

    for jid, first in first_seen.items():
        if _job_exists(jid):
            continue
        if first.get("event") != "job_start":
            jobs_not_started.append(jid)

    if jobs_not_started:
        raise HTTPException(
            status_code=400,
            detail={
                "error": f"Job {', '.join(jobs_not_started)} has no prior job_start; insert a job_start record first."
            },
        )


def _ingest_common(raw: str, credentials):
    # check format
    rows = _parse_bulk_raw(raw)
    # non-admin users may only upload their job records
    if credentials:
        _enforce_user_upload_scope(rows, credentials.decoded)
    # enforce first-record rule per job_id
    _job_started(rows)

    # if all ok, ingest the record
    count = insert_json_rows("job_insert_buffer", rows)

    try:
        loop = asyncio.get_running_loop()
        loop.create_task(_broadcast_rows(rows))
    except RuntimeError:
        pass

    return {"inserted": count}


def _add_user_scope(conds: List[str], params: List[Any], decoded: dict):
    # Apply row-level access control based on JWT (user sees only their rows unless admin).
    if not _is_admin(decoded):
        user_id = _identity(decoded)
        if not user_id:
            raise HTTPException(403, "Missing username in token")
        conds.append("user_id = %s")
        params.append(user_id)


def _enforce_user_upload_scope(rows: List[dict], decoded: dict):
    # Non-admin users may only ingest records that belong to their own user_id.
    if _is_admin(decoded):
        return  # admins can ingest anything

    user = _identity(decoded)
    if not user:
        raise HTTPException(403, "Missing username in token")

    unauthorised: List[dict] = []

    for idx, r in enumerate(rows):
        jid = r.get("job_id")
        row_user = (r.get("user_id") or "").strip()

        if row_user != user:
            unauthorised.append(
                {
                    "index": idx,
                    "job_id": jid,
                    "row_user_id": row_user,
                    "logged_in_user_id": user,
                }
            )

    if unauthorised:
        raise HTTPException(
            status_code=403,
            detail={
                "error": "Non-admin users may only ingest their own job records.",
                "violations": unauthorised,
            },
        )


def _paginate(page: int, page_size: int) -> Tuple[int, int]:
    p = 1 if page < 1 else page
    s = 1 if page_size < 1 else min(page_size, 200)
    return (p - 1) * s, s


def _sort_clause(sort_by: str, sort_dir: str, allowed: Dict[str, str]) -> str:
    col = allowed.get(sort_by, "job_id")
    direction = "DESC" if str(sort_dir).lower() == "desc" else "ASC"
    return f"ORDER BY {col} {direction}"


def _to_bytes(mem_val):
    """Prefer numeric bytes, else parse strings like '4294967296b', '4096mb', '4gb'."""
    if isinstance(mem_val, (int, float)):
        return int(mem_val)
    if isinstance(mem_val, str):
        s = mem_val.strip().lower()
        try:
            num = float("".join(ch for ch in s if (ch.isdigit() or ch == ".")))
        except Exception:
            return None
        if s.endswith("gb"):
            return int(num * 1024**3)
        if s.endswith("mb"):
            return int(num * 1024**2)
        if s.endswith("kb"):
            return int(num * 1024)
        return int(num)
    return None


def _normalize_allowed(val) -> List[int]:
    """Ensure allowed_cpus is a list[int]."""
    if isinstance(val, list):
        return [int(v) for v in val if v is not None]
    if isinstance(val, str):
        s = val.strip()
        try:
            arr = json.loads(s)
            if isinstance(arr, list):
                return [int(v) for v in arr if v is not None]
        except Exception:
            pass
        if "," in s:
            parts = [p.strip() for p in s.split(",")]
            out = []
            for p in parts:
                try:
                    out.append(int(float(p)))
                except Exception:
                    pass
            return out
    return []


# --- CPU helpers (match your definitions) ---------------------------------- #
def _efficiency_sum(row) -> Optional[float]:
    """
    Return the SUM of per-CPU percentages (0..100*ncpus).
    - If system_percpu_pct exists, sum it.
    - Else, if row provides a ratio (0..1) via system_cpu_efficiency_display exposed
      as 'system_cpu_efficiency' in the view, convert back to sum = ratio * ncpus * 100.
    - Else return None.
    """
    spp = row.get("system_percpu_pct")
    if isinstance(spp, list) and spp:
        try:
            vals = [float(x) for x in spp if x is not None]
            return sum(vals) if vals else None
        except Exception:
            pass

    eff = row.get("system_cpu_efficiency")
    if eff is not None:
        try:
            eff = float(eff)
        except (TypeError, ValueError):
            eff = None

        if eff is not None:
            ncpus = len(_normalize_allowed(row.get("allowed_cpus")))
            # Heuristic: view gives 0..1 display ratio; real sum can exceed 100 if ncpus>1
            if ncpus > 0 and eff <= 1.5:
                return eff * ncpus * 100.0
            # If it's already a large number, assume caller sent the sum already
            return eff

    return None


def _per_sample_cpu_pct(row) -> Optional[float]:
    """
    Per your rule:
      - percentage per sample = sum(system_percpu_pct) / len(system_percpu_pct)
      - if per-CPU array missing, use (efficiency_sum / ncpus)
    """
    spp = row.get("system_percpu_pct")
    if isinstance(spp, list) and len(spp) > 0:
        try:
            vals = [float(x) for x in spp if x is not None]
            if not vals:
                return None
            return (sum(vals) / len(vals))
        except Exception:
            pass

    eff_sum = _efficiency_sum(row)
    if eff_sum is not None:
        try:
            ncpus = len(_normalize_allowed(row.get("allowed_cpus")))
            if ncpus > 0:
                return eff_sum / ncpus
        except Exception:
            return None
    return None
# --------------------------------------------------------------------------- #


# --- Fixed timestamp normalization ----------------------------------------- #
def _to_epoch_seconds(val) -> Optional[float]:
    """
    Convert DB 't' values to epoch seconds (UTC).
    Accepts:
      - int/float seconds or milliseconds
      - Decimal seconds or milliseconds
      - datetime (naive→assume UTC; aware→respect tz)
      - digit-only strings of seconds or milliseconds (optional decimal)
      - ISO strings (with/without timezone, supports 'Z')
    """
    if val is None:
        return None

    if isinstance(val, datetime):
        dt = val
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.timestamp()

    if isinstance(val, (int, float, Decimal)):
        v = float(val)
        if not (v == v):  # NaN guard
            return None
        if v >= 1e12:
            v /= 1000.0
        return v if v > 0 else None

    if isinstance(val, str):
        s = val.strip()
        if not s:
            return None
        if re.fullmatch(r"\d+(\.\d+)?", s):
            try:
                f = float(s)
            except ValueError:
                return None
            if f >= 1e12:
                f /= 1000.0
            return f if f > 0 else None
        try:
            iso = s.replace("Z", "+00:00")
            dt = datetime.fromisoformat(iso)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.timestamp()
        except ValueError:
            return None

    return None


def _to_iso8601(val) -> Optional[str]:
    """Return ISO8601 string with UTC default for naive timestamps."""
    if isinstance(val, datetime):
        dt = val if val.tzinfo else val.replace(tzinfo=timezone.utc)
        return dt.isoformat()
    return None


# -------------------------------------------------------------------------- #

# =========================
# Ingestion into buffer
# =========================


@router.post("/ingest/buffer/upload", summary="Upload NDJSON/JSON to job_insert_buffer")
async def ingest_buffer_upload(
    file: UploadFile = File(...),
    credentials=Depends(ingest_or_clerk_guard) if ingest_or_clerk_guard else None,
):
    raw = (await file.read()).decode("utf-8", errors="ignore")
    return _ingest_common(raw, credentials)


@router.post(
    "/ingest/buffer/bulk",
    summary="POST NDJSON or JSON array text; enforces job_start and per-user upload scope",
)
async def ingest_buffer_bulk(
    raw: str = Body(
        ..., media_type="text/plain", description="Paste NDJSON or a JSON array"
    ),
    credentials=Depends(ingest_or_clerk_guard),
):
    return _ingest_common(raw, credentials)


""" Use the /bulk endpoint to ingest a single record """

# =========================
# Jobs overview (via view)
# =========================


@router.get("/jobs", summary="Jobs overview (filter/sort/paginate via DB view)")
def jobs_overview(
    project: Optional[str] = Query(None),
    queue: Optional[str] = Query(None),
    status: Optional[str] = Query(
        None, description="e.g. active|completed|incomplete|deleted"
    ),
    sort_by: str = Query(
        "job_id",
        pattern="^(job_id|project|avg_cpu|booked_mem_gb|booked_walltime|job_status)$",
    ),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = 1,
    page_size: int = 20,
    credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None,
):
    conds: List[str] = []
    params: List[Any] = []
    _add_user_scope(conds, params, credentials.decoded)  # row-level access
    conds = [c.replace("user_id", "u.user_id") for c in conds]

    if project:
        conds.append("j.project = %s")
        params.append(project)
    if queue:
        conds.append("j.queue = %s")
        params.append(queue)
    if status:
        conds.append("j.status = %s")
        params.append(status)

    where_clause = f"WHERE {' AND '.join(conds)}" if conds else ""

    sort_map = {
        "job_id": "s.job_id",
        "project": "s.project",
        "avg_cpu": "m.avg_cpu_pct",
        "booked_mem_gb": "COALESCE(s.booked_mem_gbyte_display, NULLIF(s.booked_mem_byte, 0)::double precision / 1024.0 / 1024.0 / 1024.0)",
        "booked_walltime": "s.booked_walltime_display",
        "job_status": "s.job_status",
    }
    order_expr = sort_map.get(sort_by, "s.job_id")
    direction = "DESC" if str(sort_dir).lower() == "desc" else "ASC"
    order_clause = f"ORDER BY {order_expr} {direction} NULLS LAST"

    off, lim = _paginate(page, page_size)

    query = f"""
        WITH scoped AS (
            SELECT
                j.job_id,
                u.user_id,
                j.project,
                j.queue,
                j.job_name,
                j.status AS job_status,
                j.booked_walltime_display,
                j.booked_walltime_sec,
                j.booked_mem_gbyte_display,
                j.booked_mem_byte,
                COALESCE(j.booked_mem_gbyte_display, NULLIF(j.booked_mem_byte, 0)::double precision / 1024.0 / 1024.0 / 1024.0) AS booked_mem_gbyte,
                j.start_t,
                j.end_t
            FROM hpc_job j
            JOIN hpc_user u ON u.uid = j.uid
            {where_clause}
        ),
        metrics AS (
            SELECT
                jd.job_id,
                AVG(
                    CASE
                        WHEN cardinality(jd.allowed_cpus) > 0
                        THEN LEAST(GREATEST(jd.system_cpu_efficiency * 100, 0), 100)
                    END
                ) AS avg_cpu_pct,
                AVG(
                    CASE
                        WHEN jd.booked_mem_bytes > 0
                        THEN LEAST(GREATEST((jd.rss_bytes_sum::double precision / jd.booked_mem_bytes) * 100.0, 0), 100)
                    END
                ) AS avg_mem_pct
            FROM vw_job_detail jd
            JOIN scoped s ON s.job_id = jd.job_id
            GROUP BY jd.job_id
        )
        SELECT
            s.user_id,
            s.job_id,
            s.queue,
            s.project,
            s.job_name,
            s.job_status,
            s.booked_walltime_display,
            s.booked_walltime_sec,
            s.booked_mem_gbyte,
            s.booked_mem_byte,
            ROUND(m.avg_cpu_pct::numeric, 1) AS avg_cpu_efficiency,
            ROUND(m.avg_mem_pct::numeric, 1) AS avg_mem_utilized,
            COUNT(*) OVER () AS total_count
        FROM scoped s
        LEFT JOIN metrics m ON m.job_id = s.job_id
        {order_clause}
        LIMIT %s OFFSET %s
    """

    params_ext = tuple(params + [lim, off])
    rows = fetch_sql(query, params_ext)

    total_count = int(rows[0]["total_count"]) if rows else 0

    items: List[Dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item.pop("total_count", None)

        # Normalise Decimal -> float where needed
        for key in ["booked_mem_gbyte", "avg_cpu_efficiency", "avg_mem_utilized"]:
            val = item.get(key)
            if isinstance(val, Decimal):
                item[key] = float(val)

        items.append(item)

    return {"page": page, "page_size": page_size, "items": items, "count": total_count}


@router.get("/jobs/kpis", summary="Aggregated dashboard KPIs for the current user")
def jobs_kpis(credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None):
    if not credentials:
        raise HTTPException(401, "Auth required")

    decoded = credentials.decoded
    user_id = _identity(decoded)
    is_admin = _is_admin(decoded)

    where_clause = ""
    params: List[Any] = []

    if not is_admin:
        if not user_id:
            raise HTTPException(403, "Missing username in token")
        where_clause = "WHERE u.user_id = %s"
        params.append(user_id)

    query = f"""
        WITH scoped_jobs AS (
            SELECT j.jid, j.job_id, j.status
            FROM hpc_job j
            JOIN hpc_user u ON u.uid = j.uid
            {where_clause}
        ),
        terminal_jobs AS (
            -- terminal = completed OR incomplete (optionally include deleted if you want)
            SELECT job_id
            FROM scoped_jobs
            WHERE status IN ('completed','incomplete')
            -- OR: WHERE status IN ('completed','incomplete','deleted')
        ),
        per_job_metrics AS (
            SELECT
                jd.job_id,
                AVG(
                    CASE
                        WHEN cardinality(jd.allowed_cpus) > 0
                        THEN LEAST(GREATEST(jd.system_cpu_efficiency * 100, 0), 100)
                    END
                ) AS avg_cpu_pct,
                AVG(
                    CASE
                        WHEN jd.booked_mem_bytes > 0
                        THEN LEAST(GREATEST((jd.rss_bytes_sum::double precision / jd.booked_mem_bytes) * 100.0, 0), 100)
                    END
                ) AS avg_mem_pct
            FROM vw_job_detail jd
            JOIN terminal_jobs tj ON tj.job_id = jd.job_id
            GROUP BY jd.job_id
        )
        SELECT
            COUNT(*) FILTER (WHERE sj.status IN ('completed','incomplete'))::BIGINT AS total_jobs,
            COUNT(*) FILTER (WHERE sj.status = 'active')::BIGINT AS active_jobs,
            AVG(pjm.avg_cpu_pct) AS avg_cpu_efficiency,
            AVG(pjm.avg_mem_pct) AS avg_mem_utilized
        FROM scoped_jobs sj
        LEFT JOIN per_job_metrics pjm ON pjm.job_id = sj.job_id;
    """
    rows = fetch_sql(query, tuple(params))
    row = rows[0] if rows else {}

    total_jobs = int(row.get("total_jobs") or 0)
    active_jobs = int(row.get("active_jobs") or 0)

    def _round_pct(val):
        if val is None:
            return None
        try:
            return round(float(val), 1)
        except (TypeError, ValueError):
            return None

    return {
        "total_jobs": total_jobs,
        "active_jobs": active_jobs,
        "avg_cpu_efficiency": _round_pct(row.get("avg_cpu_efficiency")),
        "avg_memory_utilized": _round_pct(row.get("avg_mem_utilized")),
    }


@router.get(
    "/jobs/notifications",
    summary="Recent notifications for the signed-in user",
)
def jobs_notifications(
    limit: int = Query(10, ge=1, le=50),
    credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None,
):
    if not credentials:
        raise HTTPException(401, "Auth required")

    decoded = credentials.decoded
    user_id = _identity(decoded)
    if not user_id:
        raise HTTPException(403, "Missing username in token")

    query = """
        SELECT
            n.notification_id,
            n.message,
            n.related_id,
            n.created_at,
            n.read,
            j.job_id,
            j.queue,
            j.project,
            j.status AS job_status
        FROM hpc_user_notification n
        JOIN hpc_user u ON u.uid = n.uid
        LEFT JOIN hpc_job j ON j.jid = n.related_id
        WHERE u.user_id = %s
        ORDER BY n.created_at DESC
        LIMIT %s
    """

    rows = fetch_sql(query, (user_id, limit))
    items: List[Dict[str, Any]] = []
    for row in rows:
        items.append(
            {
                "id": row.get("notification_id"),
                "message": row.get("message"),
                "related_id": row.get("related_id"),
                "job_id": row.get("job_id"),
                "queue": row.get("queue"),
                "project": row.get("project"),
                "job_status": row.get("job_status"),
                "created_at": _to_iso8601(row.get("created_at")),
                "read": bool(row.get("read")),
            }
        )

    return {"items": items}

@router.post(
    "/jobs/notifications/mark-read",
    summary="Mark all notifications as read for the signed-in user",
)
def jobs_notifications_mark_read(
    credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None,
):
    if not credentials:
        raise HTTPException(401, "Auth required")

    decoded = credentials.decoded
    user_id = _identity(decoded)
    if not user_id:
        raise HTTPException(403, "Missing username in token")

    execute_sql(
        """
        UPDATE hpc_user_notification n
        SET read = true
        FROM hpc_user u
        WHERE n.uid = u.uid
          AND u.user_id = %s
          AND n.read = false
        """,
        (user_id,),
    )

    return {"status": "ok"}


@router.get(
    "/jobs/metrics/cpu-efficiency",
    summary="Daily average CPU efficiency for the past seven days",
)
def jobs_cpu_efficiency(
    credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None,
):
    if not credentials:
        raise HTTPException(401, "Auth required")

    decoded = credentials.decoded
    user_id = _identity(decoded)
    is_admin = _is_admin(decoded)

    where_clause = ""
    params: List[Any] = []

    if not is_admin:
        if not user_id:
            raise HTTPException(403, "Missing username in token")
        where_clause = "WHERE u.user_id = %s"
        params.append(user_id)

    query = f"""
        WITH scoped_jobs AS (
            SELECT j.job_id
            FROM hpc_job j
            JOIN hpc_user u ON u.uid = j.uid
            {where_clause}
        ),
        samples AS (
            SELECT
                -- Treat jd.t as UTC, then convert to Australia/Sydney
                (
                    (jd.t AT TIME ZONE 'UTC')
                    AT TIME ZONE 'Australia/Sydney'
                )::date AS day_bucket,
                CASE
                    WHEN cardinality(jd.allowed_cpus) > 0
                    THEN LEAST(GREATEST(jd.system_cpu_efficiency * 100, 0), 100)
                END AS cpu_pct
            FROM vw_job_detail jd
            JOIN scoped_jobs sj ON sj.job_id = jd.job_id
            WHERE (
                (jd.t AT TIME ZONE 'UTC') AT TIME ZONE 'Australia/Sydney'
            )::date >= (
                (NOW() AT TIME ZONE 'Australia/Sydney')::date - INTERVAL '6 days'
            )
        )
        SELECT day_bucket AS day, AVG(cpu_pct) AS avg_cpu_pct
        FROM samples
        GROUP BY day_bucket
        ORDER BY day_bucket;
    """


    rows = fetch_sql(query, tuple(params))
    day_map: Dict[date, Optional[float]] = {}
    for row in rows:
        day_val = row.get("day")
        avg = row.get("avg_cpu_pct")
        if day_val is None:
            continue
        try:
            day_map[day_val] = None if avg is None else round(float(avg), 1)
        except (TypeError, ValueError):
            day_map[day_val] = None

    # Get "today" in Australia/Sydney from Postgres, not from the Python process
    today_row = fetch_sql(
        "SELECT (NOW() AT TIME ZONE 'Australia/Sydney')::date AS today",
        ()
    )
    today = today_row[0]["today"]
    start = today - timedelta(days=6)

    points: List[Dict[str, Any]] = []
    for idx in range(7):
        current_day = start + timedelta(days=idx)
        value = day_map.get(current_day)
        points.append(
            {
                "date": current_day.isoformat(),
                "avg_cpu_efficiency": value,
            }
        )

    return {
        "start": start.isoformat(),
        "end": today.isoformat(),
        "points": points,
    }


@router.get(
    "/jobs/metrics/memory-utilization",
    summary="Daily average memory utilization for the past seven days",
)
def jobs_memory_utilization(
    credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None,
):
    if not credentials:
        raise HTTPException(401, "Auth required")

    decoded = credentials.decoded
    user_id = _identity(decoded)
    is_admin = _is_admin(decoded)

    where_clause = ""
    params: List[Any] = []

    if not is_admin:
        if not user_id:
            raise HTTPException(403, "Missing username in token")
        where_clause = "WHERE u.user_id = %s"
        params.append(user_id)

    query = f"""
        WITH scoped_jobs AS (
            SELECT j.job_id
            FROM hpc_job j
            JOIN hpc_user u ON u.uid = j.uid
            {where_clause}
        ),
        samples AS (
            SELECT
                -- Treat jd.t as UTC, then convert to Australia/Sydney
                (
                    (jd.t AT TIME ZONE 'UTC')
                    AT TIME ZONE 'Australia/Sydney'
                )::date AS day_bucket,
                CASE
                    WHEN jd.booked_mem_bytes > 0
                    THEN LEAST(GREATEST((jd.rss_bytes_sum::double precision / jd.booked_mem_bytes) * 100.0, 0), 100)
                END AS mem_pct
            FROM vw_job_detail jd
            JOIN scoped_jobs sj ON sj.job_id = jd.job_id
            WHERE (
                (jd.t AT TIME ZONE 'UTC') AT TIME ZONE 'Australia/Sydney'
            )::date >= (
                (NOW() AT TIME ZONE 'Australia/Sydney')::date - INTERVAL '6 days'
            )
        )
        SELECT day_bucket AS day, AVG(mem_pct) AS avg_mem_pct
        FROM samples
        GROUP BY day_bucket
        ORDER BY day_bucket;
    """



    rows = fetch_sql(query, tuple(params))
    day_map: Dict[date, Optional[float]] = {}
    for row in rows:
        day_val = row.get("day")
        avg = row.get("avg_mem_pct")
        if day_val is None:
            continue
        try:
            day_map[day_val] = None if avg is None else round(float(avg), 1)
        except (TypeError, ValueError):
            day_map[day_val] = None

    # "Today" according to Postgres in Australia/Sydney
    today_row = fetch_sql(
        "SELECT (NOW() AT TIME ZONE 'Australia/Sydney')::date AS today",
        ()
    )
    today = today_row[0]["today"]
    start = today - timedelta(days=6)

    points: List[Dict[str, Any]] = []
    for idx in range(7):
        current_day = start + timedelta(days=idx)
        value = day_map.get(current_day)
        points.append(
            {
                "date": current_day.isoformat(),
                "avg_memory_utilized": value,
            }
        )

    return {
        "start": start.isoformat(),
        "end": today.isoformat(),
        "points": points,
    }


# =========================
# Job details & timeseries
# =========================


@router.get("/jobs/{job_id}", summary="Job details with basic aggregates")
def job_details(
    job_id: str, credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    conds = ["job_id = %s"]
    params: List[Any] = [job_id]

    # Restrict by user unless admin
    _add_user_scope(conds, params, credentials.decoded)

    where = " AND ".join(conds)
    rows = fetch_json_rows(
        "vw_job_detail",
        where_sql=where,
        params=params,
        order_sql="ORDER BY t ASC",
    )

    if not rows:
        # Attempt overview fallback with same access scope
        ov = fetch_json_rows(
            "vw_job_overview",
            where_sql=where,
            params=params,
            order_sql="LIMIT 1",
        )
        if not ov:
            raise HTTPException(404, "Job not found or not authorised")

        o = ov[0]
        booked_mem_bytes = o.get("booked_mem_byte") or o.get("booked_mem_bytes")
        if booked_mem_bytes is None:
            booked_mem_bytes = _to_bytes(o.get("booked_mem"))

        summary = {
            "job_id": job_id,
            "user": o.get("user_id") or o.get("user"),
            "queue": o.get("queue"),
            "job_name": o.get("job_name"),
            "project": o.get("project"),
            "start": None,
            "end": None,
            "mem_used_peak_bytes": None,
            "booked_walltime": o.get("booked_walltime_display")
            or o.get("booked_walltime"),
            "booked_walltime_sec": o.get("booked_walltime_sec"),
            "booked_mem_bytes": booked_mem_bytes,
            "booked_mem": o.get("booked_mem"),
            "allowed_cpus": o.get("allowed_cpus") or [],
            "cpu_avg_pct_system": None,
            "cpu_peak_pct_system": None,
        }
        summary["last_end"] = _last_end_from_overview(job_id)
        return {"summary": summary}

    try:
        t_vals_raw = [r["t"] for r in rows]
        t_vals = []
        for tv in t_vals_raw:
            ts = _to_epoch_seconds(tv)
            if ts is not None:
                t_vals.append(ts)

        rss_vals = [
            int(r["rss_bytes_sum"]) for r in rows if r.get("rss_bytes_sum") is not None
        ]
        allowed_cpus = _normalize_allowed(rows[-1].get("allowed_cpus")) if rows else []

        cpu_pct_samples: List[float] = []
        for r in rows:
            v = _per_sample_cpu_pct(r)
            if v is not None:
                cpu_pct_samples.append(v)

        cpu_avg_pct_system = (
            (sum(cpu_pct_samples) / len(cpu_pct_samples)) if cpu_pct_samples else None
        )
        cpu_peak_pct_system = max(cpu_pct_samples) if cpu_pct_samples else None

        booked_mem_bytes = rows[0].get("booked_mem_bytes")
        if booked_mem_bytes is None:
            booked_mem_bytes = _to_bytes(rows[0].get("booked_mem"))

        summary = {
            "job_id": job_id,
            "user": rows[0].get("user_id"),
            "queue": rows[0].get("queue"),
            "job_name": rows[0].get("job_name"),
            "project": rows[0].get("project"),
            "start": (min(t_vals) if t_vals else None),
            "end": (max(t_vals) if t_vals else None),
            "mem_used_peak_bytes": max(rss_vals) if rss_vals else None,
            "booked_walltime": rows[0].get("booked_walltime"),
            "booked_walltime_sec": rows[0].get("booked_walltime_sec"),
            "booked_mem_bytes": booked_mem_bytes,
            "booked_mem": rows[0].get("booked_mem"),
            "allowed_cpus": allowed_cpus,
            "cpu_avg_pct_system": cpu_avg_pct_system,
            "cpu_peak_pct_system": cpu_peak_pct_system,
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to summarise job: {e}")

    summary["last_end"] = _last_end_from_overview(job_id)
    return {"summary": summary}


@router.get("/jobs/{job_id}/timeseries", summary="CPU/Mem timeseries (for charts)")
def job_timeseries(
    job_id: str, credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    conds = ["job_id = %s"]
    params: List[Any] = [job_id]

    # Restrict by user unless admin
    _add_user_scope(conds, params, credentials.decoded)

    where = " AND ".join(conds)
    rows = fetch_json_rows(
        "vw_job_detail",
        where_sql=where,
        params=params,
        order_sql="ORDER BY t ASC",
    )

    if not rows:
        raise HTTPException(404, "Job not found or not authorised")

    t_vals, rss_bytes_sum, n_procs = [], [], []
    sys_eff_list, sys_percpu_list = [], []

    for r in rows:
        t_vals.append(_to_epoch_seconds(r.get("t")))
        rss_bytes_sum.append(r.get("rss_bytes_sum"))
        n_procs.append(r.get("n_procs"))

        # Emit efficiency as SUM of per-CPU percentages (0..100*ncpus)
        eff_sum = _efficiency_sum(r)
        sys_eff_list.append(eff_sum)

        spp = r.get("system_percpu_pct")
        sys_percpu_list.append(spp if isinstance(spp, list) else None)

    series = {
        "t": t_vals,
        "rss_bytes_sum": rss_bytes_sum,
        "n_procs": n_procs,
        "allowed_cpus": _normalize_allowed(rows[-1].get("allowed_cpus")),
        "system_cpu_efficiency": sys_eff_list,  # SUM form, so frontend's eff/ncpus = per-core avg
        "system_percpu_pct": sys_percpu_list,
    }
    return {"job_id": job_id, "series": series}


# =========================
# Delete job (DB function)
# =========================


@router.delete(
    "/jobs/{job_id}", summary="Delete a job and all associated logs (uses DB function)"
)
def delete_job(
    job_id: str, credentials=Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    if not job_id:
        raise HTTPException(400, "job_id is required")

    decoded = credentials.decoded if clerk_auth_guard else {}
    user_id = _identity(decoded) if clerk_auth_guard else None
    admin = _is_admin(decoded) if clerk_auth_guard else False

    # Check the user role and whether the job exists
    if admin:
        found = fetch_json_rows(
            "vw_job_overview",
            where_sql="job_id = %s",
            params=[job_id],
            order_sql="LIMIT 1",
        )
        if not found:
            raise HTTPException(404, f"Job {job_id} not found")
    else:
        # Non-admin can delete only their own job
        found = fetch_json_rows(
            "vw_job_overview",
            where_sql="job_id = %s AND user_id = %s",
            params=[job_id, user_id],
            order_sql="LIMIT 1",
        )
        if not found:
            raise HTTPException(404, f"Job {job_id} not found (or not owned by you)")

    # Perform delete via DB function
    execute_sql("SELECT delete_job_data(%s);", (job_id,))

    return {"status": "ok", "job_id": job_id}
