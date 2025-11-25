from __future__ import annotations
from typing import List, Optional
import json

def to_bytes(mem_val) -> Optional[int]:
    """
    Convert memory strings like '4294967296b', '4096mb', '4gb' into bytes.
    Numbers are returned as-is. Returns None on invalid input.
    """
    if isinstance(mem_val, (int, float)):
        return int(mem_val)
    if isinstance(mem_val, str):
        s = mem_val.strip().lower()
        # Pull out the numeric part (supports decimals)
        try:
            num = float("".join(ch for ch in s if (ch.isdigit() or ch == ".")))
        except Exception:
            return None
        if s.endswith("gb"):
            return int(num * 1024**3)
        if s.endswith("mb"):
            return int(num * 1024**2)
        if s.endswith("kb"):
            return int(num * 1024)
        return int(num)
    return None


def normalize_allowed(val) -> List[int]:
    """Ensure allowed_cpus is returned as a list[int]."""
    if isinstance(val, list):
        return [int(v) for v in val if v is not None]
    if isinstance(val, str):
        s = val.strip()
        # try JSON list
        try:
            arr = json.loads(s)
            if isinstance(arr, list):
                return [int(v) for v in arr if v is not None]
        except Exception:
            pass
        # try comma-separated
        if "," in s:
            out = []
            for p in [p.strip() for p in s.split(",")]:
                try:
                    out.append(int(float(p)))
                except Exception:
                    pass
            return out
    return []


def efficiency_sum(row) -> Optional[float]:
    """
    Return the SUM of per-CPU percentages (0..100*ncpus).
    - If system_percpu_pct exists, sum it.
    - Else, if row provides a ratio (0..1) via system_cpu_efficiency_display exposed
      as 'system_cpu_efficiency' in the view, convert back to sum = ratio * ncpus * 100.
    - Else return None.
    """
    spp = row.get("system_percpu_pct")
    if isinstance(spp, list) and spp:
        try:
            vals = [float(x) for x in spp if x is not None]
            return sum(vals) if vals else None
        except Exception:
            pass

    eff = row.get("system_cpu_efficiency")
    if eff is not None:
        try:
            eff = float(eff)
        except (TypeError, ValueError):
            eff = None

        if eff is not None:
            ncpus = len(normalize_allowed(row.get("allowed_cpus")))
            # Heuristic: view gives 0..1 display ratio; real sum can exceed 100 if ncpus>1
            if ncpus > 0 and eff <= 1.5:
                return eff * ncpus * 100.0
            # If it's already a large number, assume caller sent the sum already
            return eff

    return None


def per_sample_cpu_pct(row) -> Optional[float]:
    """
    Percentage per sample:
      - If 'system_percpu_pct' present: average of that array
      - Else: efficiency_sum / ncpus
    """
    spp = row.get("system_percpu_pct")
    if isinstance(spp, list) and len(spp) > 0:
        try:
            vals = [float(x) for x in spp if x is not None]
            if not vals:
                return None
            return (sum(vals) / len(vals))
        except Exception:
            pass

    eff_sum = efficiency_sum(row)
    if eff_sum is not None:
        try:
            ncpus = len(normalize_allowed(row.get("allowed_cpus")))
            if ncpus > 0:
                return eff_sum / ncpus
        except Exception:
            return None
    return None
