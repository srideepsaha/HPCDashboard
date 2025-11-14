# tests/conftest.py
import os
import sys
import pathlib
import pytest
import pytest_asyncio
import httpx
from asgi_lifespan import LifespanManager
    
# Make 'app/' importable
PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Test DB settings (Makefile/CI can override these)
TEST_DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
TEST_DB_PORT = os.getenv("DB_PORT", "5432")
TEST_DB_USER = os.getenv("DB_USER", "postgres")
TEST_DB_PASS = os.getenv("DB_PASSWORD", "postgres")
TEST_DB_NAME = os.getenv("DB_NAME", "hpc_test")

# Import the storage module and override its hard-coded DB_CONFIG just for tests
import app.storage as storage

# Rewrite the DB_CONFIG here so every call in tests connects to the host-mapped test DB.
storage.DB_CONFIG.update({
    "host": TEST_DB_HOST,
    "port": TEST_DB_PORT,
    "user": TEST_DB_USER,
    "password": TEST_DB_PASS,
    "dbname": TEST_DB_NAME,
})

# After overriding DB_CONFIG, it's safe to now use get_connection()
get_connection = storage.get_connection

def _exists(query: str, params=()) -> bool:
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(query, params)
            row = cur.fetchone()
            return bool(row and list(row)[0])
    finally:
        conn.close()

def _table_exists(schema: str, name: str) -> bool:
    return _exists(
        "SELECT to_regclass(%s) IS NOT NULL",
        (f"{schema}.{name}",)
    )

def _apply_schema_if_missing() -> None:
    # If the staging table already exists, assume schema is present
    if _table_exists("public", "job_insert_buffer"):
        return

    # Otherwise read and apply init.sql once
    init_sql_path = PROJECT_ROOT.parent / "init.sql"
    if not init_sql_path:
        raise RuntimeError("init.sql not found; adjust tests/conftest.py.")
    
    sql = init_sql_path.resolve().read_text()
    conn = get_connection()
    try:
        conn.autocommit = True
        with conn.cursor() as cur:
            cur.execute(sql)
    finally:
        conn.close()

    # Check again to verify the table now exists
    if not _table_exists("public", "job_insert_buffer"):
        raise RuntimeError("init.sql applied, but job_insert_buffer is still missing")

# call this before importing app/main
_apply_schema_if_missing()

# App
from app.main import app as fastapi_app

# FastAPI app lifespan fixture (async)
@pytest_asyncio.fixture
async def app():
    async with LifespanManager(fastapi_app):
        yield fastapi_app

# async client
@pytest_asyncio.fixture
async def client():
    async with LifespanManager(fastapi_app):
        transport = httpx.ASGITransport(app=fastapi_app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
            yield ac

from app import auth

# Fake auth guard fixtures
class _FakeCreds:
    def __init__(self, username: str, admin: bool = False):
        self.decoded = {"username": username, "public_metadata": {"is_admin": admin}}

def _as(username: str, admin: bool = False):
    return lambda: _FakeCreds(username, admin)

@pytest.fixture
def as_user():
    # override BOTH guards so reads and ingest use "alice"
    fastapi_app.dependency_overrides[auth.clerk_auth_guard] = _as("alice", False)
    if getattr(auth, "ingest_or_clerk_guard", None):
        fastapi_app.dependency_overrides[auth.ingest_or_clerk_guard] = _as("alice", False)
    try:
        yield
    finally:
        fastapi_app.dependency_overrides.pop(auth.clerk_auth_guard, None)
        if getattr(auth, "ingest_or_clerk_guard", None):
            fastapi_app.dependency_overrides.pop(auth.ingest_or_clerk_guard, None)

@pytest.fixture
def as_admin():
    fastapi_app.dependency_overrides[auth.clerk_auth_guard] = _as("admin", True)
    if getattr(auth, "ingest_or_clerk_guard", None):
        fastapi_app.dependency_overrides[auth.ingest_or_clerk_guard] = _as("admin", True)
    try:
        yield
    finally:
        fastapi_app.dependency_overrides.pop(auth.clerk_auth_guard, None)
        if getattr(auth, "ingest_or_clerk_guard", None):
            fastapi_app.dependency_overrides.pop(auth.ingest_or_clerk_guard, None)