#!/usr/bin/env python3
"""
CPUACCT-ONLY per-CPU logger for PBS/NCI Gadi (hardened cpuset detection)

- Uses cgroup v1 **cpuacct.usage_percpu** deltas → exact per-CPU on-CPU time.
- Derives **allowed_cpus** from /proc/self/cpuset -> cpuset.cpus (most reliable),
  then falls back to /proc/self/status (Cpus_allowed_list), then sched_getaffinity.
- Emits JSONL records compatible with your prior logger + a summary JSON.
- Adds a guardrail: warns in-record if cpu_pct_sum exceeds 100 * len(allowed_cpus).

Run (example):
  python3 cpuacct_percpu_logger.py \
    --tree-pid $$ \
    --interval 0.5 \
    --outfile psutil_${PBS_JOBID}.log \
    --summary psutil_${PBS_JOBID}.summary.json
"""

import argparse
import atexit
import json
import os
import signal
import time
from typing import List, Optional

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


# ------------------------------ cgroup cpuacct -------------------------------

def _cpuacct_mount_candidates():
    return (
        "/sys/fs/cgroup/cpuacct",
        "/sys/fs/cgroup/cpu,cpuacct",
        "/sys/fs/cgroup/cpuacct,cpu",
    )


def find_cpuacct_cgroup_for_self() -> str:
    """Return absolute path to the cpuacct cgroup for this process, or raise."""
    # Prefer mapping via /proc/self/cgroup
    try:
        with open("/proc/self/cgroup") as f:
            lines = f.read().splitlines()
    except FileNotFoundError:
        lines = []

    for line in lines:
        # format: 2:cpu,cpuacct:/path
        parts = line.strip().split(":", 2)
        if len(parts) == 3 and 'cpuacct' in parts[1]:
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

def parse_cpuset_list(s: str) -> List[int]:
    # e.g. "0-3,8,10-11"
    out: List[int] = []
    if not s:
        return out
    for part in s.split(','):
        if '-' in part:
            a, b = part.split('-', 1)
            out.extend(range(int(a), int(b) + 1))
        else:
            out.append(int(part))
    return sorted(set(out))


def allowed_cpus_via_proc_cpuset() -> Optional[List[int]]:
    """Best-effort: map /proc/self/cpuset to /sys/fs/cgroup/cpuset/<path>/cpuset.cpus."""
    try:
        with open("/proc/self/cpuset") as fh:
            rel = fh.read().strip()  # e.g. "/pbspro/jobs/12345" or "/"
        if not rel or rel == "/":
            return None
        cpuset_file = os.path.join("/sys/fs/cgroup/cpuset", rel.lstrip("/"), "cpuset.cpus")
        with open(cpuset_file) as fh:
            return parse_cpuset_list(fh.read().strip())
    except (FileNotFoundError, PermissionError):
        return None


def allowed_cpus_via_proc_status() -> Optional[List[int]]:
    try:
        with open("/proc/self/status") as fh:
            for line in fh:
                if line.startswith("Cpus_allowed_list:"):
                    return parse_cpuset_list(line.split(":", 1)[1].strip())
    except FileNotFoundError:
        pass
    return None


def get_allowed_cpus(cpuacct_path: str) -> List[int]:
    # Priority: /proc/self/cpuset -> /proc/self/status -> sched_getaffinity
    cpus = allowed_cpus_via_proc_cpuset()
    if cpus:
        return cpus
    cpus = allowed_cpus_via_proc_status()
    if cpus:
        return cpus
    try:
        return sorted(os.sched_getaffinity(0))  # type: ignore[arg-type]
    except Exception:
        n = psutil.cpu_count(logical=True) or 1
        return list(range(n))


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

    args = ap.parse_args()

    # Discover cpuacct cgroup (hard fail if missing)
    cpuacct_path = find_cpuacct_cgroup_for_self()

    # Allowed CPUs for display + ordering
    allowed_cpus = get_allowed_cpus(cpuacct_path)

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
            "user_id": args.user_id,
            "job_id": args.job_id,
            "t_start": now_iso(t_start_wall),
            "t_end": now_iso(),
            "duration_sec": dur,
            "samples": samples,
            "interval_sec": args.interval,
            "tree_pid": args.tree_pid,
            "allowed_cpus": allowed_cpus,
            "mode": "cpuacct",
            "cpu_pct_sum_peak": cpu_pct_sum_peak,
            "rss_bytes_peak": rss_peak,
            "rss_gb_peak": rss_peak / (1024 ** 3),
            "n_procs_peak": n_procs_peak,
            "cpu_core_seconds": cpu_core_seconds_acc,
            "avg_cpu_percent_over_run": ((cpu_core_seconds_acc / dur) * 100.0) if dur > 0 else 0.0,
            "cpu_core_seconds_by_cpu": cpu_core_seconds_by_cpu,
            "tree_avg_cpu_percent_by_cpu": tree_avg_pct_by_cpu,
            "tree_percpu_pct_peak": tree_percpu_pct_peak,
            "system_percpu_pct_peak": system_percpu_pct_peak,
            "notes": {
                "method": "cgroup v1 cpuacct.usage_percpu deltas (ns) → per-CPU seconds → %",
                "cpu_pct_sum": "Sum over job cgroup; 400% ~ 4 full CPUs on this node.",
                "system_percpu_pct": "From psutil.cpu_times(percpu=True) deltas over the tick window.",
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

            # Align vectors and compute per-CPU seconds from cpuacct
            m = max(len(u0), len(u1))
            if len(u0) < m:
                u0 += [0] * (m - len(u0))
            if len(u1) < m:
                u1 += [0] * (m - len(u1))
            by_cpu_seconds_full = [(u1[i] - u0[i]) / 1e9 for i in range(m)]
            # Reduce to allowed CPU order
            by_cpu_seconds = [by_cpu_seconds_full[c] if c < len(by_cpu_seconds_full) else 0.0 for c in allowed_cpus]

            # Convert to percentages of one CPU per bucket (tree/cgroup)
            tree_percpu_pct = [(secs / dt) * 100.0 for secs in by_cpu_seconds]
            cpu_core_seconds_tick = sum(by_cpu_seconds)
            cpu_pct_sum = (cpu_core_seconds_tick / dt) * 100.0

            # System percpu % over the exact tick window using cpu_times deltas
            sys_percpu_all = _percpu_busy_pct_between(ct0, ct1)
            system_percpu_pct = [sys_percpu_all[c] if c < len(sys_percpu_all) else 0.0 for c in allowed_cpus]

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

            # Emit record (+ guardrail diag)
            rec = {
                "user_id": args.user_id,
                "job_id": args.job_id,
                "t": time.time(),
                "allowed_cpus": allowed_cpus,
                "cpu_pct_sum": round(cpu_pct_sum, 3),
                "rss_bytes_sum": int(rss_bytes_peak_tick),
                "n_procs": n_procs_tick,
                "system_percpu_pct": [round(x, 1) for x in system_percpu_pct],
                "tree_percpu_pct": [round(x, 1) for x in tree_percpu_pct],
            }
            ceiling = 100.0 * len(allowed_cpus)
            if cpu_pct_sum > ceiling + 1.0:  # small epsilon
                rec["diag"] = {
                    "warn": "cpu_pct_sum exceeds 100% * len(allowed_cpus)",
                    "cpuacct_path": cpuacct_path,
                    "dt": round(dt, 6),
                    "hardware_ceiling": ceiling,
                    "sum_tree_percpu": round(sum(tree_percpu_pct), 3),
                }
            print(json.dumps(rec), file=f, flush=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
