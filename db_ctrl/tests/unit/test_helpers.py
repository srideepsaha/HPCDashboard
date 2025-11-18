import pytest
import math
from datetime import datetime
from fastapi import HTTPException
from app.routers import jobs

# Helper imports
from app.helpers.ingest_utils import parse_bulk_raw, job_started
from app.helpers.authz_utils import add_user_scope, enforce_user_upload_scope
from app.helpers.pagination_utils import paginate
from app.helpers.cpu_mem_utils import to_bytes, normalize_allowed, efficiency_sum, per_sample_cpu_pct
from app.helpers.time_utils import to_epoch_seconds, to_iso8601
from app.helpers import overview_utils

pytestmark = pytest.mark.unit

def test_epoch_seconds_numbers():
    assert to_epoch_seconds(1700000000) == 1700000000
    assert to_epoch_seconds(1700000000000) == 1700000000  # ms -> s
    assert to_epoch_seconds("1700000000") == 1700000000


def test_normalize_allowed():
    assert normalize_allowed([0, 1, 2]) == [0, 1, 2]
    assert normalize_allowed("[0,1,2]") == [0, 1, 2]
    assert normalize_allowed("0,1,2") == [0, 1, 2]


def test_per_sample_cpu_pct_from_percpu():
    row = {"system_percpu_pct": [50.0, 100.0, 150.0, 200.0]}
    assert math.isclose(per_sample_cpu_pct(row), 125.0)


def test_to_bytes_parses_various_units():
    assert to_bytes(1024) == 1024
    assert to_bytes("4gb") == 4 * 1024**3
    assert to_bytes("4mb") == 4 * 1024**2
    assert to_bytes("4kb") == 4 * 1024
    assert to_bytes("123") == 123
    assert to_bytes("nonsense") is None


def test_efficiency_sum_from_percpu_list():
    row = {"system_percpu_pct": [10.0, 20.0, None, 30.0]}
    assert efficiency_sum(row) == 60.0


def test_efficiency_sum_from_ratio_and_allowed_cpus():
    row = {"system_cpu_efficiency": 1.0, "allowed_cpus": [0, 1, 2, 3]}
    val = efficiency_sum(row)
    assert math.isclose(val, 400.0)  # 1.0 * 4 * 100


def test_efficiency_sum_large_value_passthrough():
    row = {"system_cpu_efficiency": 250.0, "allowed_cpus": [0, 1]}
    assert efficiency_sum(row) == 250.0


def test_to_iso8601_converts_naive_datetime():
    dt = datetime(2025, 1, 1, 12, 0, 0)
    s = to_iso8601(dt)
    assert s.startswith("2025-01-01T12:00:00")
    assert s.endswith("+00:00")


def test_paginate_bounds_and_limits():
    # page < 1 and page_size < 1
    off, lim = paginate(0, 0)
    assert off == 0 and lim == 1

    # large page_size capped at 200
    off, lim = paginate(2, 1000)
    assert off == 200  # (2-1)*200
    assert lim == 200


def test_add_user_scope_requires_username():
    conds = []
    params = []
    decoded = {"public_metadata": {}}  # no username / sub / email

    with pytest.raises(HTTPException) as exc:
        add_user_scope(conds, params, decoded)
    assert exc.value.status_code == 403
    assert "Missing username" in exc.value.detail


def test_enforce_user_upload_scope_allows_admin():
    rows = [{"job_id": "x", "user_id": "somebody"}]
    decoded = {"public_metadata": {"is_admin": True}}

    # should not raise
    enforce_user_upload_scope(rows, decoded)


def test_enforce_user_upload_scope_raises_for_other_user():
    rows = [{"job_id": "job1", "user_id": "bob"}]
    decoded = {"username": "alice"}  # non-admin

    with pytest.raises(HTTPException) as exc:
        enforce_user_upload_scope(rows, decoded)
    detail = exc.value.detail
    assert detail["error"].startswith("Non-admin users may only ingest")
    assert detail["violations"][0]["row_user_id"] == "bob"
    assert detail["violations"][0]["logged_in_user_id"] == "alice"


def test_parse_bulk_raw_json_array_and_errors():
    # valid JSON array
    rows = parse_bulk_raw('[{"job_id":"j1"},{"job_id":"j2"}]')
    assert len(rows) == 2

    # record not a dict
    with pytest.raises(HTTPException) as exc:
        parse_bulk_raw("[1, 2]")
    assert "not a JSON object" in exc.value.detail

    # missing job_id
    with pytest.raises(HTTPException) as exc:
        parse_bulk_raw('[{"foo": 1}]')
    assert "missing valid 'job_id'" in exc.value.detail

    # completely invalid
    with pytest.raises(HTTPException) as exc:
        parse_bulk_raw("garbage")
    assert "No valid JSON objects found" in exc.value.detail


def test_job_started_requires_first_job_start(monkeypatch):
    # job doesn't exist yet
    monkeypatch.setattr(overview_utils, "job_exists", lambda jid: False, raising=True)

    ok_rows = [{"job_id": "a", "event": "job_start"}]
    job_started(ok_rows)  # should not raise

    bad_rows = [{"job_id": "b", "event": "psutil"}]
    with pytest.raises(HTTPException) as exc:
        job_started(bad_rows)

    assert "no prior job_start" in exc.value.detail["error"]
