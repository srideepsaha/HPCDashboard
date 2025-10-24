"""
Summary ingestion:
- POST /ingest/summary: store one JSON summary doc into time_report
- GET  /summary/latest: return most recent summary (by id)
"""
from fastapi import APIRouter, Request, HTTPException
from ..storage import insert_json_rows, fetch_json_rows

router = APIRouter(tags=["summary"])

@router.post("/ingest/summary")
async def ingest_summary(request: Request):
    payload = await request.json()
    if not isinstance(payload, dict):
        raise HTTPException(400, "Expected a JSON object")
    count = insert_json_rows("time_report", [payload])
    return {"ingested": count}

@router.get("/summary/latest")
def latest_summary():
    rows = fetch_json_rows("time_report", order_sql="ORDER BY id DESC")
    return rows[0] if rows else {}
