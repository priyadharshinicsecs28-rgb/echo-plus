import importlib.util
import os
import sys
import tempfile
import pytest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, BACKEND_DIR)

spec = importlib.util.spec_from_file_location("echo_app_entry", os.path.join(BACKEND_DIR, "app.py"))
echo_app_entry = importlib.util.module_from_spec(spec)
spec.loader.exec_module(echo_app_entry)
create_app = echo_app_entry.create_app


@pytest.fixture
def client():
    db_fd, db_path = tempfile.mkstemp(suffix=".db")
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{db_path}",
        }
    )
    with app.test_client() as client:
        yield client
    with app.app_context():
        from app.database.db import db
        db.engine.dispose()
    os.close(db_fd)
    os.unlink(db_path)


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json()["status"] == "ok"


def test_create_and_get_alerts(client):
    payload = {
        "message_id": "AB12CD",
        "category": "Medical",
        "message": "Need first aid at Gate 3",
        "timestamp": 1765770000,
        "direction": "sent",
        "transmission_status": "transmitted",
        "authentication_status": "verified",
    }
    res = client.post("/api/alerts", json=payload)
    assert res.status_code == 201
    data = res.get_json()
    assert data["alert"]["message_id"] == "AB12CD"
    alert_id = data["alert"]["id"]

    res_get = client.get(f"/api/alerts/{alert_id}")
    assert res_get.status_code == 200
    assert res_get.get_json()["alert"]["message"] == "Need first aid at Gate 3"

    res_list = client.get("/api/alerts?direction=sent&search=Gate")
    assert res_list.status_code == 200
    assert res_list.get_json()["count"] == 1


def test_statistics_and_security_events(client):
    client.post(
        "/api/alerts",
        json={
            "message_id": "OK1111",
            "category": "Fire",
            "message": "Smoke in Hall",
            "timestamp": 1765770010,
            "direction": "received",
            "transmission_status": "decoded",
            "authentication_status": "verified",
        },
    )
    client.post(
        "/api/alerts",
        json={
            "message_id": "BAD999",
            "category": "SOS",
            "message": "Forged",
            "timestamp": 1765770020,
            "direction": "received",
            "transmission_status": "rejected",
            "authentication_status": "invalid_hmac",
        },
    )

    stats = client.get("/api/statistics").get_json()
    assert stats["total_received"] == 2
    assert stats["verified_alerts"] == 1
    assert stats["rejected_alerts"] == 1

    events = client.get("/api/security/events").get_json()
    assert events["count"] == 2


def test_settings_blocks_secrets(client):
    res = client.post("/api/settings", json={"settings": {"hmac_secret": "123456"}})
    assert res.status_code == 400
    assert "Forbidden" in res.get_json()["error"]

    res_ok = client.post("/api/settings", json={"settings": {"signal_volume": "0.9"}})
    assert res_ok.status_code == 200
