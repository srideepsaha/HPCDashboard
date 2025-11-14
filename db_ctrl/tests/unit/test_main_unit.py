import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.unit

def test_health_and_whoami(monkeypatch):
    # Import here so the monkeypatches apply before TestClient startup events
    from app import main
    from app.auth import AuthCredentials, clerk_auth_guard

    # 1) stub execute_sql so startup doesn't touch a DB
    monkeypatch.setattr(main, "execute_sql", lambda x: x, raising=True)

    # 2) override auth to simulate a signed-in user
    main.app.dependency_overrides[clerk_auth_guard] = lambda: AuthCredentials(
        {"username": "alice", "sub": "user_123"}
    )

    with TestClient(main.app) as client:
        # test /health
        r = client.get("/health")
        assert r.status_code == 200
        assert r.json() == {"ok": True}

        # test /whoami
        r = client.get("/whoami")
        assert r.status_code == 200
        data = r.json()
        assert data["message"] == "Hello, alice!"
        assert data["user_id"] == "user_123"
        assert isinstance(data["claims"], dict)
