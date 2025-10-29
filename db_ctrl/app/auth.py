from fastapi_clerk_auth import ClerkConfig, ClerkHTTPBearer
from fastapi import HTTPException, Request, Depends
import os

# DEV ONLY 
INGEST_SHARED_SECRET = "super-long-random-string"   # <- your temporary shared token
INGEST_AS_USER = "collector"              # <- who the rows should be owned by
INGEST_IS_ADMIN = True                    # <- bypass per-user upload checks


ADMIN_USERS = ["ss5270"]

# --- Clerk authentication setup ---
clerk_config = ClerkConfig(
    jwks_url="https://quiet-oarfish-12.clerk.accounts.dev/.well-known/jwks.json"
)
clerk_auth_guard = ClerkHTTPBearer(config=clerk_config)

def _identity(decoded: dict) -> str:
    # Frontend sends "username" (i.e. user_id) in the token.
    return (decoded.get("username") or "").strip()

def _is_admin(decoded: dict) -> bool:
    # Determine admin from Clerk claims or ingest-shared-secret override
    if decoded.get("auth") == "ingest_shared_secret" and decoded.get("role") == "admin":
        return True
    return _identity(decoded) in ADMIN_USERS


# ---------------------------------------------------------
# Ingest shared-secret auth (for /ingest/* endpoints only)
# ---------------------------------------------------------
# Configure a single token for all tailers:
#   INGEST_SHARED_SECRET="super-long-random-token"
# Choose which user this acts as (for row-level checks and ownership):
#   INGEST_AS_USER="collector"   # must match your DB/user_id convention
# Optionally make this synthetic user admin (bypass per-user upload scope):
#   INGEST_IS_ADMIN="true"       # or "false"
# INGEST_SHARED_SECRET = os.environ.get("INGEST_SHARED_SECRET", "").strip()
# INGEST_AS_USER = os.environ.get("INGEST_AS_USER", "").strip()
# INGEST_IS_ADMIN = os.environ.get("INGEST_IS_ADMIN", "false").strip().lower() in ("1", "true", "yes")

def _as_creds(username: str, is_admin: bool, auth_kind: str):
    """Synthesize a credentials-like object with .decoded for reuse in routers."""
    class _Creds:
        def __init__(self, decoded):
            self.decoded = decoded
    decoded = {
        "username": username,
        "role": "admin" if is_admin else "user",
        "auth": auth_kind,
    }
    return _Creds(decoded)

# app/auth.py  (replace only the ingest_or_clerk_guard function)

async def ingest_or_clerk_guard(request: Request):
    """
    For ingest endpoints only:
      - If Authorization is 'Bearer <INGEST_SHARED_SECRET>' (or X-Ingest-Token), accept and
        synthesize a 'decoded' identity as INGEST_AS_USER (admin optional).
      - Else, fall back to normal Clerk guard.
    """
    # Accept either header
    authz = (request.headers.get("Authorization") or request.headers.get("authorization") or "").strip()
    x_ingest = (request.headers.get("X-Ingest-Token") or "").strip()

    supplied = ""
    if authz.lower().startswith("bearer "):
        supplied = authz.split(" ", 1)[1].strip()
    elif x_ingest:
        supplied = x_ingest

    if INGEST_SHARED_SECRET:
        if supplied == INGEST_SHARED_SECRET:
            if not INGEST_AS_USER:
                raise HTTPException(status_code=403, detail="INGEST_AS_USER not configured")
            is_admin = INGEST_IS_ADMIN or (INGEST_AS_USER in ADMIN_USERS)
            return _as_creds(INGEST_AS_USER, is_admin, "ingest_shared_secret")
        # Wrong token provided → fail fast
        if supplied:
            raise HTTPException(status_code=403, detail="Invalid Authentication Credentials")

    # Fall back to Clerk when no shared-secret was provided
    return await clerk_auth_guard(request)

