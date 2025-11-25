import pytest
from app import main

pytestmark = pytest.mark.unit


@pytest.mark.asyncio
async def test_startup_sweeper_calls_execute_sql_and_schedules_loop(monkeypatch):
    calls = {"sql": 0, "task": 0}

    def fake_execute_sql(query, params):
        calls["sql"] += 1

    # asyncio.create_task is a *sync* function in real life,
    # so our fake should be sync too.
    def fake_create_task(coro):
        calls["task"] += 1
        # We don't need to run the coro; just pretend we scheduled it
        class DummyTask:
            def cancel(self):  # optional, in case anything calls cancel()
                pass
        return DummyTask()

    monkeypatch.setattr(main, "execute_sql", fake_execute_sql, raising=True)
    monkeypatch.setattr(main.asyncio, "create_task", fake_create_task, raising=True)

    # Call the startup handler; it should not raise.
    await main._startup_sweeper()

    # Assert that the immediate SQL was run once
    assert calls["sql"] == 1
    # And that the background loop was scheduled once
    assert calls["task"] == 1
