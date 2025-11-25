import os
from typing import Any, Dict
from fastapi import HTTPException, Request

# Clerk SDK
from clerk_backend_api import Clerk
from clerk_backend_api.security.types import AuthenticateRequestOptions

# Helper utilities:
from app.security.auth_utils import (
    AuthCredentials,
    identity as _identity,
    as_creds as _as_creds,
    fastapi_to_httpx_request as _fastapi_to_httpx_request,
    get_clerk_secret_key as _get_clerk_secret_key,
    reason_text as _reason_text,
)

# ===========================
# DEV ONLY (move to env in real deploys)
# ===========================
INGEST_SHARED_SECRET = os.getenv("INGEST_SHARED_SECRET", "super-long-random-string").strip()
INGEST_AS_USER = os.getenv("INGEST_AS_USER", "collector").strip()
INGEST_IS_ADMIN = os.getenv("INGEST_IS_ADMIN", "true").strip().lower() in ("1", "true", "yes")

ADMIN_USERS = ["ss5270"]    # for testing purpose only
CLERK_AUTHORIZED_PARTY = os.getenv("CLERK_AUTHORIZED_PARTY", "").strip() or None


async def _verify_with_clerk(request: Request) -> Dict[str, Any]:
    """Verify the incoming request with Clerk's official Python SDK and return token payload."""
    httpx_req = _fastapi_to_httpx_request(request)
    opts = AuthenticateRequestOptions(
        authorized_parties=[CLERK_AUTHORIZED_PARTY] if CLERK_AUTHORIZED_PARTY else None,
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

    # If no X-Ingest-Token, treat Authorization/Cookies as a Clerk-authenticated request
    payload = await _verify_with_clerk(request)
    ident = _identity(payload)
    return _as_creds(
        username=ident,
        is_admin=ident in ADMIN_USERS,
        auth_kind="clerk_sdk",
        extra=payload,  # preserve all original claims
    )
