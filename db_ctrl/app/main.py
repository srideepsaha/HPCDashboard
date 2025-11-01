# App bootstrap: creates the FastAPI instance, adds CORS, and wires routers.

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi_clerk_auth import HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from app.routers import jobs
from app.routers import user 
from app.auth import clerk_auth_guard, _is_admin

app = FastAPI(title="HPC Sprint 2 Backend", version="0.3.0")

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

# --- Health check (public) ---
@app.get("/health")
def health():
    return {"ok": True}

# --- Routers ---
app.include_router(jobs.router)
app.include_router(user.router)

# --- Protected example endpoint ---
@app.get("/whoami")
async def whoami(credentials: HTTPAuthorizationCredentials = Depends(clerk_auth_guard)):
    """Return decoded user info from the Clerk JWT."""
    decoded = credentials.decoded
    username = decoded.get("username")
    user_id = decoded.get("sub")
    is_admin = _is_admin(decoded)

    return JSONResponse(
        content=jsonable_encoder({
            "message": f"Hello, {username}!",
            "user_id": user_id,
            "claims": decoded,
            "is_admin": is_admin,
        })
    )
