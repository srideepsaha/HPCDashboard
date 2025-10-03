#!/bin/bash
#PBS -P nf33
#PBS -q normal
#PBS -l ncpus=4
#PBS -l mem=16GB
#PBS -l walltime=00:10:00
#PBS -l jobfs=100MB
#PBS -l storage=gdata/nf33+gdata/dk7+scratch/nf33
#PBS -j oe
#PBS -N mpi_pi

set -euo pipefail
cd "$PBS_O_WORKDIR"

# ---------- tunables (override at qsub with -v or export before qsub) ----------
: "${SAMPLES_PER_CHUNK:=50000000}"   # 50M per chunk (uint64)
: "${NUM_CHUNKS:=50}"                # iterations
: "${SLEEP_MS:=0}"                   # sleep per chunk to pad time

# ---------- modules / env ----------
module purge
module load openmpi/4.1.5
module load python3/3.11.7

# optional: activate venv for psutil/pandas loggers
source /g/data/nf33/ss5270/venvs/py311/bin/activate

# ---------- build mpi_pi if needed ----------
if [[ ! -x ./mpi_pi ]]; then
  echo "Compiling mpi_pi.c ..."
  mpicc -O3 -march=native -o mpi_pi mpi_pi.c
fi

# ---------- start loggers ----------
python3 new_psutil.py \
  --tree-pid $$ \
  --interval 0.5 \
  --outfile "psutil_${PBS_JOBID}.log" \
  --summary "psutil_${PBS_JOBID}.summary.json" \
  2> "psutil_err_${PBS_JOBID}.log" &
PSU_PID=$!

python3 pandas_pbs_logger.py --interval 0.5 --outfile "usage_${PBS_JOBID}.csv" &
PBS_PID=$!

sleep 0.5

# ---------- run ----------
echo "Host: $(hostname)"
echo "PWD : $(pwd)"
echo "NCPUS: ${PBS_NCPUS:-unset}"
ls -l ./mpi_pi

# time the run and tee stdout to a file
/usr/bin/time -v mpirun -np "${PBS_NCPUS}" ./mpi_pi \
  "${SAMPLES_PER_CHUNK}" "${NUM_CHUNKS}" "${SLEEP_MS}" \
  2>&1 | tee "mpi_pi_${PBS_JOBID}.log"

# let PBS usage settle
sleep 5

# one-shot PBS snapshot
python3 pandas_pbs_logger.py --outfile "usage_${PBS_JOBID}.csv" --oneshot || true

# stop loggers
for pid in "$PBS_PID" "$PSU_PID"; do
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
done

# quick tails
echo "---- tail usage_${PBS_JOBID}.csv ----"
tail -n 5 "usage_${PBS_JOBID}.csv" || true
echo "---- tail psutil_${PBS_JOBID}.log ----"
tail -n 5 "psutil_${PBS_JOBID}.log" || true
echo "---- psutil summary ----"
[ -f "psutil_${PBS_JOBID}.summary.json" ] && cat "psutil_${PBS_JOBID}.summary.json" || true
