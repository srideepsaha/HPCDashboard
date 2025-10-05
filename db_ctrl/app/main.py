from fastapi import FastAPI, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from typing import List, Dict
import json
import psycopg2
from psycopg2.extras import RealDictCursor

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_connection():
    return psycopg2.connect(
        dbname="hpcrmdb",
        user="postgres_agent",
        password="BreadnButter-H18F-25T3-COMP9900",
        host="postgres",
        port="5432"
    )

@app.get("/", response_class=HTMLResponse)
def read_root():
    with open("static/dashboard.html", "r", encoding="utf-8") as f:
        html_content = f.read()
    return HTMLResponse(content=html_content, status_code=200)

@app.get("/test")
def get_test():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM test;")
    test = cur.fetchall()
    cur.close()
    conn.close()
    return {"test": test}

# Search. Usage: /test/search?status=active&type=admin or just /test/search for all
@app.get("/test/search")
def search_test(request: Request):
    params: Dict[str, str] = dict(request.query_params)

    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    if not params:
        query = "SELECT * FROM test;"
        cur.execute(query)
    else:
        conditions = []
        values = []
        for key, value in params.items():
            conditions.append("data->>%s = %s")
            values.extend([key, value])

        where_clause = " AND ".join(conditions)
        query = f"SELECT * FROM test WHERE {where_clause};"
        cur.execute(query, values)

    results = cur.fetchall()
    cur.close()
    conn.close()
    return {"results": results}

# Pattern search. Usage: /test/search?status=ac%ve&type=ad_in
@app.get("/test/psearch")
def psearch_test(request: Request):
    params: Dict[str, str] = dict(request.query_params)

    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    if not params:
        query = "SELECT * FROM test;"
        cur.execute(query)
    else:
        conditions = []
        values = []
        for key, value in params.items():
            conditions.append("data->>%s ILIKE %s") # Postgres uses ILIKE for case insensitive pattern matching
            values.extend([key, f"%{value}%"])

        where_clause = " AND ".join(conditions)
        query = f"SELECT * FROM test WHERE {where_clause};"
        cur.execute(query, values)

    results = cur.fetchall()
    cur.close()
    conn.close()
    return {"results": results}


@app.post("/test")
async def insert_test(request: Request):
    payload = await request.json()  # Get JSON body from request

    conn = get_connection()
    cur = conn.cursor()
    cur.execute("INSERT INTO test (data) VALUES (%s);", [json.dumps(payload)])
    conn.commit()
    cur.close()
    conn.close()
    return {"status": "inserted", "data": payload}

@app.post("/test/bulk")
async def bulk_insert(request: Request):
    raw_body = await request.body()
    payload = None

    try:
        # Try parsing as a JSON array
        payload = json.loads(raw_body)
        if not isinstance(payload, list):
            raise ValueError("Not a JSON array")
    except Exception:
        try:
            # Fallback: parse as NDJSON
            lines = raw_body.decode().strip().splitlines()
            payload = [json.loads(line) for line in lines]
        except Exception as e:
            return {"error": f"Invalid JSON or NDJSON format: {str(e)}"}

    conn = get_connection()
    cur = conn.cursor()

    try:
        for item in payload:
            cur.execute("INSERT INTO test (data) VALUES (%s);", [json.dumps(item)])
        conn.commit()
        return {"status": "bulk inserted", "count": len(payload)}
    except Exception as e:
        conn.rollback()
        return {"error": str(e)}
    finally:
        cur.close()
        conn.close()

@app.put("/test/{item_id}")
async def update_test(item_id: int, request: Request):
    payload = await request.json()

    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE test SET data = %s WHERE id = %s;",
        [json.dumps(payload), item_id]
    )
    conn.commit()
    cur.close()
    conn.close()
    return {"status": "updated", "id": item_id, "new_data": payload}

@app.delete("/test/{item_id}")
def delete_test(item_id: int):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM test WHERE id = %s;", [item_id])
    conn.commit()
    cur.close()
    conn.close()
    return {"status": "deleted", "id": item_id}

@app.get("/stats")
def get_stats():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) FROM test;")
    test_count = cur.fetchone()[0]
    cur.close()
    conn.close()
    return {
        "total_test": test_count
    }

@app.get("/version")
def get_version():
    conn = psycopg2.connect(
        dbname="hpcrmdb",
        user="postgres_agent",
        password="BreadnButter-H18F-25T3-COMP9900",
        host="postgres",
        port="5432"
    )
    cur = conn.cursor()
    cur.execute("SELECT version();")
    version = cur.fetchone()
    cur.close()
    conn.close()
    return {"PostgreSQL version": version[0]}

