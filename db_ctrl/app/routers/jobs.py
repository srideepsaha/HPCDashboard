
from __future__ import annotations
from typing import Optional, Tuple, List, Any, Dict, Set

from fastapi import APIRouter, HTTPException, Query, Request, Body
from ..storage import insert_json_rows, fetch_json_rows, delete_json_row
import json

router = APIRouter(tags=["jobs"])

def _paginate(page: int, page_size: int) -> Tuple[int, int]:
    p = 1 if page < 1 else page
    s = 1 if page_size < 1 else min(page_size, 200)
    return (p - 1) * s, s

def _aggregate_psutil_for_job(job_id: str, t_start: Optional[float] = None, t_end: Optional[float] = None) -> Dict[str, Any]:
    conds = ["data->>'job_id' = %s"]
    params: List[Any] = [job_id]
    if t_start is not None:
        conds.append("(data->>'t')::double precision >= %s"); params.append(t_start)
    if t_end is not None:
        conds.append("(data->>'t')::double precision <= %s"); params.append(t_end)
    where_sql = " AND ".join(conds)
    rows = fetch_json_rows("psutil_usage", where_sql=where_sql, params=params, order_sql="ORDER BY (data->>'t')::double precision ASC")
    if not rows:
        return {}
    
    ts: List[float] = []
    cpu_pct_vals: List[float] = []
    rss_vals: List[float] = []
    booked_mem_bytes = None
    booked_wall_sec = None
    allowed_cpus = None
    job_name = None
    user = None
    queue = None
    project = None

    for r in rows:
        data = r["data"] if "data" in r else r
        ts.append(float(data.get("t")))
        cpu_pct_vals.append(float(data.get("cpu_pct_sum")))
        rss_vals.append(float(data.get("rss_bytes_sum")))
        if booked_mem_bytes is None:
            booked_mem_bytes = int(data["booked_mem_bytes"])
        if booked_wall_sec is None:
            booked_wall_sec = int(data["booked_walltime_sec"])
        if allowed_cpus is None:
            allowed_cpus = len(data.get("allowed_cpus"))
        if job_name is None:
            job_name = data.get("job_name")
        if user is None:
            user = data.get("user_id")
        if queue is None:
            queue = data.get("queue")
        if project is None:
            project = data.get("project")

    agg: Dict[str, Any] = {
        "job_id": job_id,
        "name": job_name,
        "user": user,
        "queue": queue,
        "project": project,
    }

    if ts:
        agg["start"] = min(ts)
        agg["end"] = max(ts)
        agg["runtime_seconds"] = agg["end"] - agg["start"]
    if cpu_pct_vals:
        agg["cpu_pct_avg"] = sum(cpu_pct_vals) / len(cpu_pct_vals)
        agg["cpu_pct_peak"] = max(cpu_pct_vals)
    if rss_vals:
        agg["mem_used_peak_bytes"] = max(rss_vals)
    if booked_mem_bytes is not None:
        agg["mem_req_bytes"] = booked_mem_bytes
    if booked_wall_sec is not None:
        agg["req_wall_seconds"] = booked_wall_sec
    if allowed_cpus is not None:
        agg["req_ncpus"] = allowed_cpus
    agg["state"] = "COMPLETED" # Default

    return agg

def _upsert_job_summary(job_id: str) -> Dict[str, Any]:
    summary = _aggregate_psutil_for_job(job_id)
    if not summary:
        return {}
    
    existing = fetch_json_rows("job_summary", where_sql="data->>'job_id' = %s", params=[job_id])
    for row in existing:
        rid = row.get("id") if isinstance(row, dict) else None
        if rid is not None:
            delete_json_row("job_summary", rid)
    insert_json_rows("job_summary", [summary])
    return summary

# Delete rows by where (loops through ids)
def _delete_where(table: str, where_sql: str, params: list) -> int:
    rows = fetch_json_rows(table, where_sql=where_sql, params=params, order_sql="ORDER BY id ASC")
    deleted = 0
    for r in rows:
        rid = r.get("id") if isinstance(r, dict) else None
        if rid is not None:
            deleted += delete_json_row(table, rid)
    return deleted

@router.post("/ingest/psutil/bulk", summary="Ingest psutil logs (JSON array or JSON Lines). Also builds per-job summaries.")
async def ingest_psutil_bulk(request: Request):
    content_type = request.headers.get("content-type", "")
    rows: List[dict] = []
    if "application/json" in content_type:
        payload = await request.json()
        if not isinstance(payload, list):
            raise HTTPException(400, "Expected a JSON array for application/json")
        rows = payload
    else:
        text = (await request.body()).decode("utf-8", errors="ignore")
        lines = [ln for ln in text.splitlines() if ln.strip()]
        for ln in lines:
            try:
                rows.append(json.loads(ln))
            except Exception:
                try:
                    obj = json.loads(text)
                    if isinstance(obj, list):
                        rows.extend(obj)
                    elif isinstance(obj, dict):
                        rows.append(obj)
                    break
                except Exception as e:
                    raise HTTPException(400, f"Invalid JSON/JSON-Lines: {e}")
    if not rows:
        raise HTTPException(400, "No records found")
    
    inserted = insert_json_rows("psutil_usage", rows)
    # For one or multiple job_id
    job_ids: Set[str] = set()
    for row in rows:
        job_ids.add(row.get("job_id"))
    summaries = []
    for jid in job_ids:
        s = _upsert_job_summary(jid)
        if s:
            summaries.append(s)
    return {"ingested_samples": inserted, "summaries_rebuilt": len(summaries), "job_ids": sorted(job_ids)}

# Ingest a single psutil record
@router.post("/ingest/psutil/record", summary="Ingest ONE psutil record (object or one-element array) and update job summary")
async def ingest_psutil_record(payload: dict | list[dict] = Body(..., media_type="application/json")):
    # Normalize to a single dict
    if isinstance(payload, list):
        if len(payload) != 1:
            raise HTTPException(400, "Provide exactly one record (or a single object, not a multi-element array)")
        record = payload[0]
    elif isinstance(payload, dict):
        record = payload
    else:
        raise HTTPException(400, "Request body must be a JSON object or a one-element array")

    job_id = record.get("job_id")
    if not isinstance(job_id, str) or not job_id.strip():
        raise HTTPException(400, "Missing or invalid 'job_id' in record")

    # Insert the single record
    inserted = insert_json_rows("psutil_usage", [record])

    # Rebuild the per-job summary
    summary = _upsert_job_summary(job_id)

    return {
        "ingested_samples": inserted,
        "job_id": job_id,
        "summary_rebuilt": bool(summary),
    }

def _sort_items(items: List[dict], sort_by: str, sort_dir: str) -> List[dict]:
    keymap = {
        "job_id": lambda x: x.get("job_id"),
        "name": lambda x: x.get("name") or "",
        "queue": lambda x: x.get("queue") or "",
        "state": lambda x: x.get("state") or "",
        "cpu_pct": lambda x: (x.get("cpu_pct_avg") or 0.0),
        "mem_used": lambda x: (x.get("mem_used_peak_bytes") or 0),
        "mem_req": lambda x: (x.get("mem_req_bytes") or 0),
        "wall_used": lambda x: (x.get("runtime_seconds") or 0),
        "wall_req": lambda x: (x.get("req_wall_seconds") or 0),
        "end": lambda x: (x.get("end") or 0),
        "start": lambda x: (x.get("start") or 0),
    }
    keyfn = keymap.get(sort_by, keymap["end"])
    rev = (sort_dir.lower() == "desc")
    return sorted(items, key=keyfn, reverse=rev)

@router.get("/jobs")
def list_jobs(
    state: Optional[str] = Query(None),
    user: Optional[str] = Query(None),
    project: Optional[str] = Query(None),
    queue: Optional[str] = Query(None),
    start_from: Optional[float] = Query(None, description="start >= (epoch seconds)"),
    start_to: Optional[float] = Query(None, description="start <= (epoch seconds)"),
    sort_by: str = Query("end", regex="^(job_id|name|queue|state|cpu_pct|mem_used|mem_req|wall_used|wall_req|start|end)$"),
    sort_dir: str = Query("desc", regex="^(asc|desc)$"),
    page: int = 1,
    page_size: int = 20,
):
    conds: List[str] = []
    params: List[Any] = []
    if state is not None and state.strip() != "":
        conds.append("data->>'state' = %s"); params.append(state.strip())
    if user is not None and user.strip() != "":
        conds.append("data->>'user' = %s"); params.append(user.strip())
    if project is not None and project.strip() != "":
        conds.append("data->>'project' = %s"); params.append(project.strip())
    if queue is not None and queue.strip() != "":
        conds.append("data->>'queue' = %s"); params.append(queue.strip())
    if start_from is not None:
        conds.append("(data->>'start')::double precision >= %s"); params.append(float(start_from))
    if start_to is not None:
        conds.append("(data->>'start')::double precision <= %s"); params.append(float(start_to))
    where_sql = " AND ".join(conds)
    rows = fetch_json_rows("job_summary", where_sql=where_sql, params=params, order_sql="ORDER BY id DESC")
    items = [r["data"] if "data" in r else r for r in rows]
    items = _sort_items(items, sort_by, sort_dir)
    off, lim = _paginate(page, page_size)
    return {"total": len(items), "page": page, "page_size": page_size, "items": items[off: off + lim]}

@router.get("/jobs/{job_id}")
def job_details(job_id: str):
    rows = fetch_json_rows("job_summary", where_sql="data->>'job_id' = %s", params=[job_id], order_sql="ORDER BY id DESC")
    if not rows:
        summary = _upsert_job_summary(job_id)
        if not summary:
            raise HTTPException(404, "Job not found")
    else:
        summary = rows[0]["data"] if "data" in rows[0] else rows[0]
    requested = {"ncpus": summary.get("req_ncpus"), "mem_bytes": summary.get("mem_req_bytes"), "wall_seconds": summary.get("req_wall_seconds")}
    used = {"cpu_pct_avg": summary.get("cpu_pct_avg"), "mem_bytes_peak": summary.get("mem_used_peak_bytes"), "wall_seconds": summary.get("runtime_seconds")}
    return {"summary": summary, "requested": requested, "used": used}

# Delete a job (samples + summary)
@router.delete("/jobs/{job_id}", summary="Delete all psutil samples and summary for a job")
def delete_job(job_id: str):
    if not job_id:
        raise HTTPException(400, "job_id is required")

    # Delete summary rows first (usually just one)
    deleted_summary = _delete_where("job_summary", "data->>'job_id' = %s", [job_id])

    # Delete all raw psutil samples for the job
    deleted_samples = _delete_where("psutil_usage", "data->>'job_id' = %s", [job_id])

    if deleted_summary == 0 and deleted_samples == 0:
        raise HTTPException(404, f"No data found for job_id={job_id}")

    return {
        "job_id": job_id,
        "deleted": {
            "job_summary": deleted_summary,
            "psutil_usage": deleted_samples
        }
    }