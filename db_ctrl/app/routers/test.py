# Demo/test endpoints 

from typing import Dict, List
from fastapi import APIRouter, Request, HTTPException
import json
from ..storage import insert_json_rows, fetch_json_rows, update_json_row, delete_json_row

router = APIRouter(prefix="/test", tags=["test"])

@router.get("")
def list_all():
    return {"test": fetch_json_rows("test")}

# Search. Usage: /test/search?status=active&type=admin or just /test/search for all
@router.get("/search")
def search_test(request: Request):
    params: Dict[str, str] = dict(request.query_params)

    # conn = get_connection()
    # cur = conn.cursor(cursor_factory=RealDictCursor)

    if not params:
        # query = "SELECT * FROM test;"
        # cur.execute(query)
        return {"results": fetch_json_rows("test")}
    else: 
        conditions = []
        values = []
        for key, value in params.items():
            conditions.append("data->>%s = %s")
            values.extend([key, value])

        where_clause = " AND ".join(conditions)
        # query = f"SELECT * FROM test WHERE {where_clause};"
        # cur.execute(query, values)
        return {"results": fetch_json_rows("test", where_sql=where_clause, params=values)}
    
    # results = cur.fetchall()
    # cur.close()
    # conn.close()
    # return {"results": results}

# Pattern search. Usage: /test/search?status=ac%ve&type=ad_in
@router.get("/psearch")
def psearch_test(request: Request):
    params: Dict[str, str] = dict(request.query_params)

    # conn = get_connection()
    # cur = conn.cursor(cursor_factory=RealDictCursor)

    if not params:
        # query = "SELECT * FROM test;"
        # cur.execute(query)
        return {"results": fetch_json_rows("test")}
    else:
        conditions = []
        values = []
        for key, value in params.items():
            conditions.append("data->>%s ILIKE %s") # Postgres uses ILIKE for case insensitive pattern matching
            values.extend([key, f"%{value}%"])

        where_clause = " AND ".join(conditions)
        # query = f"SELECT * FROM test WHERE {where_clause};"
        # cur.execute(query, values)
        return {"results": fetch_json_rows("test", where_sql=where_clause, params=values)}
    
    # results = cur.fetchall()
    # cur.close()
    # conn.close()
    # return {"results": results}

@router.post("")
async def insert_test(request: Request):
    payload = await request.json()  # Get JSON body from request

    # conn = get_connection()
    # cur = conn.cursor()
    # cur.execute("INSERT INTO test (data) VALUES (%s);", [json.dumps(payload)])
    # conn.commit()
    # cur.close()
    # conn.close()
    insert_json_rows("test", [payload])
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


    # conn = get_connection()
    # cur = conn.cursor()

    # try:
    #     for item in payload:
    #         cur.execute("INSERT INTO test (data) VALUES (%s);", [json.dumps(item)])
    #     conn.commit()
    #     return {"status": "bulk inserted", "count": len(payload)}
    # except Exception as e:
    #     conn.rollback()
    #     return {"error": str(e)}
    # finally:
    #     cur.close()
    #     conn.close()
    
    count = insert_json_rows("test", payload)
    return {"status": "bulk inserted", "count": count}
    

@router.put("/{item_id}")
async def update_test(item_id: int, request: Request):
    payload = await request.json()

    # conn = get_connection()
    # cur = conn.cursor()
    # cur.execute(
    #     "UPDATE test SET data = %s WHERE id = %s;",
    #     [json.dumps(payload), item_id]
    # )
    # conn.commit()
    # cur.close()
    # conn.close()

    ok = update_json_row("test", item_id, payload)
    if not ok:
        raise HTTPException(404, "Row not found")
    return {"status": "updated", "id": item_id, "new_data": payload}

@router.delete("/{item_id}")
def delete_test(item_id: int):
    # conn = get_connection()
    # cur = conn.cursor()
    # cur.execute("DELETE FROM test WHERE id = %s;", [item_id])
    # conn.commit()
    # cur.close()
    # conn.close()

    removed = delete_json_row("test", item_id)
    return {"status": "deleted", "id": item_id, "removed": removed}
