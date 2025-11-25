import os
import pytest
from starlette.requests import Request
from fastapi import HTTPException

from app import auth
from app.auth import (
    _identity,
    _is_admin,
    _fastapi_to_httpx_request,
    _get_clerk_secret_key,
    _reason_text,
)

pytestmark = pytest.mark.unit

# THSI IS TETS AUTH UNIT
# thsi si test auth extar unit


def _req(headers=None, cookies=None):
    """
    Helper to build a Starlette Request with lowercase raw headers and optional cookies.
    Works for both header-only and header+cookie tests.
    """
    headers = headers or {}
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
        "app": {},
    }
    req = Request(scope)
    # Starlette Request doesn't let us mutate cookies directly, but we can
    # simulate cookie headers here for _fastapi_to_httpx_request.
    if cookies:
        cookie_header = "; ".join(f"{k}={v}" for k, v in cookies.items())
        # Rebuild headers object with cookie header included
        req._headers = req.headers.__class__({"cookie": cookie_header, **headers})
    return req


def test_identity_and_is_admin():
    assert _identity({"username": "alice"}) == "alice"
    assert _identity({"sub": "u_1"}) == "u_1"
    assert _identity({"email": "a@b"}) == "a@b"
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

    request = _req(headers={"X-Ingest-Token": "s3cret"})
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


def test_is_admin_ingest_shared_secret():
    # auth=ingest_shared_secret + role=admin -> admin
    assert _is_admin({"auth": "ingest_shared_secret", "role": "admin"}) is True
    # wrong role -> not admin
    assert _is_admin({"auth": "ingest_shared_secret", "role": "user"}) is False


def test_is_admin_public_metadata_flag():
    decoded = {"username": "bob", "public_metadata": {"is_admin": True}}
    assert _is_admin(decoded) is True


def test_get_clerk_secret_key_missing_env(monkeypatch):
    monkeypatch.delenv("CLERK_SECRET_KEY", raising=False)
    with pytest.raises(HTTPException) as exc:
        _get_clerk_secret_key()
    assert exc.value.status_code == 500
    assert "CLERK_SECRET_KEY is not set" in exc.value.detail


def test_get_clerk_secret_key_present(monkeypatch):
    monkeypatch.setenv("CLERK_SECRET_KEY", "sk_test_123")
    assert _get_clerk_secret_key() == "sk_test_123"


def test_fastapi_to_httpx_request_copies_method_url_headers_and_cookies():
    request = _req(headers={"X-Test": "123"}, cookies={"__session": "abc"})
    httpx_req = _fastapi_to_httpx_request(request)

    assert httpx_req.method == "GET"
    assert str(httpx_req.url).endswith("/")
    assert httpx_req.headers["x-test"] == "123"
    assert "cookie" in {k.lower() for k in httpx_req.headers.keys()}
    assert "__session=abc" in httpx_req.headers["cookie"]


def test_reason_text_prefers_value_over_name():
    class EnumLike:
        def __init__(self):
            self.value = "some_value"
            self.name = "SOME_NAME"

    class State:
        def __init__(self):
            self.reason = EnumLike()

    assert _reason_text(State()) == "some_value"


def test_reason_text_uses_name_when_no_value():
    class EnumLike:
        def __init__(self):
            self.name = "ONLY_NAME"

    class State:
        def __init__(self):
            self.reason = EnumLike()

    assert _reason_text(State()) == "ONLY_NAME"


def test_reason_text_falls_back_to_str():
    class State:
        def __init__(self):
            self.reason = 123

    assert _reason_text(State()) == "123"


@pytest.mark.asyncio
async def test_ingest_or_clerk_guard_uses_clerk_when_no_header(monkeypatch):
    async def fake_verify(request):
        return {"username": "alice", "sub": "user_123"}

    monkeypatch.setattr(auth, "_verify_with_clerk", fake_verify, raising=True)

    request = _req()
    creds = await auth.ingest_or_clerk_guard(request)
    assert creds.decoded["username"] == "alice"
    assert creds.decoded["auth"] == "clerk_sdk"
