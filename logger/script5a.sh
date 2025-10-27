#!/bin/bash
#PBS -P nf33
#PBS -q normal
#PBS -l ncpus=4
#PBS -l mem=4GB
#PBS -l walltime=00:10:00
#PBS -l jobfs=100MB
#PBS -l storage=gdata/nf33+gdata/dk7+scratch/nf33
#PBS -j oe
#PBS -N mpi_pi

set -euo pipefail
cd "$PBS_O_WORKDIR"

: "${SAMPLES_PER_CHUNK:=50000000}"
: "${NUM_CHUNKS:=50}"
: "${SLEEP_MS:=500}"

module purge
module load openmpi/4.1.5
module load python3/3.11.7
source /g/data/nf33/ss5270/venvs/py311/bin/activate

# -------- get booked walltime from PBS (HH:MM:SS) --------
BOOKED_WALLTIME=$(
  qstat -f "$PBS_JOBID" 2>/dev/null \
  | awk -F= '/Resource_List.walltime/ {gsub(/[[:space:]]/,"",$2); print $2; exit}'
)
BOOKED_WALLTIME="${BOOKED_WALLTIME:-00:00:00}"
echo "Booked walltime: $BOOKED_WALLTIME"

# -------- get booked memory from PBS --------
BOOKED_MEM=$(
  qstat -f "$PBS_JOBID" 2>/dev/null \
  | awk -F= '/Resource_List.mem/ {gsub(/[[:space:]]/,"",$2); print $2; exit}'
)
BOOKED_MEM="${BOOKED_MEM:-0GB}"
echo "Booked memory: $BOOKED_MEM"

# -------- get queue, job name, and project from PBS --------
QUEUE=$(
  qstat -f "$PBS_JOBID" 2>/dev/null \
  | awk -F= '/^[[:space:]]*queue[[:space:]]*=/ {gsub(/[[:space:]]/,"",$2); print $2; exit}'
)
QUEUE="${QUEUE:-unknown}"
echo "Queue: $QUEUE"

JOB_NAME=$(
  qstat -f "$PBS_JOBID" 2>/dev/null \
  | awk -F= '/^[[:space:]]*Job_Name[[:space:]]*=/ {sub(/^[[:space:]]*/,"",$2); sub(/[[:space:]]*$/,"",$2); print $2; exit}'
)
JOB_NAME="${JOB_NAME:-${PBS_JOBNAME:-unknown}}"
echo "Job name: $JOB_NAME"

PROJECT=$(
  qstat -f "$PBS_JOBID" 2>/dev/null \
  | awk -F= '/^[[:space:]]*project[[:space:]]*=/ {gsub(/[[:space:]]/,"",$2); print $2; exit}'
)
PROJECT="${PROJECT:-unknown}"
echo "Project: $PROJECT"

# Build if needed
if [[ ! -x ./mpi_pi ]]; then
  echo "Compiling mpi_pi.c ..."
  mpicc -O3 -march=native -o mpi_pi mpi_pi.c
fi

# --- psutil logger writes to a SHARED ABSOLUTE PATH (very important) ---
PSU_LOG="$PBS_O_WORKDIR/psutil_${PBS_JOBID}.log"
PSU_SUM="$PBS_O_WORKDIR/psutil_${PBS_JOBID}.summary.json"

# ---- add initial job_start event ----
printf '{"event":"job_start","user_id":"%s","job_id":"%s","queue":"%s","job_name":"%s","project":"%s","booked_walltime":"%s","booked_mem":"%s","t":%.3f}\n' \
       "$USER" "$PBS_JOBID" "$QUEUE" "$JOB_NAME" "$PROJECT" "$BOOKED_WALLTIME" "$BOOKED_MEM" "$(date +%s.%3N)" > "$PSU_LOG"
echo "Prepended job_start event → $PSU_LOG"

python3 new_psutil.py \
  --tree-pid $$ \
  --interval 0.5 \
  --outfile "$PSU_LOG" \
  --summary "$PSU_SUM" \
  --user-id "$USER"\
  --job-id "$PBS_JOBID"\
  --booked-walltime "$BOOKED_WALLTIME" \
  --booked-mem "$BOOKED_MEM" \
  --queue "$QUEUE" \
  --job-name "$JOB_NAME" \
  --project "$PROJECT" \
  2> "$PBS_O_WORKDIR/psutil_err_${PBS_JOBID}.log" &
PSU_PID=$!

# Run workload
/usr/bin/time -v mpirun -np "${PBS_NCPUS}" ./mpi_pi \
  "${SAMPLES_PER_CHUNK}" "${NUM_CHUNKS}" "${SLEEP_MS}" \
  2>&1 | tee "$PBS_O_WORKDIR/mpi_pi_${PBS_JOBID}.log"

# Let logger flush a little more
# sleep 5

# Stop logger
kill "$PSU_PID" 2>/dev/null || true
wait "$PSU_PID" 2>/dev/null || true

# Quick tails (for debugging)
echo "---- tail $PSU_LOG ----"
tail -n 5 "$PSU_LOG" || true
echo "---- psutil summary ----"
[ -f "$PSU_SUM" ] && cat "$PSU_SUM" || true
