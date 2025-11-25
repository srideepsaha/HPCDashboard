import os
from typing import Any, Dict, Optional

from fastapi import HTTPException, Request

import httpx
from clerk_backend_api import Clerk
from clerk_backend_api.security.types import AuthenticateRequestOptions

# ===========================
# DEV ONLY (move to env in real deploys)
# ===========================
INGEST_SHARED_SECRET = os.getenv("INGEST_SHARED_SECRET", "super-long-random-string").strip()
INGEST_AS_USER = os.getenv("INGEST_AS_USER", "collector").strip()
INGEST_IS_ADMIN = os.getenv("INGEST_IS_ADMIN", "true").strip().lower() in ("1", "true", "yes")

ADMIN_USERS = ["ss5270"]

# Optional: lock down the authorized party (your frontend origin)
# e.g. http://localhost:8080 in dev, https://your-frontend.app in prod
CLERK_AUTHORIZED_PARTY = os.getenv("CLERK_AUTHORIZED_PARTY", "").strip() or None


# --------------------------
# Helpers
# --------------------------
class AuthCredentials:
    """Credentials-like wrapper to be compatible with your existing code (has .decoded)."""
    def __init__(self, decoded: Dict[str, Any]):
        self.decoded = decoded


def _identity(decoded: Dict[str, Any]) -> str:
    # Prefer your custom "username" claim; fall back to standard ones.
    return (decoded.get("username")
            or decoded.get("sub")
            or decoded.get("email")
            or "").strip()


def _is_admin(decoded: Dict[str, Any]) -> bool:
    # Determine admin from ingest-shared-secret override or ADMIN_USERS list.
    if decoded.get("auth") == "ingest_shared_secret" and decoded.get("role") == "admin":
        return True
    
    pm = decoded.get("public_metadata") or {}
    if pm.get("is_admin") is True:
        return True
    
    return _identity(decoded) in ADMIN_USERS


def _as_creds(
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


def _fastapi_to_httpx_request(request: Request) -> httpx.Request:
    """Convert FastAPI's Request into an httpx.Request for Clerk's authenticate_request()."""
    httpx_req = httpx.Request(
        method=request.method,
        url=str(request.url),
        headers=dict(request.headers),
    )
    # If you rely on cookies (__session), forward them as a Cookie header.
    if request.cookies and "cookie" not in httpx_req.headers:
        cookie_header = "; ".join(f"{k}={v}" for k, v in request.cookies.items())
        if cookie_header:
            httpx_req.headers["cookie"] = cookie_header
    return httpx_req


def _get_clerk_secret_key() -> str:
    """
    Backend must use the *server secret key* (sk_...), not the publishable key.
    We throw an HTTP 500 at request time instead of crashing at import time.
    """
    key = os.getenv("CLERK_SECRET_KEY", "").strip()
    if not key:
        raise HTTPException(status_code=500, detail="Server misconfigured: CLERK_SECRET_KEY is not set")
    return key


def _reason_text(state) -> str:
    """
    Convert Clerk's TokenVerificationErrorReason (enum) to a JSON-serializable string.
    """
    reason = getattr(state, "reason", None)
    if hasattr(reason, "value"):
        return reason.value
    if hasattr(reason, "name"):
        return reason.name
    return str(reason or "Unauthorized")


async def _verify_with_clerk(request: Request) -> Dict[str, Any]:
    """Verify the incoming request with Clerk's official Python SDK and return token payload."""
    httpx_req = _fastapi_to_httpx_request(request)

    opts = AuthenticateRequestOptions(
        authorized_parties=[CLERK_AUTHORIZED_PARTY] if CLERK_AUTHORIZED_PARTY else None,
        # If you also accept OAuth/machine tokens, uncomment:
        # accepts_token=['oauth_token'],
        # If you want to *only* accept session tokens while debugging, you could use:
        # accepts_token=['session_token'],
    )

    # Use context manager to manage the SDK client's resources.
    with Clerk(bearer_auth=_get_clerk_secret_key()) as clerk:
        state = clerk.authenticate_request(httpx_req, opts)

    if not state.is_signed_in:
        # Propagate a JSON-safe reason string
        raise HTTPException(status_code=401, detail=_reason_text(state))

    # state.payload is the verified claims dict.
    if not state.payload:
        raise HTTPException(status_code=401, detail="Missing token payload")
    return state.payload


# --------------------------
# Public dependencies
# --------------------------
async def clerk_auth_guard(request: Request) -> AuthCredentials:
    """
    General guard: verify via Clerk SDK and return a credentials-like object with .decoded.
    """
    payload = await _verify_with_clerk(request)
    ident = _identity(payload)
    return _as_creds(
        username=ident,
        is_admin=ident in ADMIN_USERS,
        auth_kind="clerk_sdk",
        extra=payload,  # preserve all original claims
    )


async def ingest_or_clerk_guard(request: Request) -> AuthCredentials:
    """
    For ingest endpoints only:
      - If X-Ingest-Token is present, validate against INGEST_SHARED_SECRET and synthesize creds.
      - Otherwise, verify with Clerk via the official Backend SDK.
    """
    x_ingest = (request.headers.get("X-Ingest-Token") or "").strip()

    # Prefer explicit X-Ingest-Token for shared-secret mode
    if x_ingest:
        if not INGEST_SHARED_SECRET:
            raise HTTPException(status_code=403, detail="INGEST_SHARED_SECRET not configured")
        if x_ingest != INGEST_SHARED_SECRET:
            raise HTTPException(status_code=403, detail="Invalid Authentication Credentials")
        if not INGEST_AS_USER:
            raise HTTPException(status_code=403, detail="INGEST_AS_USER not configured")

        is_admin = INGEST_IS_ADMIN or (INGEST_AS_USER in ADMIN_USERS)
        return _as_creds(INGEST_AS_USER, is_admin, "ingest_shared_secret")

    # No X-Ingest-Token → treat Authorization/Cookies as a Clerk-authenticated request
    payload = await _verify_with_clerk(request)
    ident = _identity(payload)
    return _as_creds(
        username=ident,
        is_admin=ident in ADMIN_USERS,
        auth_kind="clerk_sdk",
        extra=payload,  # preserve all original claims
    )
