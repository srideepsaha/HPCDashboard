from typing import Tuple

def paginate(page: int, page_size: int) -> Tuple[int, int]:
    """Return (offset, limit) with server-side min/max guards."""
    p = 1 if page < 1 else page
    s = 1 if page_size < 1 else min(page_size, 200)
    return (p - 1) * s, s
