#!/usr/bin/env python3
import os
import time 
import json 
import socket 
import signal 
import sys 
import argparse 
import re
from datetime import datetime, timezone
import requests

"""
Tail a growing NDJSON file (one JSON per line) and POST rows in batches
to FastAPI /ingest/buffer/bulk.

Env:
  PSUTIL_INGEST_BASE_URL="https://<host>/api"  # or full --endpoint
  PSUTIL_INGEST_TOKEN="<INGEST_SHARED_SECRET>" # shared ingest token

Usage:
  python3 tail_ndjson_to_http.py \
    --file "psutil_${PBS_JOBID}.log" \
    --job-id "${PBS_JOBID}" \
    --source-name "psutil_${PBS_JOBID}.log" \
    --batch-size 200 \
    --poll-interval 0.5
"""

def parse_hms_to_seconds(hms: str) -> int:
    try:
        h, m, s = hms.split(":")
        return int(h) * 3600 + int(m) * 60 + int(s)
    except Exception:
        return 0

def parse_mem_to_bytes(s: str) -> int:
    """Parse PBS mem strings like '16000mb', '16gb', '1024kb' (case-insensitive) to bytes."""
    if not s:
        return 0
    m = re.match(r"\s*([\d.]+)\s*([kmgt]?i?b)?\s*$", s.strip(), re.IGNORECASE)
    if not m:
        return 0
    val = float(m.group(1))
    unit = (m.group(2) or "b").lower()
    scale = {
        "b": 1,
        "k": 1024, "kb": 1024, "kib": 1024,
        "m": 1024**2, "mb": 1024**2, "mib": 1024**2,
        "g": 1024**3, "gb": 1024**3, "gib": 1024**3,
        "t": 1024**4, "tb": 1024**4, "tib": 1024**4,
    }.get(unit, 1)
    return int(val * scale)

p = argparse.ArgumentParser()
p.add_argument("--file", required=True, help="Path to psutil NDJSON log")
p.add_argument("--job-id", default=os.environ.get("PBS_JOBID","unknown"))
p.add_argument("--user-id", default=os.environ.get("USER","unknown"))
p.add_argument("--source-name", default="")
p.add_argument("--batch-size", type=int, default=200)
p.add_argument("--poll-interval", type=float, default=0.5)
p.add_argument("--endpoint", default=None, help="Override full bulk URL; else BASE_URL + /ingest/buffer/bulk")
p.add_argument("--idle-exit-seconds", type=float, default=None, help="Exit after N secs with no new lines")
p.add_argument(
    "--exit-on-job-end",
    action="store_true",
    help="Exit once a batch containing event=='job_end' has been successfully sent",
)
args = p.parse_args()

BASE_URL = os.environ.get("PSUTIL_INGEST_BASE_URL")
if not BASE_URL and not args.endpoint:
    print("ERROR: set PSUTIL_INGEST_BASE_URL or pass --endpoint", file=sys.stderr)
    sys.exit(2)
BULK_URL = args.endpoint or (BASE_URL.rstrip("/") + "/ingest/buffer/bulk")

AUTH_TOKEN = os.environ.get("PSUTIL_INGEST_TOKEN")
# Backend accepts text/plain for both NDJSON and JSON array
HEADERS = {"Content-Type": "text/plain"}
if AUTH_TOKEN:
    HEADERS["X-Ingest-Token"] = AUTH_TOKEN

hostname = socket.gethostname()
stop = False
def handle(sig, frm):  # graceful stop on SIGINT/SIGTERM
    global stop
    stop = True
signal.signal(signal.SIGINT, handle)
signal.signal(signal.SIGTERM, handle)

def iso_from_epoch(sec):
    dt = datetime.fromtimestamp(float(sec), tz=timezone.utc)
    return dt.isoformat().replace("+00:00","Z")

def post_bulk(sess, rows):
    # Send as JSON array (backend also accepts NDJSON)
    body = json.dumps(rows)
    for attempt in range(5):
        try:
            r = sess.post(BULK_URL, data=body, headers=HEADERS, timeout=30)
            if r.status_code < 300:
                return True
            if 400 <= r.status_code < 500:
                sys.stderr.write(f"[tailer] 4xx {r.status_code}: {r.text}\n")
                return False
            sys.stderr.write(f"[tailer] 5xx {r.status_code}: {r.text}\n")
        except requests.RequestException as e:
            sys.stderr.write(f"[tailer] POST error: {e}; retrying...\n")
        time.sleep(min(2**attempt, 10))
    return False

def tail():
    # wait for file to appear
    while not os.path.exists(args.file):
        if stop: 
            return
        time.sleep(0.2)

    f = open(args.file, "r")
    inode = os.fstat(f.fileno()).st_ino
    buffer = []
    sess = requests.Session()

    idle_deadline = None
    if args.idle_exit_seconds:
        idle_deadline = time.time() + args.idle_exit_seconds

    def rotated():
        nonlocal inode, f
        try:
            st = os.stat(args.file)
        except FileNotFoundError:
            return True
        return (st.st_ino != inode) or (f.tell() > st.st_size)

    while not stop:
        if rotated():
            try: 
                f.close()
            except Exception: 
                pass
            # reopen (file may be truncated/rotated)
            while True:
                try:
                    f = open(args.file, "r")
                    inode = os.fstat(f.fileno()).st_ino
                    break
                except FileNotFoundError:
                    if stop: 
                        return
                    time.sleep(args.poll_interval)

        pos = f.tell()
        line = f.readline()
        if not line:
            f.seek(pos)
            if buffer:
                # Check if this batch contains a job_end event
                had_job_end = any(r.get("event") == "job_end" for r in buffer)
                if post_bulk(sess, buffer):
                    buffer.clear()
                    if args.exit_on_job_end and had_job_end:
                        # Successfully sent a batch that includes job_end → stop tailing
                        return
                if idle_deadline is not None:
                    idle_deadline = time.time() + args.idle_exit_seconds
            time.sleep(args.poll_interval)
            if idle_deadline is not None and time.time() >= idle_deadline:
                return
            continue

        line = line.strip()
        if not line:
            continue

        try:
            obj = json.loads(line)
        except json.JSONDecodeError as e:
            sys.stderr.write(f"[tailer] bad json line: {e}: {line[:160]}\n")
            continue

        # Ensure identifiers are present on every row (critical for auth scoping & SSE/UI)
        user_id = (getattr(args, "user_id", None) or obj.get("user_id") or "unknown").strip()
        job_id  = (args.job_id or obj.get("job_id") or "unknown").strip()
        if "user_id" not in obj:
            obj["user_id"] = user_id
        if "job_id" not in obj:
            obj["job_id"] = job_id

        # Optional timestamp normalization helper (not required; backend handles ISO/epoch)
        if "t" in obj:
            try:
                float(obj["t"])
            except Exception:
                pass

        # Promote booked_* fields if missing (helps the UI render immediately)
        booked_walltime = obj.get("booked_walltime") or os.environ.get("PBS_RESOURCE_LIST_walltime", "")
        if booked_walltime and "booked_walltime" not in obj:
            obj["booked_walltime"] = booked_walltime

        if "booked_walltime_sec" not in obj and obj.get("booked_walltime"):
            obj["booked_walltime_sec"] = parse_hms_to_seconds(obj["booked_walltime"])

        booked_mem = obj.get("booked_mem") or os.environ.get("PBS_RESOURCE_LIST_mem", "")
        if booked_mem and "booked_mem" not in obj:
            obj["booked_mem"] = booked_mem

        if "booked_mem_bytes" not in obj and obj.get("booked_mem"):
            obj["booked_mem_bytes"] = parse_mem_to_bytes(obj["booked_mem"])

        # Optional source_name and hostname
        if "source_name" not in obj and args.source_name:
            obj["source_name"] = args.source_name
        if "hostname" not in obj:
            obj["hostname"] = hostname

        buffer.append(obj)

        if args.idle_exit_seconds:
            idle_deadline = time.time() + args.idle_exit_seconds

        if len(buffer) >= args.batch_size:
            # Check if this batch contains a job_end event
            had_job_end = any(r.get("event") == "job_end" for r in buffer)
            if post_bulk(sess, buffer):
                buffer.clear()
                if args.exit_on_job_end and had_job_end:
                    # Successfully sent a batch that includes job_end → stop tailing
                    return

    # final flush
    if buffer:
        had_job_end = any(r.get("event") == "job_end" for r in buffer)
        if post_bulk(sess, buffer):
            if args.exit_on_job_end and had_job_end:
                return

if __name__ == "__main__":
    tail()
