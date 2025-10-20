from typing import Optional

def cpu_efficiency(cpu_seconds: Optional[int], n_cpus: Optional[int], wall_used: Optional[int]) -> Optional[float]:
    if not cpu_seconds or not n_cpus or not wall_used or n_cpus <= 0 or wall_used <= 0:
        return None
    return cpu_seconds / (n_cpus * wall_used)

def mem_efficiency(peak_bytes: Optional[int], req_bytes: Optional[int]) -> Optional[float]:
    if not peak_bytes or not req_bytes or req_bytes <= 0:
        return None
    return peak_bytes / req_bytes

def walltime_efficiency(used: Optional[int], req: Optional[int]) -> Optional[float]:
    if not used or not req or req <= 0:
        return None
    return used / req
