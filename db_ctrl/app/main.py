# App bootstrap: creates the FastAPI instance, adds CORS, and wires routers.

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import core, test, psutil, jobs, summary

app = FastAPI(title="HPC Sprint 1 Backend", version="0.3.0")

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)

@app.get("/health")
def health():
    return {"ok": True}

# Routers
app.include_router(core.router)
app.include_router(test.router)
app.include_router(psutil.router)
app.include_router(jobs.router)
app.include_router(summary.router)
