import pytest
from datetime import date
from fastapi.testclient import TestClient

from app import main
from app.auth import clerk_auth_guard, AuthCredentials
from app.routers import jobs

pytestmark = pytest.mark.unit


def _fake_creds(username="alice", admin=False):
    decoded = {"username": username}
    if admin:
        decoded["public_metadata"] = {"is_admin": True}
    return AuthCredentials(decoded)


def test_jobs_kpis_non_admin(monkeypatch):
    # Override auth: non-admin user "alice"
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_creds("alice", False)

    # Fake DB row returned by fetch_sql inside jobs_kpis
    def fake_fetch_sql(query, params):
        # We don't care about the actual query text here, just return one row
        return [{
            "total_jobs": 5,
            "active_jobs": 2,
            "avg_cpu_efficiency": 75.567,
            "avg_mem_utilized": 44.432,
        }]

    monkeypatch.setattr(jobs, "fetch_sql", fake_fetch_sql, raising=True)

    client = TestClient(main.app)
    r = client.get("/jobs/kpis")
    assert r.status_code == 200
    data = r.json()

    assert data["total_jobs"] == 5
    assert data["active_jobs"] == 2
    # Rounded to 1 decimal place by _round_pct
    assert data["avg_cpu_efficiency"] == 75.6
    assert data["avg_memory_utilized"] == 44.4


def test_jobs_metrics_cpu_efficiency(monkeypatch):
    # Override auth: non-admin user "alice"
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_creds("alice", False)

    # Fake fetch_sql for BOTH queries inside jobs_cpu_efficiency:
    #  - one that returns day + avg_cpu_pct
    #  - one that returns today
    def fake_fetch_sql(query, params):
        if "AS today" in query:
            # Second query: SELECT ... AS today
            return [{"today": date(2025, 1, 7)}]  # "today" = 2025-01-07
        if "avg_cpu_pct" in query:
            # First query: aggregated CPU percentages
            return [{
                "day": date(2025, 1, 4),
                "avg_cpu_pct": 50.123,
            }]
        return []

    monkeypatch.setattr(jobs, "fetch_sql", fake_fetch_sql, raising=True)

    client = TestClient(main.app)
    r = client.get("/jobs/metrics/cpu-efficiency")
    assert r.status_code == 200
    data = r.json()

    # start = today - 6 days = 2025-01-01
    assert data["start"] == "2025-01-01"
    assert data["end"] == "2025-01-07"

    points = data["points"]
    assert len(points) == 7

    # Find the point for 2025-01-04 (the day we populated)
    p = next(p for p in points if p["date"] == "2025-01-04")
    # 50.123 rounded to 1 decimal
    assert p["avg_cpu_efficiency"] == 50.1

    # Other days should be present but may be None
    assert any(p2["date"] == "2025-01-01" for p2 in points)


def test_jobs_metrics_memory_utilization(monkeypatch):
    # Override auth: non-admin user "alice"
    main.app.dependency_overrides[clerk_auth_guard] = lambda: _fake_creds("alice", False)

    def fake_fetch_sql(query, params):
        if "AS today" in query:
            return [{"today": date(2025, 1, 7)}]
        if "avg_mem_pct" in query:
            return [{
                "day": date(2025, 1, 3),
                "avg_mem_pct": 80.987,
            }]
        return []

    monkeypatch.setattr(jobs, "fetch_sql", fake_fetch_sql, raising=True)

    client = TestClient(main.app)
    r = client.get("/jobs/metrics/memory-utilization")
    assert r.status_code == 200
    data = r.json()

    assert data["start"] == "2025-01-01"
    assert data["end"] == "2025-01-07"

    points = data["points"]
    assert len(points) == 7

    p = next(p for p in points if p["date"] == "2025-01-03")
    assert p["avg_memory_utilized"] == 81.0  # 80.987 -> 81.0 after rounding

    # Sanity: all days from start..end exist
    dates = {p["date"] for p in points}
    assert "2025-01-01" in dates
    assert "2025-01-07" in dates
