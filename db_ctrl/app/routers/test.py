# test endpoints 

from typing import Dict, List
from fastapi import APIRouter, Request, HTTPException
import json
from ..storage import insert_json_rows, fetch_json_rows, update_json_row, delete_json_row, execute_sql

router = APIRouter(prefix="/test", tags=["test"])

# existing route
@router.get("")
def list_all():
    return {"job_insert_buffer": fetch_json_rows("job_insert_buffer")}

# new routes for your four tables
@router.get("/user")
def list_all_user():
    rows = fetch_json_rows("hpc_user")
    return {"hpc_user": rows}

@router.get("/job")
def list_all_job():
    rows = fetch_json_rows("hpc_job")
    return {"hpc_job": rows}

@router.get("/joblog")
def list_all_log():
    rows = fetch_json_rows("hpc_psutil_log")
    return {"hpc_psutil_log": rows}

@router.get("/joblogcpu")
def list_all_cpu():
    rows = fetch_json_rows("hpc_log_cpu")
    return {"hpc_log_cpu": rows}

# Search. Usage: /test/search?status=active&type=admin or just /test/search for all
@router.get("/search")
def search_test(request: Request):
    params: Dict[str, str] = dict(request.query_params)

    if not params:
        return {"results": fetch_json_rows("job_insert_buffer")}
    else: 
        conditions = []
        values = []
        for key, value in params.items():
            conditions.append("data->>%s = %s")
            values.extend([key, value])

        where_clause = " AND ".join(conditions)
        return {"results": fetch_json_rows("job_insert_buffer", where_sql=where_clause, params=values)}

# Pattern search. Usage: /test/search?status=ac%ve&type=ad_in
@router.get("/psearch")
def psearch_test(request: Request):
    params: Dict[str, str] = dict(request.query_params)

    if not params:
        return {"results": fetch_json_rows("job_insert_buffer")}
    else:
        conditions = []
        values = []
        for key, value in params.items():
            conditions.append("data->>%s ILIKE %s") # Postgres uses ILIKE for case insensitive pattern matching
            values.extend([key, f"%{value}%"])

        where_clause = " AND ".join(conditions)
        return {"results": fetch_json_rows("job_insert_buffer", where_sql=where_clause, params=values)}

@router.post("")
async def insert_test(request: Request):
    payload = await request.json()  # Get JSON body from request
    insert_json_rows("job_insert_buffer", [payload])
    return {"status": "inserted", "data": payload}

@router.post("/bulk")
async def bulk_insert(request: Request):
    raw_body = await request.body()

    try:
        payload = json.loads(raw_body)
        if not isinstance(payload, list):
            raise ValueError("Not a JSON array")
    except Exception:
        try:
            lines = raw_body.decode("utf-8", errors="ignore").strip().splitlines()
            payload = [json.loads(line) for line in lines if line.strip()]
        except Exception as e:
            raise HTTPException(400, f"Invalid JSON or NDJSON format: {str(e)}")
 
    count = insert_json_rows("job_insert_buffer", payload)
    return {"status": "bulk inserted", "count": count}
    

@router.put("/{item_id}")
async def update_test(item_id: int, request: Request):
    payload = await request.json()
    ok = update_json_row("job_insert_buffer", item_id, payload)
    if not ok:
        raise HTTPException(404, "Row not found")
    return {"status": "updated", "id": item_id, "new_data": payload}

@router.delete("/{item_id}")
def delete_test(item_id: str):
    removed = delete_json_row("job_insert_buffer", item_id)
    return {"status": "deleted", "id": item_id, "removed": removed}

@router.post("/delete_all_jobs")
def delete_all_jobs():
    try:
        execute_sql("SELECT delete_all_jobs();")
        return {"status": "success", "message": "All jobs and logs deleted."}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@router.get("/jobdetail")
def get_job_detail():
    rows = fetch_json_rows("vw_job_detail")  # your core fetch function works here
    return {"vw_job_detail": rows}

@router.get("/jobdetailjson")
def get_job_detail_json():
    rows = fetch_json_rows("vw_job_detail_json")
    return {"vw_job_detail_json": rows}

@router.get("/user_summary")
def get_user_summary():
    rows = fetch_json_rows("vw_user_summary")
    return {"vw_user_summary": rows}

@router.get("/cpu_efficiency_last7d")
def get_cpu_efficiency_last7d():
    rows = fetch_json_rows("vw_cpu_efficiency_last7d")
    return {"vw_cpu_efficiency_last7d": rows}

@router.get("/mem_ratio_last7d")
def get_mem_ratio_last7d():
    rows = fetch_json_rows("vw_mem_ratio_last7d")
    return {"vw_mem_ratio_last7d": rows}

@router.get("/job_overview")
def get_job_overview():
    rows = fetch_json_rows("vw_job_overview")
    return {"vw_job_overview": rows}

@router.get("/user_interest")
def list_user_interest():
    rows = fetch_json_rows("hpc_user_interest")
    return {"hpc_user_interest": rows}

@router.get("/user_activity")
def list_user_activity():
    rows = fetch_json_rows("hpc_user_activity")
    return {"hpc_user_activity": rows}

@router.get("/user_notification")
def list_user_notification():
    rows = fetch_json_rows("hpc_user_notification")
    return {"hpc_user_notification": rows}

@router.get("/user_dashboard")
def get_user_dashboard():
    rows = fetch_json_rows("vw_hpc_user_dashboard")
    return {"vw_hpc_user_dashboard": rows}

