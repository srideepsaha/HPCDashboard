from __future__ import annotations
from typing import Any, Dict, List
from fastapi import HTTPException
from app.security.auth_utils import identity, _is_admin

def add_user_scope(conds: List[str], params: List[Any], decoded: Dict[str, Any]) -> None:
    """Apply row-level access control based on JWT (user sees only their rows unless admin)."""
    if not _is_admin(decoded):
        user_id = identity(decoded)
        if not user_id:
            raise HTTPException(403, "Missing username in token")
        conds.append("user_id = %s")
        params.append(user_id)


def enforce_user_upload_scope(rows: List[Dict], decoded: Dict[str, Any]) -> None:
    """Non-admin users may only ingest records that belong to their own user_id."""
    if _is_admin(decoded):
        return  # admins can ingest anything

    user = identity(decoded)
    if not user:
        raise HTTPException(403, "Missing username in token")

    unauthorised: List[dict] = []

    for idx, r in enumerate(rows):
        jid = r.get("job_id")
        row_user = (r.get("user_id") or "").strip()

        if row_user != user:
            unauthorised.append(
                {
                    "index": idx,
                    "job_id": jid,
                    "row_user_id": row_user,
                    "logged_in_user_id": user,
                }
            )

    if unauthorised:
        raise HTTPException(
            status_code=403,
            detail={
                "error": "Non-admin users may only ingest their own job records.",
                "violations": unauthorised,
            },
        )