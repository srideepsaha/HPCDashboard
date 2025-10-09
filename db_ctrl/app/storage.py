from __future__ import annotations
import psycopg2
import json
from psycopg2.extras import RealDictCursor
from typing import List, Tuple, Any, Dict

USE_FAKE_DB = False  # Set to False to use PostgreSQL
# USE_FAKE_DB = True

DB_CONFIG = {
    "dbname": "hpcrmdb",
    "user": "postgres_agent",
    "password": "BreadnButter-H18F-25T3-COMP9900",
    "host": "postgres",
    "port": "5432"
}

def get_connection():
    return psycopg2.connect(**DB_CONFIG)

# ---- Memory backend ----
_MEMSEQ = {"test": 1, "psutil_usage": 1, "time_report": 1, "pbs_final_snapshot": 1, "job_resource": 1}
_MEMDB: Dict[str, List[dict]] = {k: [] for k in _MEMSEQ.keys()}

def _mem_insert_rows(table: str, rows: List[dict]) -> int:
    for item in rows:
        _MEMDB[table].append({"id": _MEMSEQ[table], "data": item})
        _MEMSEQ[table] += 1
    return len(rows)

def _mem_select_rows(table: str, where_sql: str = "", params: List[Any] | Tuple[Any, ...] = (), order_sql: str = "") -> List[dict]:
    """
    A function to understand the patterns we use:
    - data->>%s = %s
    - data->>%s ILIKE %s
    Everything else is ignored.
    """
    rows = list(_MEMDB[table])
    if where_sql:
        parts = [p.strip() for p in where_sql.split("AND")]
        pi = 0
        for cond in parts:
            if "data->>%s ILIKE %s" in cond:
                key = params[pi]; like = params[pi+1]; pi += 2
                needle = str(like).strip("%").lower()
                rows = [r for r in rows if needle in str(r["data"].get(key, "")).lower()]
            elif "data->>%s = %s" in cond:
                key = params[pi]; val = params[pi+1]; pi += 2
                rows = [r for r in rows if str(r["data"].get(key)) == str(val)]
            elif "(data->>'t')::double precision >=" in cond:
                bound = float(params[pi]); pi += 1
                rows = [r for r in rows if float(r["data"].get("t", float("-inf"))) >= bound]
            elif "(data->>'t')::double precision <=" in cond:
                bound = float(params[pi]); pi += 1
                rows = [r for r in rows if float(r["data"].get("t", float("inf"))) <= bound]

    if order_sql == "ORDER BY id DESC":
        rows.sort(key=lambda r: r["id"], reverse=True)
    elif order_sql == "ORDER BY id ASC":
        rows.sort(key=lambda r: r["id"])

    return rows

def _mem_update_row(table: str, row_id: int, data: dict) -> bool:
    for r in _MEMDB[table]:
        if r["id"] == row_id:
            r["data"] = data
            return True
    return False

def _mem_delete_row(table: str, row_id: int) -> int:
    before = len(_MEMDB[table])
    _MEMDB[table] = [r for r in _MEMDB[table] if r["id"] != row_id]
    return before - len(_MEMDB[table])

def _mem_count_rows(table: str) -> int:
    return len(_MEMDB[table])

# ---- PostgreSQL backend ----
def _pg_insert_rows(table: str, rows: List[dict]) -> int:
    conn = get_connection()
    cur = conn.cursor()
    for item in rows:
        cur.execute(f"INSERT INTO {table} (data) VALUES (%s);", [json.dumps(item)])
    conn.commit()
    cur.close()
    conn.close()
    return len(rows)

def _pg_select_rows(table: str, where_sql: str = "", params: List[Any] = (), order_sql: str = "") -> List[dict]:
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    query = f"SELECT * FROM {table}"
    if where_sql:
        query += f" WHERE {where_sql}"
    if order_sql:
        query += f" {order_sql}"
    cur.execute(query, params)
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return rows

def _pg_update_row(table: str, row_id: int, data: dict) -> bool:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(f"UPDATE {table} SET data = %s WHERE id = %s;", [json.dumps(data), row_id])
    conn.commit()
    cur.close()
    conn.close()
    return True

def _pg_delete_row(table: str, row_id: int) -> int:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(f"DELETE FROM {table} WHERE id = %s;", [row_id])
    affected = cur.rowcount
    conn.commit()
    cur.close()
    conn.close()
    return affected

def _pg_count_rows(table: str) -> int:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(f"SELECT COUNT(*) FROM {table};")
    count = cur.fetchone()[0]
    cur.close()
    conn.close()
    return count

# ---- Public API ----
'''
def insert_json_rows(table: str, rows: List[dict]) -> int:
    if USE_FAKE_DB:
        return _mem_insert_rows(table, rows)

def fetch_json_rows(table: str, where_sql: str = "", params: List[Any] | Tuple[Any, ...] = (), order_sql: str = "") -> List[dict]:
    if USE_FAKE_DB:
        return _mem_select_rows(table, where_sql, params, order_sql)

def update_json_row(table: str, row_id: int, data: dict) -> bool:
    if USE_FAKE_DB:
        return _mem_update_row(table, row_id, data)

def delete_json_row(table: str, row_id: int) -> int:
    if USE_FAKE_DB:
        return _mem_delete_row(table, row_id)

def count_rows(table: str) -> int:
    if USE_FAKE_DB:
        return _mem_count_rows(table)
'''

def insert_json_rows(table: str, rows: List[dict]) -> int:
    return _mem_insert_rows(table, rows) if USE_FAKE_DB else _pg_insert_rows(table, rows)

def fetch_json_rows(table: str, where_sql: str = "", params: List[Any] = (), order_sql: str = "") -> List[dict]:
    return _mem_select_rows(table, where_sql, params, order_sql) if USE_FAKE_DB else _pg_select_rows(table, where_sql, params, order_sql)

def update_json_row(table: str, row_id: int, data: dict) -> bool:
    return _mem_update_row(table, row_id, data) if USE_FAKE_DB else _pg_update_row(table, row_id, data)

def delete_json_row(table: str, row_id: int) -> int:
    return _mem_delete_row(table, row_id) if USE_FAKE_DB else _pg_delete_row(table, row_id)

def count_rows(table: str) -> int:
    return _mem_count_rows(table) if USE_FAKE_DB else _pg_count_rows(table)

