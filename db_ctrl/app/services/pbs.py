from __future__ import annotations
from typing import List, Dict, Optional, Tuple
import re

from .metrics import cpu_efficiency, mem_efficiency, walltime_efficiency

def _strip_quotes(v: Optional[str]) -> Optional[str]:
    # Remove a single pair of surrounding quotes if present.
    if v is None:
        return None
    v = v.strip()
    if (len(v) >= 2) and ((v[0] == v[-1]) and v[0] in ("'", '"')):
        return v[1:-1]
    return v

def _to_int(s: Optional[str]) -> Optional[int]:
    if s is None:
        return None
    try:
        return int(str(s).strip())
    except Exception:
        return None

def _hms_to_seconds(hms: Optional[str]) -> Optional[int]:
    if not hms or not isinstance(hms, str):
        return None
    try:
        parts = [int(p) for p in hms.split(":")]
        if len(parts) == 3:  # HH:MM:SS
            return parts[0]*3600 + parts[1]*60 + parts[2]
        if len(parts) == 2:  # MM:SS
            return parts[0]*60 + parts[1]
    except Exception:
        return None
    return None

def _mem_to_bytes(val: Optional[str]) -> Optional[int]:
    if not val or not isinstance(val, str):
        return None
    s = val.strip().lower().replace("ib","b")
    m = re.match(r"^(\d+(?:\.\d+)?)([kmgtt]?b)?$", s)
    if not m:
        return None
    num = float(m.group(1))
    unit = (m.group(2) or "b")
    mult = {"b":1, "kb":1024, "mb":1024**2, "gb":1024**3, "tb":1024**4}.get(unit, 1)
    return int(num * mult)

def parse_pbs_end_records(text: str) -> Tuple[List[dict], List[dict]]:
    # Based on the sample log files from https://github.com/NCAR/pbsparse/blob/main/src/test/records
    final_rows: List[dict] = []
    metric_rows: List[dict] = []

    for raw in text.splitlines():
        # Only accept lines containing ';E;' (end records)
        if ";E;" not in raw:
            continue

        parts = raw.split(";")
        if len(parts) < 4:
            continue

        # Example prefix: "06/09/2025 19:35:46;E;5300605.casper-pbs;..."
        job_id = parts[2].split(".")[0].strip()

        # The remaining segment is k=v tokens separated by spaces
        kv_str = ";".join(parts[3:])
        tokens = re.split(r"\s+", kv_str.strip())

        data: Dict[str, str] = {}
        for tok in tokens:
            if "=" in tok:
                k, v = tok.split("=", 1)
                data[k.strip()] = _strip_quotes(v.strip())

        # Requested resources
        ncpus = _to_int(data.get("Resource_List.ncpus"))
        if ncpus is None:
            ncpus = _to_int(data.get("resources_used.ncpus"))

        req_mem_bytes  = _mem_to_bytes(data.get("Resource_List.mem"))
        req_wall_secs  = _hms_to_seconds(data.get("Resource_List.walltime"))

        # Used resources
        used_cpu_secs  = _hms_to_seconds(data.get("resources_used.cput"))
        used_mem_bytes = _mem_to_bytes(data.get("resources_used.mem"))
        used_wall_secs = _hms_to_seconds(data.get("resources_used.walltime"))

        exit_code = _to_int(data.get("Exit_status"))

        # Prefer 'project', then 'account', then 'group' for project attribution
        proj = data.get("project") or data.get("account") or data.get("group")

        # Build the final snapshot
        final_doc = {
            "scheduler": "pbs",
            "job_id": job_id,
            "name": data.get("jobname"),
            "user": data.get("user"),
            "project": proj,
            "queue": data.get("queue"),
            "state": "COMPLETED" if (exit_code == 0) else "FAILED" if exit_code is not None else None,
            "start": _to_int(data.get("start")),
            "end": _to_int(data.get("end")),
            "exit_code": exit_code,
            "resources": {
                "used": {
                    "cput_seconds": used_cpu_secs,
                    "mem_bytes": used_mem_bytes,
                    "wall_seconds": used_wall_secs
                },
                "requested": {
                    "ncpus": ncpus,
                    "mem_bytes": req_mem_bytes,
                    "wall_seconds": req_wall_secs
                }
            }
        }
        final_rows.append(final_doc)

        metrics_doc = {
            "job_id": job_id,
            "cpu_efficiency": cpu_efficiency(used_cpu_secs, ncpus, used_wall_secs),
            "mem_efficiency": mem_efficiency(used_mem_bytes, req_mem_bytes),
            "walltime_efficiency": walltime_efficiency(used_wall_secs, req_wall_secs),
        }
        metric_rows.append(metrics_doc)

    return final_rows, metric_rows
