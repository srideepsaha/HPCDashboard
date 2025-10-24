from typing import Optional, Tuple
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from ..storage import insert_json_rows, fetch_json_rows
from ..services.pbs import parse_pbs_end_records

router = APIRouter(tags=["jobs"])

@router.post("/ingest/pbs")
async def ingest_pbs(file: UploadFile = File(...)):
    text = (await file.read()).decode("utf-8", errors="ignore")
    rows_final, rows_metrics = parse_pbs_end_records(text)
    a = insert_json_rows("pbs_final_snapshot", rows_final)
    b = insert_json_rows("job_resource", rows_metrics)
    return {"ingested": {"pbs_final_snapshot": a, "job_resource": b}}

def _paginate(page: int, page_size: int) -> Tuple[int, int]:
    p = 1 if page < 1 else page
    s = 1 if page_size < 1 else min(page_size, 200)
    return (p - 1) * s, s

@router.get("/jobs")
def list_jobs(
    state: Optional[str] = Query(None),
    user: Optional[str] = Query(None),
    project: Optional[str] = Query(None),
    queue: Optional[str] = Query(None),
    page: int = 1,
    page_size: int = 20
):
    where = []
    params = []
    if state:
        where.append("data->>'state' = %s")
        params.append(state)
    if user:
        where.append("data->>'user' = %s")
        params.append(user)
    if project:
        where.append("data->>'project' = %s")
        params.append(project)
    if queue:
        where.append("data->>'queue' = %s")
        params.append(queue)
    where_sql = " AND ".join(where)
    rows = fetch_json_rows("pbs_final_snapshot", where_sql=where_sql, params=params, order_sql="ORDER BY id DESC")
    off, lim = _paginate(page, page_size)
    return {"total": len(rows), "page": page, "page_size": page_size, "items": rows[off: off + lim]}

@router.get("/jobs/{job_id}")
def job_details(job_id: str):
    snap = fetch_json_rows("pbs_final_snapshot", where_sql="data->>'job_id' = %s", params=[job_id])
    if not snap:
        raise HTTPException(404, "Job not found")
    detail = snap[0]["data"] if "data" in snap[0] else snap[0]
    met = fetch_json_rows("job_resource", where_sql="data->>'job_id' = %s", params=[job_id])
    if met:
        detail["metrics"] = met[0]["data"] if "data" in met[0] else met[0]
    return detail

# ad-hoc: Backend team, create/integrate the api end point for submitting a new job when ready. lines 19-32 in api.js
from fastapi import Body
@router.post("/jobs/submit")
async def submit_job(job_data: dict = Body(...)):
    # put it in the test table for now. may change in the future when a schema is actually in place/
    inserted = insert_json_rows("test", [job_data])
    return {"submitted": inserted}
