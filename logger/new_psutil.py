#!/usr/bin/env python3
"""
CPUACCT-ONLY per-CPU logger for PBS/NCI Gadi (hardened cpuset detection)

- Uses cgroup v1 **cpuacct.usage_percpu** deltas → exact per-CPU on-CPU time.
- Derives **allowed_cpus** from cpuset.cpus using the **same relative cgroup path**
  as the discovered cpuacct cgroup (authoritative), then falls back to
  /proc/self/cpuset, /proc/self/status, then sched_getaffinity.
- Emits JSONL records compatible with your prior logger + a summary JSON.
- No 'diag' field is emitted in records.

Additional fields supported and recorded:
- queue          (PBS -q)
- job_name       (PBS -N)
- project        (PBS -P)
- booked_mem     (from PBS Resource_List.mem)
- booked_mem_bytes (parsed to bytes)
"""

import argparse
import atexit
import json
import os
import signal
import time
from typing import List, Optional, Tuple

import psutil

# ------------------------------- helpers ------------------------------------

def now_iso(ts: Optional[float] = None) -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S%z", time.localtime(ts or time.time()))

def snapshot_tree_pids(root_pid: int):
    try:
        root = psutil.Process(root_pid)
    except psutil.NoSuchProcess:
        return []
    procs = {root}
    procs.update(root.children(recursive=True))
    return [p.pid for p in procs if p.is_running()]

def parse_cpuset_list(s: str) -> List[int]:
    # e.g. "0-3,8,10-11"
    out: List[int] = []
    if not s:
        return out
    for part in s.split(','):
        part = part.strip()
        if not part:
            continue
        if '-' in part:
            a, b = part.split('-', 1)
            out.extend(range(int(a), int(b) + 1))
        else:
            out.append(int(part))
    return sorted(set(out))

def parse_hms_to_seconds(hms: str) -> int:
    """Convert HH:MM:SS to seconds (returns 0 on parse failure)."""
    try:
        h, m, s = hms.split(":")
        return int(h) * 3600 + int(m) * 60 + int(s)
    except Exception:
        return 0

def parse_mem_to_bytes(s: str) -> int:
    """
    Parse mem strings like '4096', '4096kB', '4GB', '4 GiB', '512mb', '1tb' into bytes.
    Uses IEC multiples (Ki/Mi/Gi/Ti ~ powers of 1024). Case/space insensitive.
    """
    if not s:
        return 0
    t = s.strip().replace(" ", "").lower()
    units = {
        "b": 1,
        "k": 1024, "kb": 1024, "kib": 1024,
        "m": 1024**2, "mb": 1024**2, "mib": 1024**2,
        "g": 1024**3, "gb": 1024**3, "gib": 1024**3,
        "t": 1024**4, "tb": 1024**4, "tib": 1024**4,
    }
    i = 0
    while i < len(t) and (t[i].isdigit() or t[i] == "."):
        i += 1
    num_part = t[:i] or "0"
    unit_part = t[i:] or "b"
    try:
        val = float(num_part)
    except ValueError:
        return 0
    mul = units.get(unit_part, 1)
    return int(val * mul)

# ------------------------------ cgroup discovery -----------------------------

def _cpuacct_mount_candidates():
    return (
        "/sys/fs/cgroup/cpuacct",
        "/sys/fs/cgroup/cpu,cpuacct",
        "/sys/fs/cgroup/cpuacct,cpu",
    )

def find_cpuacct_cgroup_for_self() -> str:
    """Return absolute path to the cpuacct cgroup for this process, or raise."""
    try:
        with open("/proc/self/cgroup") as f:
            lines = f.read().splitlines()
    except FileNotFoundError:
        lines = []

    # format per line: 2:cpu,cpuacct:/some/rel/path
    for line in lines:
        parts = line.strip().split(":", 3)
        if len(parts) >= 3 and 'cpuacct' in parts[1]:
            rel = parts[2].lstrip('/')
            for root in _cpuacct_mount_candidates():
                p = os.path.join(root, rel)
                if os.path.exists(os.path.join(p, "cpuacct.usage_percpu")):
                    return p

    # Fallback: shallow search under common mounts
    for root in _cpuacct_mount_candidates():
        if not os.path.isdir(root):
            continue
        for dirpath, _dirs, files in os.walk(root):
            if "cpuacct.usage_percpu" in files:
                return dirpath
    raise RuntimeError("cpuacct cgroup not found (need cgroup v1 cpuacct)")

def read_cpuacct_usage_percpu(cpuacct_path: str) -> List[int]:
    with open(os.path.join(cpuacct_path, "cpuacct.usage_percpu")) as fh:
        # space-separated ns per logical CPU
        return [int(x) for x in fh.read().strip().split()]

# ----------------------------- cpuset detection ------------------------------

def allowed_cpus_via_cpuacct_relative(cpuacct_path: str) -> Tuple[Optional[List[int]], Optional[str]]:
    """
    Try to read cpuset.cpus using the SAME relative cgroup path as cpuacct_path.
    Returns (cpus, cpuset_path_used).
    """
    # Try all common mount points for cpuset
    cpuset_mounts = (
        "/sys/fs/cgroup/cpuset",
        "/sys/fs/cgroup/cpuset,cpu",
        "/sys/fs/cgroup/cpu,cpuset",
    )

    for cpuacct_root in _cpuacct_mount_candidates():
        if cpuacct_path.startswith(cpuacct_root + "/"):
            rel = os.path.relpath(cpuacct_path, start=cpuacct_root)
            for cpuset_root in cpuset_mounts:
                cpuset_file = os.path.join(cpuset_root, rel, "cpuset.cpus")
                try:
                    with open(cpuset_file) as fh:
                        return parse_cpuset_list(fh.read().strip()), os.path.dirname(cpuset_file)
                except (FileNotFoundError, PermissionError):
                    continue
            break  # found a matching cpuacct root; no need to try others
    return None, None

def allowed_cpus_via_proc_cpuset() -> Tuple[Optional[List[int]], Optional[str]]:
    """Fallback: map /proc/self/cpuset to cpuset.cpus."""
    try:
        with open("/proc/self/cpuset") as fh:
            rel = fh.read().strip()  # e.g. "/pbspro/jobs/12345" or "/"
        if not rel or rel == "/":
            return None, None
        cpuset_file = os.path.join("/sys/fs/cgroup/cpuset", rel.lstrip("/"), "cpuset.cpus")
        with open(cpuset_file) as fh:
            return parse_cpuset_list(fh.read().strip()), os.path.dirname(cpuset_file)
    except (FileNotFoundError, PermissionError):
        return None, None

def allowed_cpus_via_proc_status() -> Tuple[Optional[List[int]], Optional[str]]:
    try:
        with open("/proc/self/status") as fh:
            for line in fh:
                if line.startswith("Cpus_allowed_list:"):
                    return parse_cpuset_list(line.split(":", 1)[1].strip()), "proc/self/status:Cpus_allowed_list"
    except FileNotFoundError:
        pass
    return None, None

def get_allowed_cpus(cpuacct_path: str) -> Tuple[List[int], Optional[str]]:
    """
    Determine allowed CPUs with preference for cpuset that matches cpuacct path.
    Returns (allowed_cpus, cpuset_path_used).
    """
    cpus, used_path = allowed_cpus_via_cpuacct_relative(cpuacct_path)
    if cpus:
        return cpus, used_path

    cpus, used_path = allowed_cpus_via_proc_cpuset()
    if cpus:
        return cpus, used_path

    cpus, used_path = allowed_cpus_via_proc_status()
    if cpus:
        return cpus, used_path

    try:
        cpus_list = sorted(os.sched_getaffinity(0))  # type: ignore[arg-type]
        return cpus_list, "sched_getaffinity(0)"
    except Exception:
        n = psutil.cpu_count(logical=True) or 1
        return list(range(n)), "logical_cpu_count_fallback"

# ---------------------- system-percpu via cpu_times deltas -------------------

def _percpu_busy_pct_between(ct0: List[psutil._common.scpustats],
                             ct1: List[psutil._common.scpustats]) -> List[float]:
    """
    Compute busy% per logical CPU strictly over the interval between ct0 and ct1
    using psutil.cpu_times(percpu=True) deltas. Idle := idle + iowait; busy := rest.
    """
    # Align lengths conservatively
    m = max(len(ct0), len(ct1))
    if len(ct0) < m:
        ct0 = ct0 + [ct0[-1]] * (m - len(ct0))
    if len(ct1) < m:
        ct1 = ct1 + [ct1[-1]] * (m - len(ct1))

    def busy_idle(t):
        idle = getattr(t, "idle", 0.0) + getattr(t, "iowait", 0.0)
        busy = (
            getattr(t, "user", 0.0) + getattr(t, "nice", 0.0) + getattr(t, "system", 0.0) +
            getattr(t, "irq", 0.0) + getattr(t, "softirq", 0.0) + getattr(t, "steal", 0.0)
        )
        return busy, idle

    out: List[float] = []
    for a, b in zip(ct0, ct1):
        b0, i0 = busy_idle(a)
        b1, i1 = busy_idle(b)
        dbusy = max(0.0, b1 - b0)
        didle = max(0.0, i1 - i0)
        total = dbusy + didle
        out.append(0.0 if total <= 0.0 else (dbusy / total) * 100.0)
    return out

# ------------------------------- main logger --------------------------------

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--tree-pid", type=int, required=True, help="root of job tree for RSS/n_procs only")
    ap.add_argument("--interval", type=float, default=0.5)
    ap.add_argument("--outfile", required=True)
    ap.add_argument("--summary", required=True)

    ap.add_argument("--user-id", default=os.environ.get("USER", "unknown"), help="User ID to record with each row and in the summary")
    ap.add_argument("--job-id", default=os.environ.get("PBS_JOBID", "unknown"), help="Job ID to record with each row and in the summary")

    ap.add_argument("--booked-walltime", default=os.environ.get("PBS_RESOURCE_LIST_walltime", ""),
                    help="Booked walltime (HH:MM:SS), defaults to PBS_RESOURCE_LIST_walltime")
    ap.add_argument("--booked-mem", default=os.environ.get("PBS_RESOURCE_LIST_mem", ""),
                    help="Booked memory string, e.g. 4GB (for summary/records)")

    # NEW metadata fields from PBS
    ap.add_argument("--queue", default=os.environ.get("PBS_QUEUE", "unknown"), help="PBS queue (-q)")
    ap.add_argument("--job-name", default=os.environ.get("PBS_JOBNAME", "unknown"), help="PBS job name (-N)")
    ap.add_argument("--project", default=os.environ.get("PBS_PROJECT", "unknown"), help="PBS project/account (-P)")

    args = ap.parse_args()

    # Compute booked walltime seconds
    booked_walltime = args.booked_walltime or ""
    booked_walltime_sec = parse_hms_to_seconds(booked_walltime)

    # Compute mem bytes from string once
    booked_mem_bytes = parse_mem_to_bytes(args.booked_mem)

    # Discover cpuacct cgroup (hard fail if missing)
    cpuacct_path = find_cpuacct_cgroup_for_self()

    # Allowed CPUs for display + ordering (authoritative cpuset path that matches cpuacct)
    allowed_cpus, cpuset_path_used = get_allowed_cpus(cpuacct_path)

    # Stats for summary
    t_start_wall = time.time()
    t_start_mono = time.monotonic()
    samples = 0
    cpu_pct_sum_peak = 0.0
    rss_peak = 0
    n_procs_peak = 0
    cpu_core_seconds_acc = 0.0
    cpu_core_seconds_by_cpu = [0.0] * len(allowed_cpus)
    tree_percpu_pct_peak = [0.0] * len(allowed_cpus)
    system_percpu_pct_peak = [0.0] * len(allowed_cpus)

    stop = {"flag": False}

    def _sig_handler(signum, frame):
        stop["flag"] = True

    for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP, signal.SIGQUIT):
        signal.signal(sig, _sig_handler)

    def write_summary():
        t_end_mono = time.monotonic()
        dur = max(0.0, t_end_mono - t_start_mono)
        tree_avg_pct_by_cpu = [(secs / dur) * 100.0 if dur > 0 else 0.0 for secs in cpu_core_seconds_by_cpu]
        summary = {
            # PBS/job/user metadata
            "user_id": args.user_id,
            "job_id": args.job_id,
            "queue": args.queue,
            "job_name": args.job_name,
            "project": args.project,

            "t_start": now_iso(t_start_wall),
            "t_end": now_iso(),
            "duration_sec": dur,
            "samples": samples,
            "interval_sec": args.interval,
            "tree_pid": args.tree_pid,

            "allowed_cpus": allowed_cpus,
            "mode": "cpuacct",
            # kept in summary for diagnostics:
            "cpuacct_path": cpuacct_path,
            "cpuset_path_used": cpuset_path_used,

            "cpu_pct_sum_peak": cpu_pct_sum_peak,
            "rss_bytes_peak": rss_peak,
            "rss_gb_peak": rss_peak / (1024 ** 3) if rss_peak else 0.0,
            "n_procs_peak": n_procs_peak,
            "cpu_core_seconds": cpu_core_seconds_acc,
            "avg_cpu_percent_over_run": ((cpu_core_seconds_acc / dur) * 100.0) if dur > 0 else 0.0,
            "cpu_core_seconds_by_cpu": cpu_core_seconds_by_cpu,
            "tree_avg_cpu_percent_by_cpu": tree_avg_pct_by_cpu,
            "tree_percpu_pct_peak": tree_percpu_pct_peak,
            "system_percpu_pct_peak": system_percpu_pct_peak,

            # booked resources
            "booked_walltime": booked_walltime,
            "booked_walltime_sec": booked_walltime_sec,
            "booked_mem": args.booked_mem,
            "booked_mem_bytes": booked_mem_bytes,
            "booked_mem_gb": (booked_mem_bytes / (1024 ** 3)) if booked_mem_bytes else 0.0,

            "notes": {
                "method": "cgroup v1 cpuacct.usage_percpu deltas (ns) → per-CPU seconds → %",
                "cpu_pct_sum": "Sum over job cgroup; 400% ~ 4 full CPUs on this node.",
                "system_percpu_pct": "From psutil.cpu_times(percpu=True) deltas over the tick window.",
                "cpuset_alignment": "allowed_cpus derived from cpuset.cpus using the SAME relative cgroup path as cpuacct.",
            },
        }
        tmp = args.summary + ".tmp"
        with open(tmp, "w") as s:
            json.dump(summary, s, indent=2)
        os.replace(tmp, args.summary)

    atexit.register(write_summary)

    with open(args.outfile, "a", buffering=1) as f:
        while not stop["flag"]:
            tick_end = time.monotonic() + args.interval

            # --- Start-of-tick snapshots ---
            u0 = read_cpuacct_usage_percpu(cpuacct_path)
            ct0 = psutil.cpu_times(percpu=True)
            t0 = time.monotonic()

            # Track RSS/n_procs peak within the tick while we wait
            rss_bytes_peak_tick = 0
            n_procs_tick = 0

            # lightweight sampling loop (RSS/procs only)
            while True:
                now = time.monotonic()
                if now >= tick_end:
                    break

                # rss + nprocs (from your job tree root)
                pids = snapshot_tree_pids(args.tree_pid)
                n_procs_tick = max(n_procs_tick, len(pids))
                rss_sum = 0
                for pid in pids:
                    try:
                        rss_sum += psutil.Process(pid).memory_info().rss
                    except (psutil.NoSuchProcess, psutil.AccessDenied):
                        pass
                rss_bytes_peak_tick = max(rss_bytes_peak_tick, rss_sum)

                # avoid busy loop
                time.sleep(min(0.1, max(0.0, tick_end - time.monotonic())))

            # --- End-of-tick snapshots ---
            u1 = read_cpuacct_usage_percpu(cpuacct_path)
            ct1 = psutil.cpu_times(percpu=True)
            t1 = time.monotonic()
            dt = max(1e-6, t1 - t0)

            # Align vectors and compute per-CPU seconds from cpuacct (clamped non-negative)
            m = max(len(u0), len(u1))
            if len(u0) < m:
                u0 += [u0[-1] if u0 else 0] * (m - len(u0))
            if len(u1) < m:
                u1 += [u1[-1] if u1 else 0] * (m - len(u1))
            by_cpu_seconds_full = [max(0.0, (u1[i] - u0[i]) / 1e9) for i in range(m)]

            # Reduce to allowed CPU order
            by_cpu_seconds = [by_cpu_seconds_full[c] if c < len(by_cpu_seconds_full) else 0.0 for c in allowed_cpus]

            # Convert to percentages of one CPU per bucket (tree/cgroup)
            tree_percpu_pct = [(secs / dt) * 100.0 for secs in by_cpu_seconds]
            cpu_core_seconds_tick = sum(by_cpu_seconds)
            cpu_pct_sum = (cpu_core_seconds_tick / dt) * 100.0

            # System percpu % over the exact tick window using cpu_times deltas
            sys_percpu_all = _percpu_busy_pct_between(ct0, ct1)
            system_percpu_pct = [sys_percpu_all[c] if c < len(sys_percpu_all) else 0.0 for c in allowed_cpus]

            # New metric: system CPU efficiency (sum of system busy% over allowed CPUs)
            system_cpu_efficiency = round(sum(system_percpu_pct), 3)

            # Update summary stats
            samples += 1
            cpu_pct_sum_peak = max(cpu_pct_sum_peak, cpu_pct_sum)
            rss_peak = max(rss_peak, rss_bytes_peak_tick)
            n_procs_peak = max(n_procs_peak, n_procs_tick)
            cpu_core_seconds_acc += cpu_core_seconds_tick
            for i, secs in enumerate(by_cpu_seconds):
                cpu_core_seconds_by_cpu[i] += secs
                tree_percpu_pct_peak[i] = max(tree_percpu_pct_peak[i], tree_percpu_pct[i])
                system_percpu_pct_peak[i] = max(system_percpu_pct_peak[i], system_percpu_pct[i])

            # Emit record (NOTE: cpuacct_path and cpuset_path_used intentionally omitted)
            rec = {
                # PBS/job/user metadata
                "user_id": args.user_id,
                "job_id": args.job_id,
                "queue": args.queue,
                "job_name": args.job_name,
                "project": args.project,

                "t": time.time(),
                "allowed_cpus": allowed_cpus,
                "cpu_pct_sum": round(cpu_pct_sum, 3),
                "rss_bytes_sum": int(rss_bytes_peak_tick),
                "n_procs": n_procs_tick,
                "system_percpu_pct": [round(x, 1) for x in system_percpu_pct],
                "tree_percpu_pct": [round(x, 1) for x in tree_percpu_pct],
                "system_cpu_efficiency": system_cpu_efficiency,

                # booked resources per record
                "booked_walltime": booked_walltime,
                "booked_walltime_sec": booked_walltime_sec,
                "booked_mem": args.booked_mem,
                "booked_mem_bytes": booked_mem_bytes,
            }

            print(json.dumps(rec), file=f, flush=True)

    return 0

if __name__ == "__main__":
    raise SystemExit(main())
