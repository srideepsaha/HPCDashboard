#!/usr/bin/env python3
import os, time, json, socket, signal, sys, argparse
from datetime import datetime, timezone
import requests

"""
Tail a growing NDJSON file (one JSON per line) and POST rows in batches
to FastAPI /test/bulk.

Environment:
  export PSUTIL_INGEST_BASE_URL="https://<your-ngrok-or-host>"
  # optional auth:
  export PSUTIL_INGEST_TOKEN="secret-or-jwt"

Example:
  python3 tail_ndjson_to_http.py \
    --file "psutil_${PBS_JOBID}.log" \
    --job-id "${PBS_JOBID}" \
    --source-name "psutil_${PBS_JOBID}.log" \
    --batch-size 200 \
    --poll-interval 0.5
"""

p = argparse.ArgumentParser()
p.add_argument("--file", required=True, help="Path to psutil NDJSON log")
p.add_argument("--job-id", default=os.environ.get("PBS_JOBID","unknown"))
p.add_argument("--user-id", default=os.environ.get("USER","unknown"))
p.add_argument("--source-name", default="")
p.add_argument("--batch-size", type=int, default=200)
p.add_argument("--poll-interval", type=float, default=0.5)
p.add_argument("--endpoint", default=None, help="Override full bulk URL; else BASE_URL + /test/bulk")
p.add_argument("--idle-exit-seconds", type=float, default=None, help="Exit after N secs with no new lines")
args = p.parse_args()

BASE_URL = os.environ.get("PSUTIL_INGEST_BASE_URL")
if not BASE_URL and not args.endpoint:
    print("ERROR: set PSUTIL_INGEST_BASE_URL or pass --endpoint", file=sys.stderr); sys.exit(2)
BULK_URL = args.endpoint or (BASE_URL.rstrip("/") + "/test/bulk")

AUTH_TOKEN = os.environ.get("PSUTIL_INGEST_TOKEN")
HEADERS = {"Content-Type":"application/json"}
if AUTH_TOKEN: HEADERS["Authorization"] = f"Bearer {AUTH_TOKEN}"

hostname = socket.gethostname()
stop = False
def handle(sig, frm):  # graceful stop on SIGINT/SIGTERM
    global stop; stop = True
signal.signal(signal.SIGINT, handle)
signal.signal(signal.SIGTERM, handle)

def iso_from_epoch(sec):
    # sec can be float
    dt = datetime.fromtimestamp(float(sec), tz=timezone.utc)
    return dt.isoformat().replace("+00:00","Z")

def post_bulk(sess, rows):
    body = json.dumps(rows)
    for attempt in range(5):
        try:
            r = sess.post(BULK_URL, data=body, headers=HEADERS, timeout=30)
            if r.status_code < 300: return True
            if 400 <= r.status_code < 500:
                sys.stderr.write(f"[tailer] 4xx {r.status_code}: {r.text}\n"); return False
            sys.stderr.write(f"[tailer] 5xx {r.status_code}; retrying...\n")
        except requests.RequestException as e:
            sys.stderr.write(f"[tailer] POST error: {e}; retrying...\n")
        time.sleep(min(2**attempt, 10))
    return False

def tail():
    # wait for file to appear
    while not os.path.exists(args.file):
        if stop: return
        time.sleep(0.2)

    f = open(args.file, "r")
    inode = os.fstat(f.fileno()).st_ino
    buffer = []
    sess = requests.Session()

    idle_deadline = None
    if args.idle_exit_seconds:
        idle_deadline = time.time() + args.idle_exit_seconds

    def rotated():
        nonlocal inode
        try:
            st = os.stat(args.file)
        except FileNotFoundError:
            return True
        return (st.st_ino != inode) or (f.tell() > st.st_size)

    while not stop:
        if rotated():
            try: f.close()
            except Exception: pass
            # reopen (file may be truncated/rotated)
            while True:
                try:
                    f = open(args.file, "r")
                    inode = os.fstat(f.fileno()).st_ino
                    break
                except FileNotFoundError:
                    if stop: return
                    time.sleep(args.poll_interval)

        pos = f.tell()
        line = f.readline()
        if not line:
            f.seek(pos)
            if buffer:
                if post_bulk(sess, buffer): buffer.clear()
                if idle_deadline is not None:
                    idle_deadline = time.time() + args.idle_exit_seconds
            time.sleep(args.poll_interval)
            if idle_deadline is not None and time.time() >= idle_deadline:
                return
            continue

        line = line.strip()
        if not line:  # skip blanks
            continue

        try:
            obj = json.loads(line)
        except json.JSONDecodeError as e:
            sys.stderr.write(f"[tailer] bad json line: {e}: {line[:160]}\n")
            continue

        # Build envelope expected by your /test/bulk
        row_ts = None
        if "t" in obj:
            try: row_ts = iso_from_epoch(obj["t"])
            except Exception: row_ts = None
        if row_ts is None:
            row_ts = datetime.now(timezone.utc).isoformat().replace("+00:00","Z")

        user_id = getattr(args, "user_id", None) or obj.get("user_id") or "unknown"
        job_id  = args.job_id or obj.get("job_id") or "unknown"

        buffer.append({
            "job_id": job_id,
            "user_id": user_id,
            "hostname": hostname,
            "source_file": args.source_name or os.path.basename(args.file),
            "row_ts": row_ts,
            "payload": obj
        })

        if args.idle_exit_seconds:
            idle_deadline = time.time() + args.idle_exit_seconds

        if len(buffer) >= args.batch_size:
            if post_bulk(sess, buffer): buffer.clear()

    # final flush
    if buffer:
        post_bulk(sess, buffer)

if __name__ == "__main__":
    tail()
