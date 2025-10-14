# App bootstrap: creates the FastAPI instance, adds CORS, and wires routers.

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import jobs

app = FastAPI(title="HPC Sprint 1 Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)

# Routers
app.include_router(jobs.router)