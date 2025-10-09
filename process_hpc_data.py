"""
process_hpc_data.py
-------------------
Parses PBS job logs, /usr/bin/time reports, and psutil live logs
into one clean Pandas DataFrame for the HPC Resource Dashboard.

Author: Aditt Vaidya
"""

import pandas as pd
import json
import re
import glob
from datetime import timedelta

# ------------------------------------------------------------
# 1 - Parse PBS final snapshot (pbs_final_snapshot.txt)
# ------------------------------------------------------------
def parse_pbs_snapshot(path: str) -> pd.DataFrame:
    """Reads a PBS snapshot text file and extracts key-value pairs."""
    data = {}
    with open(path) as f:
        for line in f:
            if "=" in line:
                key, val = line.split("=", 1)
                data[key.strip()] = val.strip()
    # Flatten useful fields
    df = pd.DataFrame([data])
    df = df.rename(columns={
        "Job Id": "job_id",
        "Job_Name": "job_name",
        "Job_Owner": "user",
        "queue": "queue",
        "resources_used.cput": "cpu_time",
        "resources_used.mem": "mem_used",
        "resources_used.walltime": "walltime_used",
        "job_state": "state",
        "Resource_List.mem": "mem_requested",
        "Resource_List.ncpus": "ncpus_requested",
        "project": "project",
    })
    return df


# ------------------------------------------------------------
# 2 - Parse /usr/bin/time -v report (time_report.txt)
# ------------------------------------------------------------
def parse_time_report(path: str) -> pd.DataFrame:
    """Parses the verbose time report into key-value pairs."""
    data = {}
    with open(path) as f:
        for line in f:
            if ":" in line:
                key, val = line.split(":", 1)
                data[key.strip()] = val.strip()
    # Select common metrics
    keep = [
        "Command being timed",
        "User time (seconds)",
        "System time (seconds)",
        "Percent of CPU this job got",
        "Elapsed (wall clock) time (h:mm:ss or m:ss)",
        "Maximum resident set size (kbytes)",
        "Major (requiring I/O) page faults",
        "Minor (reclaiming a frame) page faults",
        "File system inputs",
        "File system outputs",
        "Exit status"
    ]
    df = pd.DataFrame([{k: data.get(k, None) for k in keep}])
    return df


# ------------------------------------------------------------
# 3 - Parse psutil live log (psutil_usage.log)
# ------------------------------------------------------------
def parse_psutil_log(path: str) -> pd.DataFrame:
    """Parses JSON lines from psutil_usage.log into a DataFrame."""
    rows = []
    with open(path) as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    df = pd.DataFrame(rows)
    df['timestamp'] = pd.to_datetime(df['t'], unit='s')
    return df


# ------------------------------------------------------------
# 4 -  Summarize psutil data
# ------------------------------------------------------------
def summarize_psutil(df: pd.DataFrame) -> pd.DataFrame:
    """Returns one-row summary from psutil data."""
    if df.empty:
        return pd.DataFrame([{
            "avg_cpu_pct": None,
            "max_mem_bytes": None,
            "duration_s": None
        }])
    duration = (df['timestamp'].iloc[-1] - df['timestamp'].iloc[0]).total_seconds()
    return pd.DataFrame([{
        "avg_cpu_pct": df['cpu_pct_sum'].mean(),
        "max_mem_bytes": df['rss_bytes_sum'].max(),
        "duration_s": duration
    }])


# ------------------------------------------------------------
# 5 - Combine all pieces into one job summary
# ------------------------------------------------------------
def process_job_folder(folder: str) -> pd.DataFrame:
    """Processes one job folder containing all three files."""
    pbs_df = parse_pbs_snapshot(f"{folder}/pbs_final_snapshot.txt")
    time_df = parse_time_report(f"{folder}/time_report.txt")
    psutil_df = parse_psutil_log(f"{folder}/psutil_usage.log")
    live_summary = summarize_psutil(psutil_df)

    combined = pd.concat([pbs_df, time_df, live_summary], axis=1)
    combined["source_folder"] = folder
    return combined


# ------------------------------------------------------------
# 6 - Main runner: loop through folders or single files
# ------------------------------------------------------------
def main():
    folder = "."  # current directory
    try:
        job = process_job_folder(folder)
        job.to_csv("all_jobs_summary.csv", index=False)
        print("Processed single job in current folder")
        print("Saved clean summary to all_jobs_summary.csv")
    except Exception as e:
        print(f"Failed to process current folder: {e}")



if __name__ == "__main__":
    main()
