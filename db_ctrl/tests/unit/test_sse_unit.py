import asyncio
import pytest
from fastapi import HTTPException

from app.auth import AuthCredentials
from app.routers import jobs


pytestmark = pytest.mark.unit


class _FakeQueue(asyncio.Queue):
    """Queue with a non-async get_nowait helper for test assertions."""
    pass


def _fake_creds(username="alice", admin=False):
    decoded = {"username": username}
    if admin:
        decoded["public_metadata"] = {"is_admin": True}
    return AuthCredentials(decoded)


# -----------------------
# job_stream auth & setup
# -----------------------

@pytest.mark.asyncio
async def test_job_stream_unauthenticated_raises():
    # Directly call job_stream with credentials=None
    with pytest.raises(HTTPException) as exc:
        await jobs.job_stream("job1", credentials=None)
    assert exc.value.status_code == 401


@pytest.mark.asyncio
async def test_job_stream_as_admin_allows_any_job(monkeypatch):
    # Admin user should not need an ownership check
    cred = _fake_creds("admin", admin=True)

    # Ensure no DB accesses break: for admins, job_stream does not check fetch_json_rows
    resp = await jobs.job_stream("job-admin", credentials=cred)
    assert resp.media_type == "text/event-stream"

    # We don't iterate the stream (would be infinite). Just ensure _job_subs got one queue.
    assert "job-admin" in jobs._job_subs
    assert len(jobs._job_subs["job-admin"]) == 1

    # Clean up: empty the set so tests are isolated
    jobs._job_subs["job-admin"].clear()


@pytest.mark.asyncio
async def test_job_stream_user_must_own_job(monkeypatch):
    cred = _fake_creds("alice", admin=False)

    def fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
        # Simulate "no such job for this user"
        return []

    monkeypatch.setattr(jobs, "fetch_json_rows", fake_fetch_json_rows, raising=True)

    with pytest.raises(HTTPException) as exc:
        await jobs.job_stream("foreign-job", credentials=cred)
    assert exc.value.status_code == 403
    assert "Not authorised" in exc.value.detail


@pytest.mark.asyncio
async def test_job_stream_user_owns_job(monkeypatch):
    cred = _fake_creds("alice", admin=False)

    def fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
        # Simulate alice owning this job
        return [{"job_id": "job1", "user_id": "alice"}]

    monkeypatch.setattr(jobs, "fetch_json_rows", fake_fetch_json_rows, raising=True)

    resp = await jobs.job_stream("job1", credentials=cred)
    assert resp.media_type == "text/event-stream"
    assert "text/event-stream" in resp.headers["content-type"].lower()

    # Queue for this job should be registered
    assert "job1" in jobs._job_subs
    assert len(jobs._job_subs["job1"]) == 1
    jobs._job_subs["job1"].clear()


# ----------------------------
# jobs_overview_stream behavior
# ----------------------------

@pytest.mark.asyncio
async def test_jobs_overview_stream_requires_auth():
    with pytest.raises(HTTPException) as exc:
        await jobs.jobs_overview_stream(credentials=None)
    assert exc.value.status_code == 401


@pytest.mark.asyncio
async def test_jobs_overview_stream_registers_subscriber():
    cred = _fake_creds("alice", admin=False)

    before = len(jobs._overview_subs)
    resp = await jobs.jobs_overview_stream(credentials=cred)
    after = len(jobs._overview_subs)

    assert resp.media_type == "text/event-stream"
    assert after == before + 1

    # Clean up: remove the last subscriber
    sub = jobs._overview_subs.pop()
    assert sub["user"] == "alice"
    assert sub["is_admin"] is False


# ----------------------------
# Broadcast helpers
# ----------------------------

@pytest.mark.asyncio
async def test_broadcast_rows_sends_to_job_and_overview(monkeypatch):
    # Prepare fake queues for a job and overview subscribers
    q_job = _FakeQueue(maxsize=10)
    q_overview = _FakeQueue(maxsize=10)

    # Register a per-job subscriber
    jobs._job_subs["job-b1"].add(q_job)

    # Register an overview subscriber that matches the job user
    jobs._overview_subs.append({"q": q_overview, "user": "alice", "is_admin": False})

    # Fake overview row for _broadcast_overview_card
    def fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
        if table == "vw_job_overview":
            return [{
                "job_id": "job-b1",
                "user_id": "alice",
                "queue": "normal",
                "project": "p",
                "job_name": "x",
                "job_status": "active",
            }]
        return []

    monkeypatch.setattr(jobs, "fetch_json_rows", fake_fetch_json_rows, raising=True)

    row = {
        "job_id": "job-b1",
        "user_id": "alice",
        "event": "job_start",
        "queue": "normal",
        "project": "p",
    }

    await jobs._broadcast_rows([row])

    # Per-job queue should get the original row
    job_item = await q_job.get()
    assert job_item["job_id"] == "job-b1"
    assert job_item["event"] == "job_start"

    # Overview queue should get an enriched card
    card = await q_overview.get()
    assert card["job_id"] == "job-b1"
    assert card["user_id"] == "alice"

    # Clean up
    jobs._job_subs["job-b1"].clear()
    jobs._overview_subs.clear()


@pytest.mark.asyncio
async def test_broadcast_overview_card_admin_receives_all(monkeypatch):
    q_admin = _FakeQueue(maxsize=10)
    jobs._overview_subs.append({"q": q_admin, "user": None, "is_admin": True})

    def fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
        if table == "vw_job_overview":
            return [{
                "job_id": "job-b2",
                "user_id": "bob",
                "queue": "normal",
                "project": "p",
                "job_name": "y",
                "job_status": "active",
            }]
        return []

    monkeypatch.setattr(jobs, "fetch_json_rows", fake_fetch_json_rows, raising=True)

    await jobs._broadcast_overview_card("job-b2", {"event": "job_start"})

    card = await q_admin.get()
    assert card["job_id"] == "job-b2"
    assert card["user_id"] == "bob"

    jobs._overview_subs.clear()
