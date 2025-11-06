#!/bin/bash
set -euo pipefail

JOB_SCRIPT=${1:-script5a.sh}   # your PBS script from step 1
API_BASE=${PSUTIL_INGEST_BASE_URL:-"https://loamy-patentably-yolando.ngrok-free.dev"}

if [[ ! -f tail_ndjson_to_http.py ]]; then
  echo "ERROR: tail_ndjson_to_http.py not found in $(pwd)" >&2
  exit 2
fi
if [[ ! -f "$JOB_SCRIPT" ]]; then
  echo "ERROR: PBS script $JOB_SCRIPT not found" >&2
  exit 2
fi

# Load python & venv on the login node
module load python3/3.11.7
source /g/data/nf33/ss5270/venvs/py311/bin/activate
python3 -m pip show requests >/dev/null 2>&1 || python3 -m pip install --no-cache-dir requests

# Submit the job and capture the jobid
JOBID=$(qsub "$JOB_SCRIPT")
echo "$JOBID"
# JOBID looks like: 151649311.gadi-pbs
JOBNUM=${JOBID%%.*}
echo "Submitted: $JOBID (num=$JOBNUM)"

# The psutil log path the job will write (shared FS)
LOG="psutil_${JOBID}.log"

# ---- background watcher: append su_actual once epilogue is ready ----
{
  set -euo pipefail
  WORKDIR=$PWD

  # Resolve the PBS output file name we should watch
  JOB_NAME=$(qstat -f "$JOBID" 2>/dev/null | awk -F= '/^[[:space:]]*Job_Name[[:space:]]*=/ {sub(/^[[:space:]]*/,"",$2); sub(/[[:space:]]*$/,"",$2); print $2; exit}')
  JOB_NAME=${JOB_NAME:-mpi_pi}
  EPILOG="$WORKDIR/${JOB_NAME}.o${JOBNUM}"

  # 1) wait until the job leaves the scheduler (Q/R/E -> gone)
  # while qstat "$JOBID" >/dev/null 2>&1; do sleep 5; done

  # 2) wait for the epilogue file to exist and be non-empty
  while [[ ! -s "$EPILOG" ]]; do sleep 2; done

  # 3) wait until it contains "Service Units" (use inotify if available)
  if command -v inotifywait >/dev/null 2>&1; then
    while ! grep -q "Service Units" "$EPILOG"; do
      inotifywait -q -e modify "$EPILOG" || sleep 2
    done
  else
    while ! grep -q "Service Units" "$EPILOG"; do sleep 2; done
  fi

  # 4) parse and append a single NDJSON line with su_actual + exit fields
  su_actual=$(awk -F': *' '/^[[:space:]]*Service Units/ {print $2+0}' "$EPILOG" | head -n1)

  # Everything after "Exit Status:"
  exit_line=$(awk -F': *' '/^[[:space:]]*Exit Status/ {sub(/^[[:space:]]*/,"",$2); print $2; exit}' "$EPILOG")

  # Check if the first token starts with a number
  first_token=$(printf '%s\n' "$exit_line" | awk '{print $1}')
  if [[ "$first_token" =~ ^-?[0-9]+$ ]]; then
    exit_status=$first_token
    exit_reason=$(printf '%s\n' "$exit_line" | sed -nE 's/^[^(]*\((.*)\).*/\1/p')
    exit_reason=${exit_reason:-"Success"}
  else
    # Non-numeric case: store whole line as reason
    exit_status=-1
    exit_reason="$exit_line"
  fi

  # Simple JSON escaping (for quotes/backslashes)
  esc() { s=$1; s=${s//\\/\\\\}; s=${s//\"/\\\"}; printf '%s' "$s"; }
  exit_reason_esc=$(esc "$exit_reason")

  # Avoid duplicate if rerun
  if ! tail -n1 "$LOG" 2>/dev/null | grep -q '"event":"job_end"'; then
    printf '{"event":"job_end","user_id":"%s","job_id":"%s","su_actual":%.3f,"exit_status":%d,"exit_reason":"%s","t":%.3f}\n' \
      "$USER" "$JOBID" "${su_actual:-0}" "$exit_status" "$exit_reason_esc" "$(date +%s.%3N)" >> "$LOG"
    echo "Appended su_actual=$su_actual, exit_status=$exit_status, reason='${exit_reason:-}' → $LOG"
  fi
} &

# Start the tailer on the login node; it will wait for the file to appear,
# then stream lines as the compute job writes them.
export PSUTIL_INGEST_BASE_URL="$API_BASE"
export PSUTIL_INGEST_TOKEN="super-long-random-string"
# export PSUTIL_INGEST_TOKEN="optional-bearer-token-if-you-add-auth"

python3 tail_ndjson_to_http.py \
  --file "$LOG" \
  --job-id "$JOBNUM" \
  --user-id "$USER" \
  --source-name "$LOG" \
  --batch-size 1 \
  --poll-interval 0.5 \
  --idle-exit-seconds 600 \
  --endpoint "${API_BASE%/}/ingest/buffer/bulk"
