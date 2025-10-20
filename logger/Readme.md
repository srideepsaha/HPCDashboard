# HPC psutil Logging + Ingestion

This project includes:

- **mpi_pi.c** — a demo MPI program  
- **cpuacct_percpu_logger.py** — per-CPU psutil logger that writes NDJSON and a summary JSON  
- **tail_ndjson_to_http.py** — tailer that batches NDJSON lines and POSTs them to a FastAPI endpoint  
- Optional **FastAPI backend** that stores JSON into PostgreSQL  


---

## Features of the Logger

- Tracks **per-CPU performance**
- Detects **CPU spikes**
- Detects **cpusets** and resource usage on PBS/Gadi
- Produces **summary JSON** with CPU and memory peaks


---

## Requirements

**On Gadi (PBS/NCI):**
```
module load openmpi
module load python3/3.11.7
```

**Python packages:**
```
psutil
requests
```

**Optional:** FastAPI backend with `/test/bulk` endpoint to receive logs.


---

## Build the MPI demo

```
mpicc -O3 -march=native -o mpi_pi mpi_pi.c
```


---

## Running on PBS/Gadi

### Example PBS script (`script5a.sh`)
```
#!/bin/bash
#PBS -l ncpus=4,mem=8GB,walltime=00:10:00
#PBS -q normal
#PBS -P your_project
#PBS -l wd

set -euo pipefail

module load openmpi
module load python3/3.11.7

source /g/data/nf33/ss5270/venvs/py311/bin/activate
python3 -m pip show psutil >/dev/null 2>&1 || python3 -m pip install --no-cache-dir psutil

LOG="psutil_${PBS_JOBID}.log"
SUMMARY="psutil_${PBS_JOBID}.summary.json"

python3 cpuacct_percpu_logger.py \
  --tree-pid $$ \
  --interval 0.5 \
  --outfile "$LOG" \
  --summary "$SUMMARY" \
  --user-id "$USER" \
  --job-id "$PBS_JOBID" &

LOGGER_PID=$!

mpirun -np 4 ./mpi_pi

kill -TERM "$LOGGER_PID" 2>/dev/null || true
wait "$LOGGER_PID" || true
```

The logger writes:
- `psutil_<JOBID>.log` → one JSON line per sample  
- `psutil_<JOBID>.summary.json` → summary JSON


---

## Streaming Logs to the Backend

### Tailer script
```
#!/bin/bash
set -euo pipefail

JOB_SCRIPT=${1:-script5a.sh}
API_BASE=${PSUTIL_INGEST_BASE_URL:-"https://<your-ngrok-or-host>"}

module load python3/3.11.7
source /g/data/nf33/ss5270/venvs/py311/bin/activate
python3 -m pip show requests >/dev/null 2>&1 || python3 -m pip install --no-cache-dir requests

JOBID=$(qsub "$JOB_SCRIPT")
JOBNUM=${JOBID%%.*}
LOG="psutil_${JOBID}.log"

export PSUTIL_INGEST_BASE_URL="$API_BASE"

python3 tail_ndjson_to_http.py \
  --file "$LOG" \
  --job-id "$JOBNUM" \
  --user-id "$USER" \
  --source-name "$LOG" \
  --batch-size 200 \
  --poll-interval 0.5 \
  --idle-exit-seconds 600 \
  --endpoint "${API_BASE%/}/test/bulk"
```


---

## Tailer Details

Each POST includes:
```json
{
  "job_id": "<JOBNUM>",
  "user_id": "<USER>",
  "hostname": "<host>",
  "source_file": "psutil_<JOBID>.log",
  "row_ts": "2025-10-06T12:34:56Z",
  "payload": { ... original logger JSON ... }
}
```

**CLI Flags**
```
--file <path>
--job-id <id>
--user-id <id>
--batch-size <n>
--poll-interval <seconds>
--idle-exit-seconds <seconds>
--endpoint <url>
```


---

## Backend API Routes

**If using `/test` routes:**
- `POST /test/bulk` — insert list of JSON rows  
- `GET /test` — list rows  
- `GET /test/search?user_id=<user>&job_id=<id>` — filter  
- `GET /test/psearch` — pattern search  

**If using `/ingest/psutil` routes:**
- `POST /ingest/psutil` — insert psutil log lines  
- `GET /psutil/window?start=<epoch>&end=<epoch>` — query by time  


---

## Example Outputs

**NDJSON Record**
```json
{
  "t": 1728200552.43,
  "allowed_cpus": [0,1,2,3],
  "cpu_pct_sum": 210.3,
  "rss_bytes_sum": 854921216,
  "n_procs": 38
}
```

**Summary JSON**
```json
{
  "user_id": "ss5270",
  "job_id": "151649311.gadi-pbs",
  "t_start": "2025-10-06T12:00:00+0000",
  "t_end": "2025-10-06T12:10:00+0000",
  "duration_sec": 600.5,
  "samples": 1200,
  "cpu_pct_sum_peak": 395.2,
  "rss_gb_peak": 1.24
}
```


---

## Troubleshooting

- **Only one HTTP POST seen:**  
  Normal — the tailer batches up to `--batch-size` lines per request.  
  Use `--batch-size 1` for debugging.

- **400/500 errors:**  
  Ensure the payload is valid JSON array and endpoint is reachable.

- **No data received:**  
  Confirm the log path matches the compute node output,  
  ensure shared filesystem visibility,  
  and verify that the ngrok or endpoint URL is accessible.
