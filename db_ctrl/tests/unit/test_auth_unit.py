import os
import pytest
from starlette.requests import Request
from app.auth import _identity, _is_admin
from app import auth

pytestmark = pytest.mark.unit

def _req(headers=None):
    headers = headers or {}
    # ASGI scope with lowercase raw headers
    raw = [(k.lower().encode(), v.encode()) for k, v in headers.items()]
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/",
        "headers": raw,
        "query_string": b"",
        "client": ("test", 0),
        "server": ("testserver", 80),
        "scheme": "http",
    }
    return Request(scope)

def test_identity_and_is_admin():
    assert _identity({"username":"alice"}) == "alice"
    assert _identity({"sub":"u_1"}) == "u_1"
    assert _identity({"email":"a@b"}) == "a@b"
    assert _identity({}) == ""

    # ADMIN_USERS list contains "ss5270" by default; verify behavior
    assert _is_admin({"username": "ss5270"}) is True
    assert _is_admin({"username": "someone"}) is False

@pytest.mark.asyncio
async def test_ingest_or_clerk_guard_shared_secret(monkeypatch):
    # Configure shared-secret mode
    os.environ["INGEST_SHARED_SECRET"] = "s3cret"
    os.environ["INGEST_AS_USER"] = "collector"
    os.environ["INGEST_IS_ADMIN"] = "true"

    # Ensure module-level constants read updated env (if already imported)
    monkeypatch.setattr(auth, "INGEST_SHARED_SECRET", "s3cret", raising=True)
    monkeypatch.setattr(auth, "INGEST_AS_USER", "collector", raising=True)
    monkeypatch.setattr(auth, "INGEST_IS_ADMIN", True, raising=True)

    request = _req({"X-Ingest-Token": "s3cret"})
    creds = await auth.ingest_or_clerk_guard(request)
    assert creds.decoded["username"] == "collector"
    assert creds.decoded["role"] == "admin"
    assert creds.decoded["auth"] == "ingest_shared_secret"

@pytest.mark.asyncio
async def test_clerk_auth_guard_via_mock(monkeypatch):
    async def fake_verify(request):
        # Minimal payload Clerk would return
        return {"username": "alice", "sub": "user_123"}
    monkeypatch.setattr(auth, "_verify_with_clerk", fake_verify, raising=True)

    creds = await auth.clerk_auth_guard(_req())
    assert creds.decoded["username"] == "alice"
    assert creds.decoded["auth"] == "clerk_sdk"
