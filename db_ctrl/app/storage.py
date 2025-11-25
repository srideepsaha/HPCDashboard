from __future__ import annotations
import os
import psycopg2
import json
from psycopg2.extras import RealDictCursor
from typing import List, Tuple, Any, Dict

DB_CONFIG = {
    # Prefer explicit DB_* vars, then POSTGRES_* ones, then a sane default
    "dbname": os.getenv("DB_NAME", os.getenv("POSTGRES_DB", "hpcrmdb")),
    "user": os.getenv("DB_USER", os.getenv("POSTGRES_USER", "postgres_agent")),
    "password": os.getenv("DB_PASSWORD", os.getenv("POSTGRES_PASSWORD", "")),
    "host": os.getenv("DB_HOST", os.getenv("POSTGRES_HOST", "postgres")),
    "port": os.getenv("DB_PORT", os.getenv("POSTGRES_PORT", "5432")),
}


def get_connection():
    """Open a new psycopg2 connection using DB_CONFIG."""
    return psycopg2.connect(**DB_CONFIG)


def insert_json_rows(table: str, rows: List[dict]) -> int:
    """Insert a list of JSON records into a `{table}(data jsonb)` table. Returns no. of rows inserted."""
    conn = get_connection()
    cur = conn.cursor()
    try:
        for item in rows:
            cur.execute(f"INSERT INTO {table} (data) VALUES (%s);", [json.dumps(item)])
        conn.commit()
        return len(rows)
    finally:
        cur.close()
        conn.close()


def fetch_json_rows(
    table: str, where_sql: str = "", params: List[Any] = (), order_sql: str = ""
) -> List[dict]:
    """Select rows from a JSON view/table and return dict rows (RealDictCursor)."""
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    query = f"SELECT * FROM {table}"
    if where_sql:
        query += f" WHERE {where_sql}"
    if order_sql:
        query += f" {order_sql}"
    try:
        cur.execute(query, params)
        rows = cur.fetchall()
        return rows
    finally:
        cur.close()
        conn.close()


def fetch_sql(query: str, params: Tuple[Any, ...] = ()) -> List[Dict[str, Any]]:
    """Run an arbitrary SELECT query and return rows as dicts."""
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cur.execute(query, params)
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


def update_json_row(table: str, row_id: int, data: dict) -> bool:
    """Update `{table}`.data by id; return True if a row was updated."""
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            f"UPDATE {table} SET data = %s WHERE id = %s;", [json.dumps(data), row_id]
        )
        conn.commit()
        return cur.rowcount > 0
    finally:
        cur.close()
        conn.close()


def delete_json_row(table: str, job_id: str) -> int:
    """Call delete_job_data(job_id) and return the psycopg rowcount."""
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT delete_job_data(%s);", [job_id])
        conn.commit()
        return cur.rowcount
    finally:
        cur.close()
        conn.close()


def count_rows(table: str) -> int:
    """Return COUNT(*) for a table."""
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute(f"SELECT COUNT(*) FROM {table};")
        return int(cur.fetchone()[0])
    finally:
        cur.close()
        conn.close()


def execute_sql(query: str, params: tuple = ()):
    """Execute a write/DDL statement and commit."""
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute(query, params)
        conn.commit()
    finally:
        cur.close()
        conn.close()
