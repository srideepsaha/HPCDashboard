import pytest
import math

from app.routers.jobs import _to_epoch_seconds, _normalize_allowed, _per_sample_cpu_pct

pytestmark = pytest.mark.unit

def test_epoch_seconds_numbers():
    assert _to_epoch_seconds(1700000000) == 1700000000
    assert _to_epoch_seconds(1700000000000) == 1700000000  # ms -> s
    assert _to_epoch_seconds("1700000000") == 1700000000

def test_normalize_allowed():
    assert _normalize_allowed([0,1,2]) == [0,1,2]
    assert _normalize_allowed("[0,1,2]") == [0,1,2]
    assert _normalize_allowed("0,1,2") == [0,1,2]

def test_per_sample_cpu_pct_from_percpu():
    row = {"system_percpu_pct": [50.0, 100.0, 150.0, 200.0]}
    assert math.isclose(_per_sample_cpu_pct(row), 125.0)
