from typing import List
from fastapi import APIRouter, Request, HTTPException
from ..storage import insert_json_rows, fetch_json_rows
import json

router = APIRouter(tags=["psutil"])

@router.post("/ingest/psutil",
    summary="Ingest psutil log files",
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "application/json": {
                    "schema": {"type": "array", "items": {"type": "object"}}
                },
                "text/plain": {
                    "schema": {"type": "string"}
                },
            },
        }
    }
)
async def ingest_psutil(request: Request):
    content_type = request.headers.get("content-type", "")
    rows: List[dict] = []

    try:
        if "application/json" in content_type:
            payload = await request.json()
            if isinstance(payload, list):
                rows = payload
            elif isinstance(payload, dict):
                rows = [payload]
            else:
                raise ValueError("Unsupported JSON payload")
        else:
            raw = await request.body()
            try:
                # Try parsing as a JSON array
                payload = json.loads(raw)
                rows = payload if isinstance(payload, list) else [payload]
            except Exception:
                # Fallback: parse as NDJSON
                lines = raw.decode("utf-8", errors="ignore").strip().splitlines()
                rows = [json.loads(line) for line in lines if line.strip()]
    except Exception as e:
        raise HTTPException(400, f"Invalid payload: {e}")

    count = insert_json_rows("psutil_usage", rows)
    return {"ingested": count}

@router.get("/psutil")
def list_psutil(limit: int = 50):
    items = fetch_json_rows("psutil_usage", order_sql="ORDER BY id DESC") # list latest rows
    return {"items": items[: max(0, limit)]}

@router.get("/psutil/window")
def psutil_window(start: float, end: float):
    where, params = [], []
    where.append("(data->>'t')::double precision >= %s")
    params.append(start)
    where.append("(data->>'t')::double precision <= %s")
    params.append(end)
    where_sql = " AND ".join(where)
    items = fetch_json_rows("psutil_usage", where_sql=where_sql, params=params, order_sql="ORDER BY id ASC")
    return {"items": items, "count": len(items)}
