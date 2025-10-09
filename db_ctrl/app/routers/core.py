"""
Core routes:
- "/" returns the static dashboard
- "/version" reports DB or memory-mode version
- "/stats" shows a small count from 'test' table (or memory)
"""
from pathlib import Path
from fastapi import APIRouter
from fastapi.responses import HTMLResponse
from ..storage import count_rows, USE_FAKE_DB

# USE_FAKE_DB = True # use the one in storage.py

router = APIRouter(tags=["core"])

@router.get("/", response_class=HTMLResponse)
def root():
    html_path = Path(__file__).parent.parent / "static" / "dashboard.html"
    return HTMLResponse(html_path.read_text(encoding="utf-8"))

@router.get("/version")
def version():
    if USE_FAKE_DB:
        return {"PostgreSQL version": "memory-mode (no database)"}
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
    return {"total_test": count_rows("test")}
