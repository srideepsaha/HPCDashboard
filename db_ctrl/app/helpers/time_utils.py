from __future__ import annotations
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
import re

def to_epoch_seconds(val) -> Optional[float]:
    """
    Convert DB 't' values to epoch seconds (UTC).
    Accepts:
      - int/float seconds or milliseconds
      - Decimal seconds or milliseconds
      - datetime (naive→assume UTC; aware→respect tz)
      - digit-only strings of seconds or milliseconds (optional decimal)
      - ISO strings (with/without timezone, supports 'Z')
    """
    if val is None:
        return None

    if isinstance(val, datetime):
        dt = val
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.timestamp()

    if isinstance(val, (int, float, Decimal)):
        v = float(val)
        if not (v == v):  # NaN guard
            return None
        if v >= 1e12:
            v /= 1000.0
        return v if v > 0 else None

    if isinstance(val, str):
        s = val.strip()
        if not s:
            return None
        if re.fullmatch(r"\d+(\.\d+)?", s):
            try:
                f = float(s)
            except ValueError:
                return None
            if f >= 1e12:
                f /= 1000.0
            return f if f > 0 else None
        try:
            iso = s.replace("Z", "+00:00")
            dt = datetime.fromisoformat(iso)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.timestamp()
        except ValueError:
            return None

    return None

def to_iso8601(val) -> Optional[str]:
    """Return ISO8601 string with UTC default for naive timestamps."""
    if isinstance(val, datetime):
        dt = val if val.tzinfo else val.replace(tzinfo=timezone.utc)
        return dt.isoformat()
    return None
