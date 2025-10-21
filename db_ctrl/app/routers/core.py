"""
Core routes:
- "/" returns the static dashboard
- "/version" reports DB version
- "/stats" shows a small count from 'test' table
"""
from pathlib import Path
from fastapi import APIRouter
from fastapi.responses import HTMLResponse
from ..storage import count_rows, MEMORY_MODE

router = APIRouter(tags=["core"])

@router.get("/", response_class=HTMLResponse)
def root():
    html_path = Path(__file__).parent.parent / "static" / "dashboard.html"
    return HTMLResponse(html_path.read_text(encoding="utf-8"))

@router.get("/version")
def version():
    # if MEMORY_MODE:
    #     return {"PostgreSQL version": "memory-mode (no database)"}
    from ..storage import get_connection
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT version();")
    version = cur.fetchone()[0]
    cur.close()
    conn.close()
    return {"PostgreSQL version": version}


@router.get("/stats")
def stats():
    return {"total_test": count_rows("job_insert_buffer")}
