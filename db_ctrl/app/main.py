# App bootstrap: creates the FastAPI instance, adds CORS, and wires routers.

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi_clerk_auth import ClerkConfig, ClerkHTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from app.routers import core, test, psutil, jobs, summary

app = FastAPI(title="HPC Sprint 1 Backend", version="0.3.0")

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
app.include_router(core.router)
app.include_router(test.router)
app.include_router(psutil.router)
app.include_router(jobs.router)
app.include_router(summary.router)

# --- Clerk authentication setup ---
clerk_config = ClerkConfig(
    jwks_url="https://quiet-oarfish-12.clerk.accounts.dev/.well-known/jwks.json"
)
clerk_auth_guard = ClerkHTTPBearer(config=clerk_config)

# --- Protected example endpoint ---
@app.get("/whoami")
async def whoami(credentials: HTTPAuthorizationCredentials = Depends(clerk_auth_guard)):
    """Return decoded user info from the Clerk JWT."""
    decoded = credentials.decoded
    username = decoded.get("username")
    user_id = decoded.get("sub")

    return JSONResponse(
        content=jsonable_encoder({
            "message": f"Hello, {username}!",
            "user_id": user_id,
            "claims": decoded
        })
    )
