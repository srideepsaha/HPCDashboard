from __future__ import annotations
from typing import Optional, Dict, Any
from app.storage import fetch_json_rows
from app.helpers.time_utils import to_epoch_seconds

def job_exists(job_id: str) -> bool:
    """Return True if a job exists in vw_job_overview."""
    rows = fetch_json_rows(
        "vw_job_overview", where_sql="job_id = %s", params=[job_id], order_sql="LIMIT 1"
    )
    return bool(rows)

def last_end_from_overview(job_id: str) -> Optional[Dict[str, Any]]:
    """
    Read 'end' related fields for a job from vw_job_overview (if present).
    Normalizes 'end_t' to epoch seconds.
    """
    rows = fetch_json_rows(
        "vw_job_overview",
        where_sql="job_id = %s",
        params=[job_id],
        order_sql="LIMIT 1",
    )
    if not rows:
        return None
    o = rows[0]

    return {
        "t": to_epoch_seconds(o.get("end_t")),
        "su_actual": o.get("su_actual"),
        "exit_status": o.get("exit_status"),
        "exit_reason": o.get("exit_reason"),
    }
