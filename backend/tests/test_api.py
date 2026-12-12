from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client(tmp_path: Path):
    db_path = tmp_path / "test_typeform.db"
    test_url = f"sqlite:///{db_path}"
    engine = create_engine(test_url, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _enable_fk(dbapi_connection: Any, _record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=engine
    )
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    engine.dispose()


def _sample_form_payload() -> dict[str, Any]:
    return {
        "title": "User Research Intake",
        "description": "Quick intake form",
        "status": "published",
        "accent_color": "#262627",
        "questions": [
            {
                "id": "q-1",
                "type": "short_text",
                "title": "Your name",
                "placeholder": "Jane Doe",
                "required": True,
            },
            {
                "id": "q-2",
                "type": "multiple_choice",
                "title": "Role",
                "required": False,
                "options": [
                    {"id": "opt-1", "label": "Designer"},
                    {"id": "opt-2", "label": "Engineer"},
                ],
            },
        ],
    }


def test_create_and_get_form(client: TestClient):
    create_res = client.post("/api/forms", json=_sample_form_payload())
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["title"] == "User Research Intake"
    assert created["question_count"] == 2
    assert created["response_count"] == 0

    list_res = client.get("/api/forms")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    get_res = client.get(f"/api/forms/{created['id']}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == created["id"]


def test_get_invalid_form_returns_404(client: TestClient):
    res = client.get("/api/forms/does-not-exist")
    assert res.status_code == 404


def test_update_form(client: TestClient):
    created = client.post("/api/forms", json=_sample_form_payload()).json()
    update_res = client.put(
        f"/api/forms/{created['id']}",
        json={
            "title": "Updated Intake Form",
            "description": "Updated desc",
            "questions": [created["questions"][0]],
        },
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["title"] == "Updated Intake Form"
    assert updated["description"] == "Updated desc"
    assert updated["question_count"] == 1


def test_duplicate_form_generates_new_ids(client: TestClient):
    created = client.post("/api/forms", json=_sample_form_payload()).json()
    dup_res = client.post(f"/api/forms/{created['id']}/duplicate")
    assert dup_res.status_code == 201
    duplicated = dup_res.json()

    assert duplicated["id"] != created["id"]
    assert duplicated["title"] == f"Copy of {created['title']}"
    assert duplicated["status"] == "draft"
    assert len(duplicated["questions"]) == 2
    assert duplicated["questions"][0]["id"] != created["questions"][0]["id"]
    assert (
        duplicated["questions"][1]["options"][0]["id"]
        != created["questions"][1]["options"][0]["id"]
    )


def test_response_submission_and_retrieval(client: TestClient):
    created = client.post("/api/forms", json=_sample_form_payload()).json()
    form_id = created["id"]

    submit_res = client.post(
        f"/api/forms/{form_id}/responses",
        json={
            "answers": [
                {"questionId": "q-1", "value": "Alex"},
                {"questionId": "q-2", "value": "opt-2"},
            ]
        },
    )
    assert submit_res.status_code == 201
    saved = submit_res.json()
    assert saved["form_id"] == form_id
    assert len(saved["answers"]) == 2

    list_res = client.get(f"/api/forms/{form_id}/responses")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    single_res = client.get(f"/api/responses/{saved['id']}")
    assert single_res.status_code == 200
    assert single_res.json()["id"] == saved["id"]


def test_response_rejects_invalid_form_or_question_id(client: TestClient):
    bad_form_res = client.post(
        "/api/forms/nonexistent/responses",
        json={"answers": [{"questionId": "q-1", "value": "hi"}]},
    )
    assert bad_form_res.status_code == 404

    created = client.post("/api/forms", json=_sample_form_payload()).json()
    bad_q_res = client.post(
        f"/api/forms/{created['id']}/responses",
        json={"answers": [{"questionId": "q-invalid", "value": "hi"}]},
    )
    assert bad_q_res.status_code == 400


def test_delete_form_cascades_responses(client: TestClient):
    created = client.post("/api/forms", json=_sample_form_payload()).json()
    form_id = created["id"]

    saved = client.post(
        f"/api/forms/{form_id}/responses",
        json={"answers": [{"questionId": "q-1", "value": "Alex"}]},
    ).json()

    del_res = client.delete(f"/api/forms/{form_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/forms/{form_id}").status_code == 404
    assert client.get(f"/api/responses/{saved['id']}").status_code == 404


def test_timestamps_include_utc_timezone(client: TestClient):
    created = client.post("/api/forms", json=_sample_form_payload()).json()
    for field in ("created_at", "updated_at"):
        raw = created[field]
        assert raw.endswith("Z") or raw.endswith("+00:00")
        parsed = datetime.fromisoformat(raw)
        assert parsed.tzinfo == timezone.utc

    saved = client.post(
        f"/api/forms/{created['id']}/responses",
        json={"answers": [{"questionId": "q-1", "value": "Alex"}]},
    ).json()
    raw_sub = saved["submitted_at"]
    assert raw_sub.endswith("Z") or raw_sub.endswith("+00:00")
    assert datetime.fromisoformat(raw_sub).tzinfo == timezone.utc
