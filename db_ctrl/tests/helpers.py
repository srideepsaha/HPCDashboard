# db_ctrl/tests/factories.py
from __future__ import annotations

import json
from typing import Any, Dict, List, Optional

async def post_bulk_text(
    client,
    payload: str | Dict[str, Any] | List[Dict[str, Any]],
    *,
    headers: Optional[Dict[str, str]] = None,
):
    """
    Send to /ingest/buffer/bulk with Content-Type: text/plain

    payload:
      - str: sent as-is (e.g., NDJSON string)
      - dict: serialised as one-line JSON (valid as NDJSON)
      - list[dict]: serialised as JSON array (backend also accepts this)
    """
    if isinstance(payload, str):
        raw = payload
    else:
        raw = json.dumps(payload)

    base = {"Content-Type": "text/plain"}
    if headers:
        base.update(headers)

    return await client.post("/ingest/buffer/bulk", content=raw, headers=base)