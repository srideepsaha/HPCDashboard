from fastapi_clerk_auth import ClerkConfig, ClerkHTTPBearer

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
    # Determine admin from Clerk claims.
    pm = decoded.get("public_metadata") or {}
    if pm.get("is_admin") is True:
        return True
    for k in ("org_role", "role"):
        if (decoded.get(k) or "").lower() in {"admin", "owner"}:
            return True
    return _identity(decoded) in ADMIN_USERS