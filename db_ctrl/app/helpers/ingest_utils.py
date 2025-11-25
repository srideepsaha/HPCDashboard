from __future__ import annotations
from typing import Dict, List
from fastapi import HTTPException
from app.helpers.overview_utils import job_exists
import json

def parse_bulk_raw(raw: str) -> List[Dict]:
    """
    Parse a 'bulk' payload that may be:
      - a JSON array
      - a single JSON object
      - NDJSON text
    Also validates each row is an object with a non-empty 'job_id'.
    """
    # Try strict JSON first (object or array). Otherwise NDJSON.
    try:
        obj = json.loads(raw)
        rows = obj if isinstance(obj, list) else [obj]
    except Exception:
        try:
            rows = [json.loads(ln) for ln in raw.splitlines() if ln.strip()]
        except Exception:
            raise HTTPException(400, "No valid JSON objects found")
    if not rows:
        raise HTTPException(400, "No valid JSON objects found")

    # Validate each row is dict and has job_id
    # Can comment out this block of code if there are performance issues
    for i, r in enumerate(rows):
        if not isinstance(r, dict):
            raise HTTPException(400, f"Record at index {i} is not a JSON object")
        if not isinstance(r.get("job_id"), str) or not r["job_id"].strip():
            raise HTTPException(400, f"Record at index {i} missing valid 'job_id'")
    return rows

def job_started(rows: List[Dict]) -> None:
    """
    Enforce that for each job_id in this batch:
      - either the job already exists, or
      - the FIRST record in the batch for that job is an event=job_start
    Raises HTTP 400 listing offending job_ids.
    """
    first_seen: dict[str, dict] = {}  # first record for the job_id from this batch
    jobs_not_started: list[str] = []
    for r in rows:
        jid = r["job_id"]
        if jid not in first_seen:
            first_seen[jid] = r

    for jid, first in first_seen.items():
        if job_exists(jid):
            continue
        if first.get("event") != "job_start":
            jobs_not_started.append(jid)

    if jobs_not_started:
        raise HTTPException(
            status_code=400,
            detail={
                "error": f"Job {', '.join(jobs_not_started)} has no prior job_start; insert a job_start record first."
            },
        )

