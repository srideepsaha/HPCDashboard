#!/usr/bin/env python3
import argparse, time, json, os, signal, atexit
import psutil

def snapshot_tree_pids(root_pid: int):
    try:
        root = psutil.Process(root_pid)
    except psutil.NoSuchProcess:
        return set()
    procs = {root}
    procs.update(root.children(recursive=True))
    return {p.pid for p in procs if p.is_running()}

def now_iso(ts=None):
    return time.strftime("%Y-%m-%dT%H:%M:%S%z", time.localtime(ts or time.time()))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tree-pid", type=int, required=True)
    ap.add_argument("--interval", type=float, default=0.5)
    ap.add_argument("--subsamples", type=int, default=1, help="subsamples per interval for better per-CPU attribution")
    ap.add_argument("--outfile", required=True)
    ap.add_argument("--summary", required=True)
    args = ap.parse_args()
    subs = max(1, int(args.subsamples))
    sub_dt = args.interval / subs

    # Restrict to the CPUs your job is allowed to run on (PBS cpuset / cgroups)
    try:
        affinity = sorted(os.sched_getaffinity(0))
    except AttributeError:
        affinity = list(range(psutil.cpu_count(logical=True) or 1))
    n_cpus = len(affinity)
    aff_index = {cpu: i for i, cpu in enumerate(affinity)}

    # Cache: pid -> (Process, last_cpu_times, last_ts)
    cache = {}

    stats = {
        "cpu_pct_sum_peak": 0.0,
        "rss_peak": 0,
        "n_procs_peak": 0,
        "samples": 0,
        "t_start": time.time(),
        "t_end": None,
        "interval": args.interval,
        "tree_pid": args.tree_pid,
        "summary_written": False,
        "cpu_core_seconds_acc": 0.0,
        "cpu_core_seconds_by_cpu": [0.0] * n_cpus,
        "tree_percpu_pct_peak": [0.0] * n_cpus,
        "system_percpu_pct_peak": [0.0] * n_cpus,
        "allowed_cpus": affinity,
    }

    def write_summary():
        if stats["summary_written"]:
            return
        stats["t_end"] = time.time()
        dur = max(0.0, stats["t_end"] - stats["t_start"])
        tree_avg_pct_by_cpu = [(secs / dur) * 100.0 if dur > 0 else 0.0
                               for secs in stats["cpu_core_seconds_by_cpu"]]
        summary = {
            "t_start": now_iso(stats["t_start"]),
            "t_end": now_iso(stats["t_end"]),
            "duration_sec": dur,
            "samples": stats["samples"],
            "interval_sec": stats["interval"],
            "tree_pid": stats["tree_pid"],
            "allowed_cpus": stats["allowed_cpus"],
            "cpu_pct_sum_peak": stats["cpu_pct_sum_peak"],
            "rss_bytes_peak": stats["rss_peak"],
            "rss_gb_peak": stats["rss_peak"] / (1024**3),
            "n_procs_peak": stats["n_procs_peak"],
            "cpu_core_seconds": stats["cpu_core_seconds_acc"],
            "avg_cpu_percent_over_run": ((stats["cpu_core_seconds_acc"] / dur) * 100.0) if dur > 0 else 0.0,
            "cpu_core_seconds_by_cpu": stats["cpu_core_seconds_by_cpu"],
            "tree_avg_cpu_percent_by_cpu": tree_avg_pct_by_cpu,
            "tree_percpu_pct_peak": stats["tree_percpu_pct_peak"],
            "system_percpu_pct_peak": stats["system_percpu_pct_peak"],
            "notes": {
                "cpu_pct_sum": "Sum over processes in the job tree; 400% ~ 4 full CPUs.",
                "method": "Per-process cpu_times() deltas; per-CPU attribution via frequent cpu_num() subsamples.",
                "system_percpu_pct": "Averaged psutil.cpu_percent(percpu=True) over subsamples, filtered to allowed_cpus.",
            },
        }
        tmp = args.summary + ".tmp"
        with open(tmp, "w") as s:
            json.dump(summary, s, indent=2)
        os.replace(tmp, args.summary)
        stats["summary_written"] = True

    atexit.register(write_summary)

    stop = {"flag": False}
    def _sig_handler(signum, frame):
        stop["flag"] = True
    for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP, signal.SIGQUIT):
        signal.signal(sig, _sig_handler)

    # Prime per-process baselines
    t0 = time.time()
    for pid in snapshot_tree_pids(args.tree_pid):
        try:
            p = psutil.Process(pid)
            _ = p.cpu_times()
            cache[pid] = (p, p.cpu_times(), t0)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass

    # Prime system per-CPU baseline
    _ = psutil.cpu_percent(interval=None, percpu=True)

    with open(args.outfile, "a", buffering=1) as f:
        while not stop["flag"]:
            tick_end = time.time() + args.interval

            # Per-tick accumulators
            cpu_core_seconds_tick = 0.0
            tree_core_seconds_by_cpu_tick = [0.0] * n_cpus
            system_bins_sum = [0.0] * n_cpus
            rss_sum_tick = 0
            n_procs_tick = 0

            for _ in range(subs):
                sleep_left = tick_end - time.time()
                if sleep_left > 0:
                    time.sleep(min(sub_dt, sleep_left))

                # System per-CPU for this sub-interval
                try:
                    sys_all = psutil.cpu_percent(interval=None, percpu=True)
                    sys_subset = [sys_all[c] if c < len(sys_all) else 0.0 for c in affinity]
                except Exception:
                    sys_subset = [0.0] * n_cpus
                for i, v in enumerate(sys_subset):
                    system_bins_sum[i] += v

                # Tree sampling for this sub-interval
                pids = snapshot_tree_pids(args.tree_pid)
                n_procs_tick = max(n_procs_tick, len(pids))
                rss_this_sub = 0

                # Drop vanished from cache
                for pid in list(cache.keys()):
                    if pid not in pids:
                        cache.pop(pid, None)

                now = time.time()
                for pid in pids:
                    try:
                        if pid not in cache:
                            p = psutil.Process(pid)
                            _ = p.cpu_times()
                            cache[pid] = (p, p.cpu_times(), now)
                            continue
                        p, last_ct, last_ts = cache[pid]
                        ct = p.cpu_times()
                        dt = max(1e-6, now - last_ts)
                        dcpu_sec = (ct.user - last_ct.user) + (ct.system - last_ct.system)
                        cpu_core_seconds_tick += dcpu_sec
                        # attribute dcpu_sec to current CPU (at this sub-sample)
                        try:
                            cnum = p.cpu_num()
                            idx = aff_index.get(cnum, None)
                            if idx is not None:
                                tree_core_seconds_by_cpu_tick[idx] += dcpu_sec
                        except (psutil.NoSuchProcess, psutil.AccessDenied):
                            pass
                        rss_this_sub += p.memory_info().rss
                        cache[pid] = (p, ct, now)
                    except (psutil.NoSuchProcess, psutil.AccessDenied):
                        cache.pop(pid, None)

                rss_sum_tick = max(rss_sum_tick, rss_this_sub)

            # Average system percpu across subsamples; convert job tree per-CPU seconds to %
            system_percpu_pct = [x / subs for x in system_bins_sum]
            tree_percpu_pct = [(secs / args.interval) * 100.0 for secs in tree_core_seconds_by_cpu_tick]
            cpu_pct_sum = (cpu_core_seconds_tick / args.interval) * 100.0

            # Update peaks & integrals
            stats["samples"] += 1
            stats["cpu_pct_sum_peak"] = max(stats["cpu_pct_sum_peak"], cpu_pct_sum)
            stats["rss_peak"] = max(stats["rss_peak"], rss_sum_tick)
            stats["n_procs_peak"] = max(stats["n_procs_peak"], n_procs_tick)
            stats["cpu_core_seconds_acc"] += cpu_core_seconds_tick
            for i, secs in enumerate(tree_core_seconds_by_cpu_tick):
                stats["cpu_core_seconds_by_cpu"][i] += secs
                stats["tree_percpu_pct_peak"][i] = max(stats["tree_percpu_pct_peak"][i], tree_percpu_pct[i])
                stats["system_percpu_pct_peak"][i] = max(stats["system_percpu_pct_peak"][i], system_percpu_pct[i])

            rec = {
                "t": time.time(),
                "allowed_cpus": affinity,
                "cpu_pct_sum": round(cpu_pct_sum, 3),
                "rss_bytes_sum": int(rss_sum_tick),
                "n_procs": n_procs_tick,
                "system_percpu_pct": [round(x, 1) for x in system_percpu_pct],
                "tree_percpu_pct": [round(x, 1) for x in tree_percpu_pct],
            }
            print(json.dumps(rec), file=f, flush=True)

    write_summary()
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
