from __future__ import annotations
from typing import Any, Dict, Optional
from fastapi import HTTPException, Request
import httpx
import os

ADMIN_USERS = ["ss5270"]    # for testing purpose only

class AuthCredentials:
    """
    Simple credentials wrapper compatible with FastAPI dependencies.
    Holds a single attribute `.decoded` containing verified claims.
    """
    def __init__(self, decoded: Dict[str, Any]):
        self.decoded = decoded


def identity(decoded: Dict[str, Any]) -> str:
    """Prefer 'username' claim; fall back to 'sub' or 'email'."""
    return (decoded.get("username")
            or decoded.get("sub")
            or decoded.get("email")
            or "").strip()


def _is_admin(decoded: Dict[str, Any]) -> bool:
    """
    Return True if user is an admin.
    Checks:
      - ingest_shared_secret synthesised creds with role=admin
      - public_metadata.is_admin == True
      - explicit allowlist
    """
    if decoded.get("auth") == "ingest_shared_secret" and decoded.get("role") == "admin":
        return True
    
    pm = decoded.get("public_metadata") or {}
    if pm.get("is_admin") is True:
        return True
    
    return identity(decoded) in ADMIN_USERS


def as_creds(
    username: str,
    is_admin: bool,
    auth_kind: str,
    extra: Optional[Dict[str, Any]] = None
) -> AuthCredentials:
    """
    Build credentials while preserving original claims (extra) and layering our fields.
    This ensures endpoints like /whoami can still read standard claims (e.g., 'sub').
    """
    decoded: Dict[str, Any] = {
        **(extra or {}),  # keep original token claims
        "username": username,
        "role": "admin" if is_admin else "user",
        "auth": auth_kind,
    }
    return AuthCredentials(decoded)



def fastapi_to_httpx_request(request: Request) -> httpx.Request:
    """Convert FastAPI's Request into an httpx.Request for Clerk's authenticate_request()."""
    httpx_req = httpx.Request(
        method=request.method,
        url=str(request.url),
        headers=dict(request.headers),
    )
    if request.cookies and "cookie" not in httpx_req.headers:
        cookie_header = "; ".join(f"{k}={v}" for k, v in request.cookies.items())
        if cookie_header:
            httpx_req.headers["cookie"] = cookie_header
    return httpx_req


def get_clerk_secret_key() -> str:
    """Fetch CLERK_SECRET_KEY from env; raise 500 if missing."""
    key = os.getenv("CLERK_SECRET_KEY", "").strip()
    if not key:
        raise HTTPException(status_code=500, detail="Server misconfigured: CLERK_SECRET_KEY is not set")
    return key


def reason_text(state) -> str:
    """Convert Clerk's TokenVerificationErrorReason (enum) to a JSON-serializable string."""
    reason = getattr(state, "reason", None)
    if hasattr(reason, "value"):
        return reason.value
    if hasattr(reason, "name"):
        return reason.name
    return str(reason or "Unauthorized")
