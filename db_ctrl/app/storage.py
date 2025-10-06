from __future__ import annotations
from typing import List, Tuple, Any, Dict

USE_FAKE_DB = True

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

# ---- Public API ----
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
