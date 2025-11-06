# db_ctrl/tests/test_storage_unit.py
import pytest
from app import storage

# Mark the whole module as "unit" so your CI's optional -m unit selector will pick it up
pytestmark = pytest.mark.unit


def test_count_rows_returns_int(monkeypatch):
    class DummyCursor:
        def execute(self, *_): pass
        def fetchone(self): return [42]
        def close(self): pass

    class DummyConn:
        def cursor(self): return DummyCursor()
        def close(self): pass

    monkeypatch.setattr(storage, "get_connection", lambda: DummyConn())
    assert isinstance(storage.count_rows("mytable"), int)
    assert storage.count_rows("mytable") == 42


def test_insert_json_rows_inserts_and_commits(monkeypatch):
    calls = {"execute": 0, "commit": 0}

    class DummyCursor:
        def execute(self, *_):
            calls["execute"] += 1
        def close(self): pass

    class DummyConn:
        def cursor(self, *_, **__): return DummyCursor()
        def commit(self): calls["commit"] += 1
        def close(self): pass

    monkeypatch.setattr(storage, "get_connection", lambda: DummyConn())
    rows = [{"a": 1}, {"b": 2}]
    inserted = storage.insert_json_rows("jobs", rows)
    assert inserted == 2
    # one execute per item, one commit overall
    assert calls["execute"] == 2
    assert calls["commit"] == 1


def test_update_json_row_true_when_rowcount_positive(monkeypatch):
    class DummyCursor:
        def __init__(self): self.rowcount = 1
        def execute(self, *_): pass
        def close(self): pass

    class DummyConn:
        def cursor(self): return DummyCursor()
        def commit(self): pass
        def close(self): pass

    monkeypatch.setattr(storage, "get_connection", lambda: DummyConn())
    ok = storage.update_json_row("jobs", row_id=123, data={"x": 1})
    assert ok is True


def test_delete_json_row_returns_rowcount(monkeypatch):
    class DummyCursor:
        def __init__(self): self.rowcount = 1
        def execute(self, *_): pass
        def close(self): pass

    class DummyConn:
        def cursor(self): return DummyCursor()
        def commit(self): pass
        def close(self): pass

    monkeypatch.setattr(storage, "get_connection", lambda: DummyConn())
    deleted = storage.delete_json_row("jobs", job_id="abc")
    assert deleted == 1


def test_fetch_sql_returns_dicts(monkeypatch):
    expected = [{"id": 1, "name": "alpha"}, {"id": 2, "name": "beta"}]

    class DummyCursor:
        def execute(self, *_): pass
        def fetchall(self): return expected
        def close(self): pass

    class DummyConn:
        # storage.fetch_sql asks for cursor(cursor_factory=RealDictCursor)
        # we can ignore the factory in the dummy and just return dicts.
        def cursor(self, *_, **__): return DummyCursor()
        def close(self): pass

    monkeypatch.setattr(storage, "get_connection", lambda: DummyConn())
    rows = storage.fetch_sql("SELECT 1")
    assert rows == expected
    assert isinstance(rows[0], dict)


def test_fetch_json_rows_with_where_and_order(monkeypatch):
    # Ensure we pass params through and get dict rows back
    expected = [{"id": 10, "data": {"a": 1}}]
    captured = {"params": None}

    class DummyCursor:
        def execute(self, _query, params=None):
            captured["params"] = params
        def fetchall(self): return expected
        def close(self): pass

    class DummyConn:
        def cursor(self, *_, **__): return DummyCursor()
        def close(self): pass

    monkeypatch.setattr(storage, "get_connection", lambda: DummyConn())
    rows = storage.fetch_json_rows(
        table="jobs",
        where_sql="id = %s",
        params=(10,),
        order_sql="ORDER BY id DESC",
    )
    assert rows == expected
    assert captured["params"] == (10,)


def test_execute_sql_commits(monkeypatch):
    calls = {"execute": 0, "commit": 0}

    class DummyCursor:
        def execute(self, *_):
            calls["execute"] += 1
        def close(self): pass

    class DummyConn:
        def cursor(self): return DummyCursor()
        def commit(self): calls["commit"] += 1
        def close(self): pass

    monkeypatch.setattr(storage, "get_connection", lambda: DummyConn())
    storage.execute_sql("UPDATE jobs SET data = '{}'::jsonb WHERE id = %s", (1,))
    assert calls["execute"] == 1
    assert calls["commit"] == 1
