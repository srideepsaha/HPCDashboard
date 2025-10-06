from __future__ import annotations
from typing import List, Tuple, Any, Dict

USE_FAKE_DB = True

# ---- Memory backend ----
_MEMSEQ = {"test": 1, "psutil_usage": 1, "time_report": 1, "pbs_final_snapshot": 1, "job_resource": 1}
_MEMDB: Dict[str, List[dict]] = {k: [] for k in _MEMSEQ.keys()}

def _mem_count_rows(table: str) -> int:
    return len(_MEMDB[table])

# ---- Public API ----
def count_rows(table: str) -> int:
    if USE_FAKE_DB:
        return _mem_count_rows(table)
