from __future__ import annotations
from typing import Optional, List, Any, Dict, Tuple

from fastapi import APIRouter, HTTPException, Query, UploadFile, File, Body
from ..storage import insert_json_rows, fetch_json_rows, execute_sql
import json

router = APIRouter(tags=["jobs"])

# ----------------- helpers -----------------

def _paginate(page: int, page_size: int) -> Tuple[int, int]:
    p = 1 if page < 1 else page
    s = 1 if page_size < 1 else min(page_size, 200)
    return (p - 1) * s, s

def _sort_clause(sort_by: str, sort_dir: str, allowed: Dict[str, str]) -> str:
    col = allowed.get(sort_by, "job_id")
    direction = "DESC" if str(sort_dir).lower() == "desc" else "ASC"
    return f"ORDER BY {col} {direction}"

# ----------------- ingestion into buffer -----------------
# The DB trigger moves these records into normalised tables automatically.
# Do not read from job_insert_buffer.

@router.post("/ingest/buffer/upload", summary="Upload NDJSON/JSON to job_insert_buffer")
async def ingest_buffer_upload(file: UploadFile = File(...)):
    raw = (await file.read()).decode("utf-8", errors="ignore")
    return _ingest_common(raw)

@router.post("/ingest/buffer/bulk", summary="POST NDJSON or JSON array body into job_insert_buffer")
async def ingest_buffer_bulk(body: bytes = Body(...)):
    raw = body.decode("utf-8", errors="ignore")
    return _ingest_common(raw)

@router.post("/ingest/buffer/record", summary="POST a single JSON object")
async def ingest_buffer_record(payload: dict | List[dict] = Body(..., media_type="application/json")):
    # Accept a single object or a one-element array
    if isinstance(payload, list):
        if len(payload) != 1:
            raise HTTPException(400, "Send exactly one object or use /bulk for arrays")
        payload = payload[0]
    if not isinstance(payload, dict):
        raise HTTPException(400, "Body must be a JSON object")
    inserted = insert_json_rows("job_insert_buffer", [payload])
    return {"inserted": inserted, "mode": "single"}

def _ingest_common(raw: str):
    # Try strict JSON (object or array), otherwise NDJSON (one JSON per line)
    try:
        obj = json.loads(raw)
        rows = obj if isinstance(obj, list) else [obj]
    except Exception:
        rows = [json.loads(ln) for ln in raw.splitlines() if ln.strip()]
    if not rows:
        raise HTTPException(400, "No valid JSON objects found")
    count = insert_json_rows("job_insert_buffer", rows)
    return {"inserted": count, "to": "job_insert_buffer"}

# ----------------- jobs overview (via view) -----------------

@router.get("/jobs", summary="Jobs overview (filter/sort/paginate via DB view)")
def jobs_overview(
    project: Optional[str] = Query(None),
    queue: Optional[str] = Query(None),
    status: Optional[str] = Query(None, description="e.g. active|completed|incomplete|deleted"),
    sort_by: str = Query("job_id", regex="^(job_id|project|avg_cpu|booked_mem_gb|booked_walltime|job_status)$"),
    sort_dir: str = Query("desc", regex="^(asc|desc)$"),
    page: int = 1,
    page_size: int = 20,
):    
    # Backed by a view like vw_job_overview (column-based) or vw_job_overview_json (JSON 'data'). 
    conds: List[str] = []
    params: List[Any] = []
    if project:
        conds.append("project = %s"); params.append(project)
    if queue:
        conds.append("queue = %s"); params.append(queue)
    if status:
        conds.append("job_status = %s"); params.append(status)

    where_sql = (" WHERE " + " AND ".join(conds)) if conds else ""
    sort_map = {
        "job_id": "job_id",
        "project": "project",
        "avg_cpu": "avg_cpu_efficiency",
        "booked_mem_gb": "booked_mem_gbyte",
        "booked_walltime": "booked_walltime_display",
        "job_status": "job_status",
    }
    order_sql = _sort_clause(sort_by, sort_dir, sort_map)

    # Server-side pagination
    off, lim = _paginate(page, page_size)
    order_sql += " LIMIT %s OFFSET %s"
    params_ext = params + [lim, off]

    # fetch_json_rows accepts a "table" string plus optional where/order.
    # Passing "vw_job_overview{WHERE...}" to select from a view.
    rows = fetch_json_rows("vw_job_overview" + where_sql, params=params_ext, order_sql=f" {order_sql}")

    return {
        "page": page,
        "page_size": page_size,
        "items": rows,
        "count": len(rows)  # can add a separate COUNT(*) if the exact totals is needed
    }

# ----------------- job details & timeseries (via view) -----------------

@router.get("/jobs/{job_id}", summary="Job details with basic aggregates")
def job_details(job_id: str):
    # Select timeseries rows for the job from a detail view (column-based)
    rows = fetch_json_rows("vw_job_detail", where_sql="job_id = %s", params=[job_id], order_sql="ORDER BY t ASC")
    if not rows:
        raise HTTPException(404, "Job not found")

    # Build a concise summary
    try:
        t_vals = [r["t"] for r in rows]
        cpu_vals = [float(r["cpu_pct_sum"]) for r in rows if r.get("cpu_pct_sum") is not None]
        rss_vals = [int(r["rss_bytes_sum"]) for r in rows if r.get("rss_bytes_sum") is not None]

        summary = {
            "job_id": job_id,
            "user": rows[0].get("user_id"),
            "queue": rows[0].get("queue"),
            "job_name": rows[0].get("job_name"),
            "project": rows[0].get("project"),
            "start": min(t_vals),
            "end": max(t_vals),
            "cpu_pct_avg": (sum(cpu_vals) / len(cpu_vals)) if cpu_vals else None,
            "cpu_pct_peak": max(cpu_vals) if cpu_vals else None,
            "mem_used_peak_bytes": max(rss_vals) if rss_vals else None,
            "booked_walltime": rows[0].get("booked_walltime"),
            "booked_walltime_sec": rows[0].get("booked_walltime_sec"),
            "booked_mem_bytes": rows[0].get("booked_mem_bytes"),
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to summarise job: {e}")

    return {"summary": summary}

@router.get("/jobs/{job_id}/timeseries", summary="CPU/Mem timeseries (for charts)")
def job_timeseries(job_id: str):
    rows = fetch_json_rows("vw_job_detail", where_sql="job_id = %s", params=[job_id], order_sql="ORDER BY t ASC")
    if not rows:
        raise HTTPException(404, "Job not found")
    series = {
        "t": [r["t"] for r in rows],
        "cpu_pct_sum": [r.get("cpu_pct_sum") for r in rows],
        "rss_bytes_sum": [r.get("rss_bytes_sum") for r in rows],
        "n_procs": [r.get("n_procs") for r in rows],
        "allowed_cpus": rows[-1].get("allowed_cpus"),
    }
    return {"job_id": job_id, "series": series}

# ----------------- delete job (DB function) -----------------

@router.delete("/jobs/{job_id}", summary="Delete a job and all associated logs (uses DB function)")
def delete_job(job_id: str):
    # The DB provides a function that cascades deletes for the job_id
    execute_sql("SELECT delete_job_data(%s);", (job_id,))
    return {"status": "ok", "job_id": job_id}
