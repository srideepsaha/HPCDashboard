import json
from decimal import Decimal
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app import main
from app.routers import jobs
from app.auth import ingest_or_clerk_guard, clerk_auth_guard

pytestmark = pytest.mark.unit

# thsi si test jobs unit py
# ths is extra py


def _fake_user_creds(username="alice", admin=False):
    class C:
        pass

    c = C()
    c.decoded = {"username": username}
    if admin:
        # Covers both role/admin and public_metadata admin usage
        c.decoded["role"] = "admin"
        c.decoded.setdefault("public_metadata", {})["is_admin"] = True
    return c


def _with_overrides(app, ingest_guard, clerk_guard):
    app.dependency_overrides[ingest_guard] = lambda: _fake_user_creds(
        "alice", False
    )
    app.dependency_overrides[clerk_guard] = lambda: _fake_user_creds(
        "alice", False
    )


def _fake_fetch_sql(query, params):
    # Return one row with Decimal fields + total_count
    return [
        {
            "user_id": "alice",
            "job_id": "alice.3",
            "queue": "normal",
            "project": "p1",
            "job_name": "mpi",
            "job_status": "active",
            "booked_walltime_display": "00:05:00",
            "booked_walltime_sec": 300,
            "booked_mem_gbyte": Decimal("2.0"),
            "booked_mem_byte": 2147483648,
            "avg_cpu_efficiency": Decimal("75.3"),
            "avg_mem_utilized": Decimal("48.8"),
            "total_count": 1,
        }
    ]


def _fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
    # No detail rows -> overview fallback
    if table == "vw_job_detail":
        return []
    if table == "vw_job_overview":
        return [
            {
                "user_id": "alice",
                "job_id": "alice.4",
                "queue": "q",
                "project": "p",
                "job_name": "mpi",
                "booked_walltime_display": "00:05:00",
                "booked_walltime_sec": 300,
                "booked_mem_byte": 2147483648,
                "booked_mem_gbyte_display": 2.0,
            }
        ]
    return []


def test_ingest_bulk_rejects_when_first_not_job_start(monkeypatch):
    # Ensure auth is "signed in"
    _with_overrides(main.app, ingest_or_clerk_guard, clerk_auth_guard)

    # job doesn't exist → require first row to be job_start
    monkeypatch.setattr(jobs, "_job_exists", lambda jid: False, raising=True)
    monkeypatch.setattr(jobs, "insert_json_rows", lambda x: x, raising=True)

    client = TestClient(main.app)
    bad = json.dumps({"user_id": "alice", "job_id": "alice.1", "t": 1.0})
    r = client.post(
        "/ingest/buffer/bulk",
        data=bad,
        headers={"Content-Type": "text/plain"},
    )
    assert r.status_code == 400


def test_user_scope_blocks_uploading_other_users_rows(monkeypatch):
    _with_overrides(main.app, ingest_or_clerk_guard, clerk_auth_guard)
    monkeypatch.setattr(jobs, "_job_exists", lambda jid: False, raising=True)

    client = TestClient(main.app)
    body = json.dumps(
        [
            {
                "event": "job_start",
                "user_id": "bob",
                "job_id": "bob.1",
                "queue": "q",
                "job_name": "x",
                "project": "p2",
                "booked_walltime": "00:05:00",
                "booked_mem": "1gb",
                "t": 1.0,
            }
        ]
    )
    r = client.post(
        "/ingest/buffer/bulk",
        data=body,
        headers={"Content-Type": "text/plain"},
    )
    assert r.status_code == 403
    j = r.json()
    assert j["detail"]["error"].startswith("Non-admin users may only ingest")


def test_jobs_overview_builds_and_returns_items(monkeypatch):
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_user_creds(
        "alice", False
    )
    monkeypatch.setattr(jobs, "fetch_sql", _fake_fetch_sql, raising=True)

    client = TestClient(main.app)
    r = client.get(
        "/jobs",
        params={
            "project": "p1",
            "queue": "normal",
            "status": "active",
            "page": 1,
            "page_size": 10,
        },
    )
    assert r.status_code == 200
    data = r.json()
    assert data["count"] == 1
    assert data["items"][0]["job_id"] == "alice.3"
    assert isinstance(data["items"][0]["avg_cpu_efficiency"], float)


def test_job_details_overview_fallback(monkeypatch):
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_user_creds(
        "alice", False
    )
    monkeypatch.setattr(
        jobs, "fetch_json_rows", _fake_fetch_json_rows, raising=True
    )

    client = TestClient(main.app)
    r = client.get("/jobs/alice.4")
    assert r.status_code == 200
    s = r.json()["summary"]
    assert s["job_id"] == "alice.4"
    assert s["booked_mem_bytes"] == 2147483648


def test_delete_job_not_found_for_non_owner(monkeypatch):
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_user_creds(
        "alice", False
    )

    def fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
        return []  # simulate not found / not owned

    monkeypatch.setattr(
        jobs, "fetch_json_rows", fake_fetch_json_rows, raising=True
    )

    client = TestClient(main.app)
    r = client.delete("/jobs/not.mine")
    assert r.status_code == 404


def test_jobs_notifications_and_mark_read(monkeypatch):
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_user_creds(
        "alice", False
    )

    # First call: list notifications
    def fake_fetch_sql(query, params):
        return [
            {
                "notification_id": 1,
                "message": "Job j1 has started and is now running.",
                "related_id": 10,
                "created_at": datetime(2025, 1, 1, 12, 0, 0),
                "read": False,
                "job_id": "j1",
                "queue": "normal",
                "project": "p1",
                "status": "active",
            }
        ]

    calls = {"update": 0}

    def fake_execute_sql(query, params):
        calls["update"] += 1

    monkeypatch.setattr(jobs, "fetch_sql", fake_fetch_sql, raising=True)
    monkeypatch.setattr(jobs, "execute_sql", fake_execute_sql, raising=True)

    client = TestClient(main.app)

    r = client.get("/jobs/notifications")
    assert r.status_code == 200
    items = r.json()["items"]
    assert len(items) == 1
    assert items[0]["job_id"] == "j1"
    assert items[0]["created_at"].startswith("2025-01-01T12:00:00")

    r = client.post("/jobs/notifications/mark-read")
    assert r.status_code == 200
    assert calls["update"] == 1


def test_job_details_with_detail_rows(monkeypatch):
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_user_creds(
        "alice", False
    )

    def fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
        if table == "vw_job_detail":
            return [
                {
                    "job_id": "j10",
                    "user_id": "alice",
                    "queue": "normal",
                    "job_name": "job",
                    "project": "p",
                    "t": 1700000000,
                    "rss_bytes_sum": 1024,
                    "booked_mem_bytes": 2048,
                    "booked_walltime": "00:05:00",
                    "booked_walltime_sec": 300,
                    "booked_mem": "2kb",
                    "allowed_cpus": [0, 1],
                    "system_percpu_pct": [50.0, 75.0],
                    "system_cpu_efficiency": None,
                },
                {
                    "job_id": "j10",
                    "user_id": "alice",
                    "queue": "normal",
                    "job_name": "job",
                    "project": "p",
                    "t": 1700000100,
                    "rss_bytes_sum": 2048,
                    "booked_mem_bytes": 2048,
                    "booked_walltime": "00:05:00",
                    "booked_walltime_sec": 300,
                    "booked_mem": "2kb",
                    "allowed_cpus": [0, 1],
                    "system_percpu_pct": [60.0, 80.0],
                    "system_cpu_efficiency": None,
                },
            ]
        if table == "vw_job_overview":
            return [
                {
                    "end_t": datetime(
                        2025, 1, 1, 13, 0, 0, tzinfo=timezone.utc
                    ),
                    "su_actual": Decimal("0.05"),
                    "exit_status": 0,
                    "exit_reason": "Success",
                }
            ]
        return []

    monkeypatch.setattr(
        jobs, "fetch_json_rows", fake_fetch_json_rows, raising=True
    )

    client = TestClient(main.app)
    r = client.get("/jobs/j10")
    assert r.status_code == 200
    summary = r.json()["summary"]
    assert summary["job_id"] == "j10"
    assert summary["mem_used_peak_bytes"] == 2048
    assert summary["cpu_avg_pct_system"] is not None
    assert summary["cpu_peak_pct_system"] is not None
    assert summary["last_end"]["exit_status"] == 0


def test_job_timeseries_basic(monkeypatch):
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_user_creds(
        "alice", False
    )

    def fake_fetch_json_rows(table, where_sql="", params=(), order_sql=""):
        if table == "vw_job_detail":
            return [
                {
                    "job_id": "j11",
                    "t": 1700000000,
                    "rss_bytes_sum": 100,
                    "n_procs": 2,
                    "allowed_cpus": [0, 1],
                    "system_percpu_pct": [50.0, 60.0],
                    "system_cpu_efficiency": None,
                },
                {
                    "job_id": "j11",
                    "t": 1700000100,
                    "rss_bytes_sum": 200,
                    "n_procs": 3,
                    "allowed_cpus": [0, 1],
                    "system_percpu_pct": [70.0, 80.0],
                    "system_cpu_efficiency": None,
                },
            ]
        return []

    monkeypatch.setattr(
        jobs, "fetch_json_rows", fake_fetch_json_rows, raising=True
    )

    client = TestClient(main.app)
    r = client.get("/jobs/j11/timeseries")
    assert r.status_code == 200
    data = r.json()
    assert data["job_id"] == "j11"
    series = data["series"]
    assert series["rss_bytes_sum"] == [100, 200]
    assert series["n_procs"] == [2, 3]
    assert series["allowed_cpus"] == [0, 1]
    assert len(series["system_cpu_efficiency"]) == 2
