# 🧠 HPC psutil Logging + Ingestion (Gadi / PBS)

This project provides a **one-command workflow** for running and monitoring jobs on NCI Gadi.  
It automatically logs CPU & memory usage, summarizes results, and can stream telemetry to an HTTP API.

---

## 📦 Components

| File | Description |
|------|--------------|
| `gadi-app` | Main launcher — handles PBS submission, logging, and optional streaming |
| `new_psutil.py` | psutil-based logger (per-CPU, memory, cpusets) |
| `tail_ndjson_to_http.py` | Streams NDJSON logs to HTTP ingest endpoint |
| `mpi_pi.c` | Simple MPI demo program |
| `requirements.txt` | Python dependencies (`psutil`, `requests`) |

---

## ⚙️ Setup on Gadi

If you transferred files from Windows (WinSCP, VS Code, GitHub Desktop, etc.), fix line endings:

```bash
dos2unix ./gadi-app
```

Make the launcher executable:

```bash
chmod +x ./gadi-app
```

Run the command:

```bash
./gadi-app run \
  --load openmpi/4.1.5 \
  --target 'mpicc -O3 -march=native -o mpi_pi mpi_pi.c && mpirun -np $PBS_NCPUS ./mpi_pi 50000000 50 500' \
  --ncpus 2 \
  --mem 2GB \
  --walltime 00:10:00 \
  --api-base "https://loamy-patentably-yolando.ngrok-free.dev" \
  --api-token "super-long-random-string"
```
