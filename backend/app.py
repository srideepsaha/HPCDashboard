import os
from typing import Optional, Dict, Any

from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

import logging
import firebase_admin
from firebase_admin import auth, credentials

# ---------------------------- Environment ----------------------------
PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "").strip()

# Comma-separated domains (empty => no restriction in dev)
ALLOWED_EMAIL_DOMAINS = {
    d.strip().lower()
    for d in os.getenv("ALLOWED_EMAIL_DOMAINS", "").split(",")
    if d.strip()
}

# Reserved for future session-cookie flow
SESSION_SECURE = os.getenv("SESSION_SECURE", "false").lower() == "true"

# ---------------------------- Firebase Admin ----------------------------
# Prefer GOOGLE_APPLICATION_CREDENTIALS if set; otherwise use local file
SA_PATH = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "serviceAccountKey.json")
if not firebase_admin._apps:
    cred = credentials.Certificate(SA_PATH)
    firebase_admin.initialize_app(cred)

# ---------------------------- FastAPI App ----------------------------
app = FastAPI(title="Firebase Auth Backend (Docker)")

# CORS: allow all during development; restrict in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # e.g. ["https://nci-dashboard-dev.web.app"] in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------- Logging ----------------------------
logger = logging.getLogger("auth")
logging.basicConfig(level=logging.INFO)

# ---------------------------- Auth Helpers ----------------------------
def verify_firebase_token(id_token: str) -> Dict[str, Any]:
    """
    Verify a Firebase ID token and return decoded claims.
    Validates signature/issuer/expiry (audience can be enforced if needed).
    """
    try:
        # If you want to strictly enforce audience:
        # return auth.verify_id_token(id_token, clock_skew_seconds=120, audience=PROJECT_ID or None)
        decoded = auth.verify_id_token(id_token, clock_skew_seconds=60)
        return decoded
    except Exception as e:
        # Log server-side reason while returning a generic 401 to clients
        logger.exception("verify_id_token failed: %s", e)
        raise HTTPException(status_code=401, detail="Invalid or expired token")

async def get_user(request: Request) -> Dict[str, Any]:
    """
    Extract Authorization: Bearer <ID_TOKEN>, verify it, and return user context.
    Applies optional email-domain allowlist if configured.
    """
    authz = request.headers.get("authorization", "")
    if not authz.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")

    id_token = authz.split(" ", 1)[1].strip()
    claims = verify_firebase_token(id_token)

    email: Optional[str] = claims.get("email")
    if ALLOWED_EMAIL_DOMAINS and email:
        domain = email.split("@")[-1].lower()
        if domain not in ALLOWED_EMAIL_DOMAINS:
            raise HTTPException(status_code=403, detail=f"Email domain not allowed: {domain}")

    # Role resolution order:
    # 1) explicit "role" in claims
    # 2) custom claims: { role: ... }
    # 3) default to "viewer"
    role = (
        claims.get("role")
        or (claims.get("custom_claims", {}) or {}).get("role")
        or "viewer"
    )

    return {"uid": claims["uid"], "email": email, "role": role, "claims": claims}


def require_role(min_role: str):
    """
    Dependency factory for role-based authorization.
    Order: viewer(1) < project_owner(2) < admin(3)
    """
    order = {"viewer": 1, "project_owner": 2, "admin": 3}

    def dep(user=Depends(get_user)):
        if order.get(user["role"], 0) < order.get(min_role, 0):
            raise HTTPException(status_code=403, detail="Forbidden")
        return user

    return dep

# ---------------------------- Routes ----------------------------
@app.get("/")
def root():
    return {"ok": True, "msg": "Use /api/me with Authorization: Bearer <Firebase ID Token>"}

@app.get("/api/me")
def me(user=Depends(get_user)):
    return {"uid": user["uid"], "email": user["email"], "role": user["role"]}

@app.get("/api/projects")  # viewer+
def list_projects(user=Depends(require_role("viewer"))):
    # TODO: fetch projects from DB and filter by user-project relation
    return {"projects": ["P001", "P002"], "viewer": user["email"]}

@app.post("/api/projects/{pid}/report")  # project_owner+
def generate_report(pid: str, user=Depends(require_role("project_owner"))):
    # TODO: implement report generation logic
    return {"status": "ok", "pid": pid, "by": user["email"]}

@app.post("/api/admin/users")  # admin only
def admin_create_user(user=Depends(require_role("admin"))):
    # TODO: implement admin user create/update logic
    return {"status": "ok", "admin": user["email"]}
