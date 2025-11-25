# HPC psutil Logging + Ingestion (Gadi / PBS)

The HPC Dashboard provides a **one-command workflow** for running, monitoring, and tracking jobs on NCI Gadi.  
It wraps PBS job submission, resource logging, optional telemetry streaming, and result summarization into a single tool: **`gadi-app`**.

It is designed to make HPC usage **simple, observable, and automated** — no manual qsub scripts, no guessing resource usage, and no lost logs.

---

# Features

### 1. One-command PBS job submission
`gadi-app` generates a PBS script on the fly, loads modules, activates virtualenvs, compiles C/C++, runs Python, runs MPI, and executes arbitrary shell commands.

### 2. Automatic psutil resource logging
`new_psutil.py` captures:
- Per-CPU utilization  
- Memory usage (RSS/VMS)  
- CPU times  
- Cgroup/cpuset constraints (PBS coresets)  
- Disk usage (jobfs)  
- Wall clock timestamps  
- Job begin/end markers  

Outputs:
- **NDJSON log** per event
- **Summary JSON** after job completion

### 3. Optional HTTP ingestion
Use `--api-base` + `--api-token` to stream NDJSON logs to an API endpoint in real time via `tail_ndjson_to_http.py`.

### 4. MPI support built-in
Use MPI commands directly in `--target`:

```bash
--target "mpicc -O3 -march=native app.c && mpirun -np \$PBS_NCPUS ./a.out"
```

### 5. Python environment bootstrapping
Automatically:
- Loads a Python module  
- Creates a virtualenv (if missing)  
- Installs `pip wheel setuptools`  
- Installs requirements from `requirements.txt`  

### 6. PBS resource auto-tracking
In the job:
- `walltime`
- `mem`
- `project`
- `queue`
- `jobfs`
- Exit code + reason  
- Service Units consumed

### 7. Robust real-time watcher
After submitting:
- Follows PBS output  
- Detects job end  
- Appends final telemetry events  
- Streams logs if API is provided  

No manual `qstat`, no polling loops.

---

# Components

| File | Description |
|------|--------------|
| `gadi-app` | Main launcher; emits PBS scripts, runs jobs, collects logs, streams telemetry |
| `new_psutil.py` | Resource monitor producing NDJSON logs + summary JSON |
| `tail_ndjson_to_http.py` | Streams NDJSON log events to an HTTP ingestion API |
| `mpi_pi.c` | Example MPI test application |
| `requirements.txt` | Python dependencies (`psutil`, `requests`) |

---

# Setup on Gadi

If you transferred files from **Windows / WinSCP**, convert line endings:

```bash
dos2unix ./gadi-app
```

Make the launcher executable:

```bash
chmod +x ./gadi-app
```

---

# ▶Example Run Command

To see all available options:
```bash
./gadi-app run --help
```

Run an MPI job with telemetry streaming:

Successful Job

```bash
./gadi-app run \
  --load openmpi/4.1.5 \
  --target 'mpicc -O3 -march=native -o mpi_pi mpi_pi.c && mpirun -np $PBS_NCPUS ./mpi_pi 50000000 50 700' \
  --ncpus 2 \
  --mem 2GB \
  --walltime 00:10:00 \
  --api-base "https://paris-unspurious-matthew.ngrok-free.dev" \
  --api-token "super-long-random-string"
```

Job Failure Due to Low Walltime
```bash
./gadi-app run \
  --load openmpi/4.1.5 \
  --target 'mpicc -O3 -march=native -o mpi_pi mpi_pi.c && mpirun -np $PBS_NCPUS ./mpi_pi 50000000 50 700' \
  --ncpus 2 \
  --mem 2GB \
  --walltime 00:00:20 \
  --api-base "https://paris-unspurious-matthew.ngrok-free.dev" \
  --api-token "super-long-random-string"
```
### Note: If walltime is too low(<20 sec), script may not have enought time to publish the job_start line and telemetry will not work.

---

# Output Files Produced

After the job finishes, you will find:

| File | Purpose |
|------|---------|
| `psutil_<JOBID>.log` | NDJSON stream of all telemetry events |
| `psutil_<JOBID>.summary.json` | Final summarized resource usage |
| `job_<JOBID>.log` | /usr/bin/time -v output of the job |
| `<JOBNAME>.o<NUM>` | PBS combined stdout/stderr |

---

# Typical Workflow

1. Write your Python, C, C++, or MPI program  
2. Run it via `gadi-app` instead of `qsub`  
3. Watch logs appear live  
4. Receive real-time telemetry (if API provided)  
5. Analyse summary JSON after completion  

You no longer need:
- manual PBS scripts  
- qsub/qstat loops  
- guessing resource usage  
- missing telemetry  

Everything is automated.

---

# Recommended Use Cases

- MPI jobs needing per-core monitoring  
- Python jobs requiring psutil instrumentation  
- High-frequency telemetry streaming for dashboards  
- Teaching HPC users simple job submission  
- Workflows where reproducibility + logging matter

