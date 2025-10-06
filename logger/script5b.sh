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

# Start the tailer on the login node; it will wait for the file to appear,
# then stream lines as the compute job writes them.
export PSUTIL_INGEST_BASE_URL="$API_BASE"
# export PSUTIL_INGEST_TOKEN="optional-bearer-token-if-you-add-auth"

python3 tail_ndjson_to_http.py \
  --file "$LOG" \
  --job-id "$JOBNUM" \
  --user-id "$USER" \
  --source-name "$LOG" \
  --batch-size 1 \
  --poll-interval 0.5 \
  --idle-exit-seconds 600 \
  --endpoint "${API_BASE%/}/test/bulk"
