# App bootstrap: creates the FastAPI instance, wires routers, CORS, and a periodic sweeper.
import asyncio
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from app.routers import jobs
from app.auth import clerk_auth_guard
from app.security.auth_utils import _is_admin, AuthCredentials
from app.storage import execute_sql

app = FastAPI(title="HPC Sprint 2 Backend", version="0.3.0")

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

# --- Background sweeper for overdue jobs ---
SWEEPER_INTERVAL_SECONDS = 10  # 10 minutes; can be adjusted

async def _sweeper_loop() -> None:
    """
    Background loop that periodically marks overdue jobs as 'incomplete'
    by executing the Postgres function mark_overdue_jobs_incomplete().
    """
    await asyncio.sleep(10) # small initial delay so DB is definitely up
    while True:
        try:
            # Run the SQL function in a thread so we don't block the event loop
            loop = asyncio.get_running_loop()
            await loop.run_in_executor(
                None,
                lambda: execute_sql("SELECT mark_overdue_jobs_incomplete();", ()),
            )
        except Exception as e:
            # Don't crash the loop; just log and keep going
            print(f"[sweeper] error: {e}", flush=True)
        await asyncio.sleep(SWEEPER_INTERVAL_SECONDS)

@app.on_event("startup")
async def _startup_sweeper():
    """Run sweeper once on startup, then start periodic loop."""
    try:
        # Run immediately at startup
        execute_sql("SELECT mark_overdue_jobs_incomplete();", ())
        print("[sweeper] initial run complete", flush=True)
    except Exception as e:
        print(f"[sweeper init] error: {e}", flush=True)

    # Start background loop (non-blocking)
    asyncio.create_task(_sweeper_loop())

# --- Health check (public) ---
@app.get("/health")
def health():
    return {"ok": True}

# --- Routers ---
app.include_router(jobs.router)

# --- Protected example endpoint ---
@app.get("/whoami")
async def whoami(credentials: AuthCredentials = Depends(clerk_auth_guard)):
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
