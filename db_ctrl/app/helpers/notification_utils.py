from __future__ import annotations
from typing import Dict
from app.storage import execute_sql

def insert_user_notification_from_row(row: Dict) -> None:
    """
    Persist a notification for a job_start/job_end row into hpc_user_notification.
    Expects:
      - row['user_id']   (string user name, e.g. 'ss5270')
      - row['job_id']
      - row['event'] in {'job_start', 'job_end'}
      - optionally row['exit_status']
    """
    user_id = (row.get("user_id") or "").strip()
    job_id = (row.get("job_id") or "").strip()
    event = row.get("event")

    if not user_id or not job_id or event not in ("job_start", "job_end"):
        return  # nothing to do

    # Build the message + job_status we want to store
    if event == "job_start":
        message = f"Job {job_id} has started and is now running."
    else:  # job_end
        exit_status = row.get("exit_status")
        success = False
        try:
            success = (exit_status is not None and int(exit_status) == 0)
        except Exception:
            success = False
        status_text = "completed successfully" if success else "finished with errors"
        message = f"Job {job_id} {status_text}."

    # Insert into hpc_user_notification, resolving uid + jid from user_id / job_id
    try:
        execute_sql(
            """
            INSERT INTO hpc_user_notification (uid, message, related_id, created_at, read)
            SELECT u.uid, %s, j.jid, NOW(), false
            FROM hpc_user u
            LEFT JOIN hpc_job j ON j.job_id = %s
            WHERE u.user_id = %s
            """,
            (message, job_id, user_id),
        )
    except Exception:
        # Never break ingest/SSE if notifications fail
        pass