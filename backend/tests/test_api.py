from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models.session import SessionModel
from app.services.rate_limit import rate_limiter


@pytest.fixture()
def db_session_factory(tmp_path: Path):
    rate_limiter.reset()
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
    yield TestingSessionLocal
    app.dependency_overrides.clear()
    engine.dispose()


@pytest.fixture()
def client(db_session_factory):
    with TestClient(app) as test_client:
        yield test_client


def _make_client(db_session_factory) -> TestClient:
    return TestClient(app)


def _signup_and_headers(
    client: TestClient,
    name: str = "Creator One",
    email: str = "creator1@example.com",
    password: str = "password123",
) -> tuple[dict[str, str], dict[str, Any]]:
    res = client.post(
        "/api/auth/signup",
        json={"name": name, "email": email, "password": password},
    )
    assert res.status_code == 201
    body = res.json()
    assert "password" not in body["user"]
    assert "password_hash" not in body["user"]
    return {"X-CSRF-Token": body["csrf_token"]}, body["user"]


def _all_eight_questions_payload(status: str = "published") -> dict[str, Any]:
    return {
        "title": "Complete 8-Type Survey",
        "description": "Covers all supported question types",
        "status": status,
        "accent_color": "#262627",
        "questions": [
            {
                "id": "q-short",
                "type": "short_text",
                "title": "Name",
                "placeholder": "Jane Doe",
                "required": True,
            },
            {
                "id": "q-long",
                "type": "long_text",
                "title": "Bio",
                "required": False,
            },
            {
                "id": "q-mc",
                "type": "multiple_choice",
                "title": "Role",
                "required": True,
                "options": [
                    {"id": "opt-mc-1", "label": "Designer"},
                    {"id": "opt-mc-2", "label": "Engineer"},
                ],
            },
            {
                "id": "q-dd",
                "type": "dropdown",
                "title": "Region",
                "required": False,
                "options": [
                    {"id": "opt-dd-1", "label": "APAC"},
                    {"id": "opt-dd-2", "label": "EMEA"},
                ],
            },
            {
                "id": "q-email",
                "type": "email",
                "title": "Email",
                "required": True,
            },
            {
                "id": "q-num",
                "type": "number",
                "title": "Years of experience",
                "required": False,
            },
            {
                "id": "q-yn",
                "type": "yes_no",
                "title": "Available?",
                "required": True,
            },
            {
                "id": "q-rate",
                "type": "rating",
                "title": "Satisfaction",
                "required": True,
                "ratingConfig": {
                    "min": 1,
                    "max": 5,
                    "minLabel": "Low",
                    "maxLabel": "High",
                },
            },
        ],
    }


def _valid_eight_answers() -> list[dict[str, Any]]:
    return [
        {"questionId": "q-short", "value": "Alex"},
        {"questionId": "q-long", "value": "Full-stack developer"},
        {"questionId": "q-mc", "value": "opt-mc-2"},
        {"questionId": "q-dd", "value": "opt-dd-1"},
        {"questionId": "q-email", "value": "alex@example.com"},
        {"questionId": "q-num", "value": 4},
        {"questionId": "q-yn", "value": "Yes"},
        {"questionId": "q-rate", "value": 5},
    ]


def test_create_and_get_form(client: TestClient):
    headers, _ = _signup_and_headers(client)
    create_res = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["title"] == "Complete 8-Type Survey"
    assert created["question_count"] == 8
    assert created["response_count"] == 0

    list_res = client.get("/api/forms")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    get_res = client.get(f"/api/forms/{created['id']}")
    assert get_res.status_code == 200
    assert len(get_res.json()["questions"]) == 8


def test_get_invalid_form_returns_404(client: TestClient):
    _signup_and_headers(client)
    assert client.get("/api/forms/does-not-exist").status_code == 404


def test_update_form(client: TestClient):
    headers, _ = _signup_and_headers(client)
    created = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    ).json()

    update_res = client.put(
        f"/api/forms/{created['id']}",
        json={
            "title": "Updated Survey",
            "description": "Updated desc",
            "questions": [created["questions"][0]],
        },
        headers=headers,
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["title"] == "Updated Survey"
    assert updated["description"] == "Updated desc"
    assert updated["question_count"] == 1


def test_duplicate_form_generates_new_ids(client: TestClient):
    headers, _ = _signup_and_headers(client)
    created = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    ).json()

    dup_res = client.post(
        f"/api/forms/{created['id']}/duplicate", headers=headers
    )
    assert dup_res.status_code == 201
    duplicated = dup_res.json()

    assert duplicated["id"] != created["id"]
    assert duplicated["title"] == f"Copy of {created['title']}"
    assert duplicated["status"] == "draft"
    assert len(duplicated["questions"]) == 8
    assert duplicated["questions"][0]["id"] != created["questions"][0]["id"]
    assert (
        duplicated["questions"][2]["options"][0]["id"]
        != created["questions"][2]["options"][0]["id"]
    )


def test_response_submission_and_retrieval_all_types(client: TestClient):
    headers, _ = _signup_and_headers(client)
    created = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    ).json()
    form_id = created["id"]

    submit_res = client.post(
        f"/api/forms/{form_id}/responses",
        json={"answers": _valid_eight_answers()},
    )
    assert submit_res.status_code == 201
    saved = submit_res.json()
    assert saved["form_id"] == form_id
    assert len(saved["answers"]) == 8

    list_res = client.get(f"/api/forms/{form_id}/responses")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    single_res = client.get(f"/api/responses/{saved['id']}")
    assert single_res.status_code == 200
    assert single_res.json()["id"] == saved["id"]


def test_response_rejects_invalid_form_or_question_id(client: TestClient):
    headers, _ = _signup_and_headers(client)
    assert (
        client.post(
            "/api/forms/nonexistent/responses",
            json={"answers": [{"questionId": "q-1", "value": "hi"}]},
        ).status_code
        == 404
    )

    created = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    ).json()
    assert (
        client.post(
            f"/api/forms/{created['id']}/responses",
            json={"answers": [{"questionId": "q-unrelated", "value": "hi"}]},
        ).status_code
        == 400
    )


def test_public_respondent_rejects_draft_and_invalid_answers(
    db_session_factory,
):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(owner_client)
        draft_form = owner_client.post(
            "/api/forms",
            json=_all_eight_questions_payload(status="draft"),
            headers=headers,
        ).json()

        # Draft form cannot be read or submitted publicly
        assert (
            public_client.get(
                f"/api/public/forms/{draft_form['id']}"
            ).status_code
            == 404
        )
        assert (
            public_client.post(
                f"/api/forms/{draft_form['id']}/responses",
                json={"answers": _valid_eight_answers()},
            ).status_code
            == 403
        )

        # Publish form
        pub_form = owner_client.put(
            f"/api/forms/{draft_form['id']}",
            json={"status": "published"},
            headers=headers,
        ).json()
        form_id = pub_form["id"]

        # Public payload hides private owner/internal metadata
        pub_get = public_client.get(f"/api/public/forms/{form_id}")
        assert pub_get.status_code == 200
        pub_body = pub_get.json()
        assert set(pub_body.keys()) == {
            "id",
            "title",
            "description",
            "questions",
            "theme",
            "welcome_screen",
            "thank_you_screen",
            "logic",
        }

        # Missing required question
        assert (
            public_client.post(
                f"/api/forms/{form_id}/responses", json={"answers": []}
            ).status_code
            == 422
        )

        # Invalid email format
        bad_email = [
            a if a["questionId"] != "q-email" else {"questionId": "q-email", "value": "not-an-email"}
            for a in _valid_eight_answers()
        ]
        assert (
            public_client.post(
                f"/api/forms/{form_id}/responses", json={"answers": bad_email}
            ).status_code
            == 422
        )

        # Invalid number
        bad_num = [
            a if a["questionId"] != "q-num" else {"questionId": "q-num", "value": "abc"}
            for a in _valid_eight_answers()
        ]
        assert (
            public_client.post(
                f"/api/forms/{form_id}/responses", json={"answers": bad_num}
            ).status_code
            == 422
        )

        # Out-of-range rating
        bad_rate = [
            a if a["questionId"] != "q-rate" else {"questionId": "q-rate", "value": 99}
            for a in _valid_eight_answers()
        ]
        assert (
            public_client.post(
                f"/api/forms/{form_id}/responses", json={"answers": bad_rate}
            ).status_code
            == 422
        )

        # Invalid option ID
        bad_opt = [
            a if a["questionId"] != "q-mc" else {"questionId": "q-mc", "value": "opt-fake"}
            for a in _valid_eight_answers()
        ]
        assert (
            public_client.post(
                f"/api/forms/{form_id}/responses", json={"answers": bad_opt}
            ).status_code
            == 422
        )


def test_delete_form_cascades_responses(client: TestClient):
    headers, _ = _signup_and_headers(client)
    created = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    ).json()
    form_id = created["id"]

    saved = client.post(
        f"/api/forms/{form_id}/responses",
        json={"answers": _valid_eight_answers()},
    ).json()

    del_res = client.delete(f"/api/forms/{form_id}", headers=headers)
    assert del_res.status_code == 204
    assert client.get(f"/api/forms/{form_id}").status_code == 404
    assert client.get(f"/api/responses/{saved['id']}").status_code == 404


def test_timestamps_include_utc_timezone(client: TestClient):
    headers, _ = _signup_and_headers(client)
    created = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    ).json()
    for field in ("created_at", "updated_at"):
        assert datetime.fromisoformat(created[field]).tzinfo == timezone.utc

    saved = client.post(
        f"/api/forms/{created['id']}/responses",
        json={"answers": _valid_eight_answers()},
    ).json()
    assert datetime.fromisoformat(saved["submitted_at"]).tzinfo == timezone.utc


def test_signup_login_logout_and_invalid_credentials(db_session_factory):
    with _make_client(db_session_factory) as c:
        headers, user = _signup_and_headers(c)
        assert user["email"] == "creator1@example.com"

        me_res = c.get("/api/auth/me")
        assert me_res.status_code == 200
        assert me_res.json()["user"]["id"] == user["id"]

        assert c.post("/api/auth/logout", headers=headers).status_code == 204
        assert c.get("/api/auth/me").status_code == 401

        assert (
            c.post(
                "/api/auth/login",
                json={"email": "creator1@example.com", "password": "wrong"},
            ).status_code
            == 401
        )

        good_login = c.post(
            "/api/auth/login",
            json={"email": "creator1@example.com", "password": "password123"},
        )
        assert good_login.status_code == 200
        assert "csrf_token" in good_login.json()


def test_expired_and_invalid_sessions_rejected(db_session_factory):
    with _make_client(db_session_factory) as c:
        _signup_and_headers(c)
        assert c.get("/api/auth/me").status_code == 200

        # Force session expiry in DB
        db = db_session_factory()
        try:
            sess = db.query(SessionModel).first()
            assert sess is not None
            sess.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
            db.commit()
        finally:
            db.close()

        assert c.get("/api/auth/me").status_code == 401
        assert c.get("/api/forms").status_code == 401


def test_unauthenticated_and_csrf_protection(client: TestClient):
    assert client.get("/api/forms").status_code == 401
    assert (
        client.post(
            "/api/forms", json=_all_eight_questions_payload()
        ).status_code
        == 401
    )

    headers, _ = _signup_and_headers(client)
    assert (
        client.post(
            "/api/forms", json=_all_eight_questions_payload()
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/forms", json=_all_eight_questions_payload(), headers=headers
        ).status_code
        == 201
    )


def test_cross_user_isolation(db_session_factory):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as other_client,
        _make_client(db_session_factory) as public_client,
    ):
        owner_headers, _ = _signup_and_headers(
            owner_client, "Owner", "owner@example.com", "password123"
        )
        other_headers, _ = _signup_and_headers(
            other_client, "Other", "other@example.com", "password123"
        )

        created = owner_client.post(
            "/api/forms",
            json=_all_eight_questions_payload(),
            headers=owner_headers,
        ).json()
        form_id = created["id"]

        pub_submit = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={"answers": _valid_eight_answers()},
        )
        assert pub_submit.status_code == 201
        response_id = pub_submit.json()["id"]

        assert other_client.get("/api/forms").json() == []
        assert other_client.get(f"/api/forms/{form_id}").status_code == 403
        assert (
            other_client.put(
                f"/api/forms/{form_id}",
                json={"title": "Hacked"},
                headers=other_headers,
            ).status_code
            == 403
        )
        assert (
            other_client.post(
                f"/api/forms/{form_id}/duplicate", headers=other_headers
            ).status_code
            == 403
        )
        assert (
            other_client.delete(
                f"/api/forms/{form_id}", headers=other_headers
            ).status_code
            == 403
        )
        assert (
            other_client.get(f"/api/forms/{form_id}/responses").status_code
            == 403
        )
        assert (
            other_client.get(f"/api/responses/{response_id}").status_code
            == 403
        )


def test_theme_defaults_persistence_validation_and_duplication(
    client: TestClient,
):
    headers, _ = _signup_and_headers(client)

    # Defaults are populated when theme/screens are omitted
    created = client.post(
        "/api/forms", json=_all_eight_questions_payload(), headers=headers
    ).json()
    assert created["theme"]["preset"] == "minimal"
    assert created["theme"]["backgroundColor"] == "#F7F7F7"
    assert created["welcome_screen"]["buttonText"] == "Start"
    assert created["thank_you_screen"]["heading"] == "Thank you!"

    # Invalid theme values rejected (bad hex color, invalid font, javascript URL)
    assert (
        client.put(
            f"/api/forms/{created['id']}",
            json={"theme": {"backgroundColor": "not-a-hex"}},
            headers=headers,
        ).status_code
        == 422
    )
    assert (
        client.put(
            f"/api/forms/{created['id']}",
            json={"theme": {"fontFamily": "comic-sans"}},
            headers=headers,
        ).status_code
        == 422
    )
    assert (
        client.put(
            f"/api/forms/{created['id']}",
            json={"theme": {"backgroundImageUrl": "javascript:alert(1)"}},
            headers=headers,
        ).status_code
        == 422
    )

    # Valid theme + welcome/thank-you update persists and duplicates cleanly
    updated = client.put(
        f"/api/forms/{created['id']}",
        json={
            "theme": {
                "preset": "dark",
                "backgroundColor": "#141416",
                "accentColor": "#3B82F6",
                "textColor": "#FAFAFA",
                "fontFamily": "serif",
                "buttonStyle": "outline",
                "borderRadius": "lg",
                "backgroundGradient": "midnight",
                "backgroundImageUrl": "https://example.com/bg.jpg",
            },
            "welcome_screen": {
                "heading": "Welcome!",
                "description": "Custom intro",
                "buttonText": "Begin",
            },
            "thank_you_screen": {
                "heading": "All done!",
                "description": "Thanks for answering.",
                "buttonText": "Restart",
            },
        },
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["theme"]["preset"] == "dark"
    assert updated.json()["welcome_screen"]["buttonText"] == "Begin"

    dup = client.post(
        f"/api/forms/{created['id']}/duplicate", headers=headers
    )
    assert dup.status_code == 201
    dup_body = dup.json()
    assert dup_body["theme"]["preset"] == "dark"
    assert dup_body["theme"]["accentColor"] == "#3B82F6"
    assert dup_body["welcome_screen"]["heading"] == "Welcome!"
    assert dup_body["thank_you_screen"]["heading"] == "All done!"


def test_logic_validation_duplication_and_conditional_submission(
    db_session_factory,
):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(owner_client)

        questions = [
            {"id": "q1", "type": "yes_no", "title": "Developer?", "required": True},
            {
                "id": "q2",
                "type": "multiple_choice",
                "title": "Stack?",
                "required": True,
                "options": [
                    {"id": "opt-fe", "label": "Frontend"},
                    {"id": "opt-be", "label": "Backend"},
                ],
            },
            {"id": "q3", "type": "short_text", "title": "Notes", "required": False},
        ]

        # Invalid logic: unknown question reference -> 422
        assert (
            owner_client.post(
                "/api/forms",
                json={
                    "title": "Logic Form",
                    "status": "published",
                    "questions": questions,
                    "logic": [
                        {
                            "id": "r1",
                            "combinator": "AND",
                            "action": "show",
                            "targetQuestionId": "q-missing",
                            "conditions": [
                                {
                                    "id": "c1",
                                    "sourceQuestionId": "q1",
                                    "operator": "equals",
                                    "value": "Yes",
                                }
                            ],
                        }
                    ],
                },
                headers=headers,
            ).status_code
            == 422
        )

        # Invalid logic: circular / forward visibility dependency -> 422
        assert (
            owner_client.post(
                "/api/forms",
                json={
                    "title": "Logic Form",
                    "status": "published",
                    "questions": questions,
                    "logic": [
                        {
                            "id": "r1",
                            "combinator": "AND",
                            "action": "show",
                            "targetQuestionId": "q1",
                            "conditions": [
                                {
                                    "id": "c1",
                                    "sourceQuestionId": "q2",
                                    "operator": "is_answered",
                                }
                            ],
                        }
                    ],
                },
                headers=headers,
            ).status_code
            == 422
        )

        # Valid logic: show q2 only when q1 == Yes
        created = owner_client.post(
            "/api/forms",
            json={
                "title": "Logic Form",
                "status": "published",
                "questions": questions,
                "logic": [
                    {
                        "id": "r-show-q2",
                        "combinator": "AND",
                        "action": "show",
                        "targetQuestionId": "q2",
                        "conditions": [
                            {
                                "id": "c1",
                                "sourceQuestionId": "q1",
                                "operator": "equals",
                                "value": "Yes",
                            }
                        ],
                    }
                ],
            },
            headers=headers,
        )
        assert created.status_code == 201
        form_id = created.json()["id"]

        # When q1 == No, q2 is hidden so required=True on q2 is NOT enforced,
        # and any stale answer for q2 is stripped before persistence!
        sub_no = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": [
                    {"questionId": "q1", "value": "No"},
                    {"questionId": "q2", "value": "opt-fe"},
                    {"questionId": "q3", "value": "Not a dev"},
                ]
            },
        )
        assert sub_no.status_code == 201
        saved_q_ids = [a["questionId"] for a in sub_no.json()["answers"]]
        assert saved_q_ids == ["q1", "q3"]

        # When q1 == Yes, q2 is visible and required -> omitting q2 returns 422
        sub_yes_missing = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={"answers": [{"questionId": "q1", "value": "Yes"}]},
        )
        assert sub_yes_missing.status_code == 422

        # Duplicate form remaps logic source/target IDs to the new question IDs
        dup = owner_client.post(
            f"/api/forms/{form_id}/duplicate", headers=headers
        ).json()
        new_q_ids = [q["id"] for q in dup["questions"]]
        assert dup["logic"][0]["targetQuestionId"] == new_q_ids[1]
        assert (
            dup["logic"][0]["conditions"][0]["sourceQuestionId"] == new_q_ids[0]
        )


def test_csv_export_escaping_unicode_filtering_and_auth(db_session_factory):
    import csv
    import io

    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as other_client,
        _make_client(db_session_factory) as anon_client,
        _make_client(db_session_factory) as public_client,
    ):
        owner_headers, _ = _signup_and_headers(
            owner_client, "Owner", "csvowner@example.com", "password123"
        )
        _signup_and_headers(
            other_client, "Other", "csvother@example.com", "password123"
        )

        created = owner_client.post(
            "/api/forms",
            json=_all_eight_questions_payload(),
            headers=owner_headers,
        ).json()
        form_id = created["id"]

        # Empty export returns header-only CSV
        empty_res = owner_client.get(f"/api/forms/{form_id}/responses/export")
        assert empty_res.status_code == 200
        assert empty_res.headers["content-type"].startswith("text/csv")

        # Submit response with commas, quotes, newlines, Unicode, and formula prefix
        tricky_answers = [
            {"questionId": "q-short", "value": 'Alex, "Dev"'},
            {"questionId": "q-long", "value": "Line 1\nLine 2 日本語 🎉"},
            {"questionId": "q-mc", "value": "opt-mc-2"},
            {"questionId": "q-email", "value": "alex@example.com"},
            {"questionId": "q-yn", "value": "Yes"},
            {"questionId": "q-rate", "value": 5},
        ]
        assert (
            public_client.post(
                f"/api/forms/{form_id}/responses",
                json={"answers": tricky_answers},
            ).status_code
            == 201
        )

        # Unauthenticated & cross-user exports rejected
        assert (
            anon_client.get(
                f"/api/forms/{form_id}/responses/export"
            ).status_code
            == 401
        )
        assert (
            other_client.get(
                f"/api/forms/{form_id}/responses/export"
            ).status_code
            == 403
        )

        # Owner exports all
        export_res = owner_client.get(f"/api/forms/{form_id}/responses/export")
        assert export_res.status_code == 200
        text = export_res.content.decode("utf-8-sig")
        rows = list(csv.reader(io.StringIO(text)))
        assert len(rows) == 2
        assert rows[0][:4] == [
            "Response ID",
            "Version",
            "Submitted At (UTC)",
            "Duration (seconds)",
        ]
        assert rows[1][4] == 'Alex, "Dev"'
        assert rows[1][5] == "Line 1\nLine 2 日本語 🎉"
        assert rows[1][6] == "Engineer"  # option label resolved
        assert rows[1][7] == ""  # unanswered optional dropdown

        # Filtered export matching search query vs non-matching search
        filtered_hit = owner_client.get(
            f"/api/forms/{form_id}/responses/export?search=日本語"
        )
        assert len(list(csv.reader(io.StringIO(filtered_hit.content.decode("utf-8-sig"))))) == 2

        filtered_miss = owner_client.get(
            f"/api/forms/{form_id}/responses/export?search=does-not-match"
        )
        assert len(list(csv.reader(io.StringIO(filtered_miss.content.decode("utf-8-sig"))))) == 1


def test_completion_duration_and_duplicate_submission_protection(
    db_session_factory,
):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(owner_client)
        created = owner_client.post(
            "/api/forms",
            json=_all_eight_questions_payload(),
            headers=headers,
        ).json()
        form_id = created["id"]

        started = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        res1 = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": _valid_eight_answers(),
                "started_at": started,
                "idempotency_key": "attempt-123",
            },
        )
        assert res1.status_code == 201
        assert res1.json()["duration_seconds"] is not None
        assert res1.json()["duration_seconds"] >= 14

        # Duplicate idempotency_key rejected with 409
        res_dup = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": _valid_eight_answers(),
                "started_at": started,
                "idempotency_key": "attempt-123",
            },
        )
        assert res_dup.status_code == 409


def test_security_headers_payload_limit_and_rate_limiting(
    db_session_factory,
):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        # Security headers present on responses
        health = public_client.get("/health")
        assert health.headers["X-Content-Type-Options"] == "nosniff"
        assert health.headers["X-Frame-Options"] == "DENY"
        assert "Referrer-Policy" in health.headers

        # Oversized payload (>1MB) rejected with 413
        oversized = "x" * (1_048_576 + 100)
        big_res = public_client.post(
            "/api/auth/login",
            content=oversized,
            headers={"Content-Type": "application/json"},
        )
        assert big_res.status_code == 413

        # Create a form for submission rate-limit check
        headers, _ = _signup_and_headers(owner_client)
        form_id = owner_client.post(
            "/api/forms",
            json=_all_eight_questions_payload(),
            headers=headers,
        ).json()["id"]

        # Repeated public submissions (>20 in 60s) hit 429
        for _ in range(20):
            r = public_client.post(
                f"/api/forms/{form_id}/responses",
                json={"answers": _valid_eight_answers()},
            )
            assert r.status_code == 201

        rate_limited_sub = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={"answers": _valid_eight_answers()},
        )
        assert rate_limited_sub.status_code == 429

        # Repeated login attempts (>10 in 60s) hit 429
        rate_limiter.reset()
        for _ in range(10):
            r = public_client.post(
                "/api/auth/login",
                json={"email": "creator1@example.com", "password": "wrong"},
            )
            assert r.status_code == 401

        rate_limited_login = public_client.post(
            "/api/auth/login",
            json={"email": "creator1@example.com", "password": "wrong"},
        )
        assert rate_limited_login.status_code == 429


def test_change_password_and_session_invalidation(db_session_factory):
    with (
        _make_client(db_session_factory) as session1,
        _make_client(db_session_factory) as session2,
        _make_client(db_session_factory) as anon,
    ):
        # Unauthenticated change-password rejected
        assert (
            anon.post(
                "/api/auth/change-password",
                json={
                    "current_password": "password123",
                    "new_password": "newpassword456",
                },
            ).status_code
            == 401
        )

        headers1, _ = _signup_and_headers(
            session1, "Pw User", "pwuser@example.com", "password123"
        )
        # Second active session for same user
        login2 = session2.post(
            "/api/auth/login",
            json={"email": "pwuser@example.com", "password": "password123"},
        )
        assert login2.status_code == 200
        assert session2.get("/api/auth/me").status_code == 200

        # Incorrect current password rejected
        assert (
            session1.post(
                "/api/auth/change-password",
                json={
                    "current_password": "wrongpassword",
                    "new_password": "newpassword456",
                },
                headers=headers1,
            ).status_code
            == 400
        )

        # Too-short new password rejected
        assert (
            session1.post(
                "/api/auth/change-password",
                json={
                    "current_password": "password123",
                    "new_password": "short",
                },
                headers=headers1,
            ).status_code
            == 422
        )

        # Successful password change invalidates session2 and rotates session1
        ok = session1.post(
            "/api/auth/change-password",
            json={
                "current_password": "password123",
                "new_password": "newpassword456",
            },
            headers=headers1,
        )
        assert ok.status_code == 200
        assert "password_hash" not in ok.json()["user"]
        assert session2.get("/api/auth/me").status_code == 401
        assert session1.get("/api/auth/me").status_code == 200

        # Old password fails, new password succeeds
        assert (
            anon.post(
                "/api/auth/login",
                json={"email": "pwuser@example.com", "password": "password123"},
            ).status_code
            == 401
        )
        assert (
            anon.post(
                "/api/auth/login",
                json={
                    "email": "pwuser@example.com",
                    "password": "newpassword456",
                },
            ).status_code
            == 200
        )


def test_welcome_and_thankyou_screen_toggles(client: TestClient):
    headers, _ = _signup_and_headers(client)
    created = client.post(
        "/api/forms",
        json={
            **_all_eight_questions_payload(status="published"),
            "welcome_screen": {
                "enabled": False,
                "heading": "Hidden welcome",
                "buttonText": "Go",
            },
            "thank_you_screen": {
                "enabled": False,
                "heading": "Hidden TY",
                "buttonText": "Done",
            },
        },
        headers=headers,
    )
    assert created.status_code == 201
    form_id = created.json()["id"]
    assert created.json()["welcome_screen"]["enabled"] is False
    assert created.json()["thank_you_screen"]["enabled"] is False

    pub = client.get(f"/api/public/forms/{form_id}").json()
    assert pub["welcome_screen"]["enabled"] is False
    assert pub["thank_you_screen"]["enabled"] is False

    dup = client.post(
        f"/api/forms/{form_id}/duplicate", headers=headers
    ).json()
    assert dup["welcome_screen"]["enabled"] is False
    assert dup["thank_you_screen"]["enabled"] is False


def test_publishing_snapshot_workflow_and_events(db_session_factory):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as other_client,
        _make_client(db_session_factory) as public_client,
    ):
        owner_headers, _ = _signup_and_headers(
            owner_client, "Owner", "pubowner@example.com", "password123"
        )
        other_headers, _ = _signup_and_headers(
            other_client, "Other", "pubother@example.com", "password123"
        )

        # 1. Create draft -> not publicly accessible
        draft = owner_client.post(
            "/api/forms",
            json={
                "title": "v1 Live Title",
                "status": "draft",
                "questions": [
                    {
                        "id": "q1",
                        "type": "short_text",
                        "title": "Name",
                        "required": True,
                    }
                ],
            },
            headers=owner_headers,
        ).json()
        form_id = draft["id"]
        assert (
            public_client.get(f"/api/public/forms/{form_id}").status_code
            == 404
        )

        # 2. Cross-user publish rejected
        assert (
            other_client.post(
                f"/api/forms/{form_id}/publish", headers=other_headers
            ).status_code
            == 403
        )

        # 3. Publish draft -> live snapshot active
        pub = owner_client.post(
            f"/api/forms/{form_id}/publish", headers=owner_headers
        )
        assert pub.status_code == 200
        assert pub.json()["status"] == "published"
        assert pub.json()["has_unpublished_changes"] is False

        # Track view & start events
        assert (
            public_client.post(
                f"/api/public/forms/{form_id}/events",
                json={"event": "view"},
            ).status_code
            == 204
        )
        assert (
            public_client.post(
                f"/api/public/forms/{form_id}/events",
                json={"event": "start"},
            ).status_code
            == 204
        )

        # 4. Edit published form -> changes pending, live snapshot remains v1
        edited = owner_client.put(
            f"/api/forms/{form_id}",
            json={
                "title": "v2 Unpublished Title",
                "questions": [
                    {
                        "id": "q1",
                        "type": "short_text",
                        "title": "Name",
                        "required": True,
                    },
                    {
                        "id": "q2",
                        "type": "short_text",
                        "title": "Unpublished Required Q2",
                        "required": True,
                    },
                ],
            },
            headers=owner_headers,
        )
        assert edited.status_code == 200
        assert edited.json()["has_unpublished_changes"] is True

        live_pub = public_client.get(f"/api/public/forms/{form_id}").json()
        assert live_pub["title"] == "v1 Live Title"
        assert len(live_pub["questions"]) == 1

        # Public submission validates against v1 snapshot (q2 not required yet)
        sub1 = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={"answers": [{"questionId": "q1", "value": "Alice"}]},
        )
        assert sub1.status_code == 201

        # 5. Publish pending changes -> v2 goes live
        pub2 = owner_client.post(
            f"/api/forms/{form_id}/publish", headers=owner_headers
        )
        assert pub2.status_code == 200
        assert pub2.json()["has_unpublished_changes"] is False
        assert pub2.json()["view_count"] == 1
        assert pub2.json()["start_count"] == 1

        live_pub2 = public_client.get(f"/api/public/forms/{form_id}").json()
        assert live_pub2["title"] == "v2 Unpublished Title"
        assert len(live_pub2["questions"]) == 2

        # 6. Unpublish -> public access rejected, existing responses preserved
        unpub = owner_client.post(
            f"/api/forms/{form_id}/unpublish", headers=owner_headers
        )
        assert unpub.status_code == 200
        assert unpub.json()["status"] == "unpublished"
        assert (
            public_client.get(f"/api/public/forms/{form_id}").status_code
            == 404
        )
        assert (
            public_client.post(
                f"/api/forms/{form_id}/responses",
                json={
                    "answers": [
                        {"questionId": "q1", "value": "Bob"},
                        {"questionId": "q2", "value": "Test"},
                    ]
                },
            ).status_code
            == 403
        )
        preserved = owner_client.get(f"/api/forms/{form_id}/responses")
        assert preserved.status_code == 200
        assert len(preserved.json()) == 1

        # 7. Republish -> form becomes live again
        repub = owner_client.post(
            f"/api/forms/{form_id}/publish", headers=owner_headers
        )
        assert repub.status_code == 200
        assert repub.json()["status"] == "published"
        assert (
            public_client.get(f"/api/public/forms/{form_id}").status_code
            == 200
        )


def test_immutable_published_versions_and_historical_csv(db_session_factory):
    import csv
    import io

    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "Ver Owner", "verowner@example.com", "password123"
        )

        # v1: 4 questions
        v1_form = owner_client.post(
            "/api/forms",
            json={
                "title": "Versioned Form",
                "status": "published",
                "questions": [
                    {"id": "q1", "type": "short_text", "title": "Name", "required": True},
                    {"id": "q2", "type": "short_text", "title": "Original Q2 Wording", "required": True},
                    {
                        "id": "q3",
                        "type": "multiple_choice",
                        "title": "Plan",
                        "required": True,
                        "options": [
                            {"id": "opt-a", "label": "Alpha"},
                            {"id": "opt-b", "label": "Beta"},
                        ],
                    },
                    {"id": "q4", "type": "short_text", "title": "Deleted Later Q4", "required": False},
                ],
            },
            headers=headers,
        ).json()
        form_id = v1_form["id"]
        v1_id = v1_form["published_version_id"]
        assert v1_id is not None

        # Submit response r1 against v1
        r1 = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": [
                    {"questionId": "q1", "value": "User One"},
                    {"questionId": "q2", "value": "Old answer"},
                    {"questionId": "q3", "value": "opt-a"},
                    {"questionId": "q4", "value": "Q4 answer"},
                ]
            },
        ).json()
        assert r1["version_id"] == v1_id
        assert r1["version_number"] == 1

        # Edit form: change q2 wording, delete q4, rename opt-a -> "Alpha Renamed", publish v2
        owner_client.put(
            f"/api/forms/{form_id}",
            json={
                "questions": [
                    {"id": "q1", "type": "short_text", "title": "Name", "required": True},
                    {"id": "q2", "type": "short_text", "title": "Updated Q2 Wording", "required": True},
                    {
                        "id": "q3",
                        "type": "multiple_choice",
                        "title": "Plan",
                        "required": True,
                        "options": [
                            {"id": "opt-a", "label": "Alpha Renamed"},
                            {"id": "opt-b", "label": "Beta"},
                        ],
                    },
                ]
            },
            headers=headers,
        )
        v2_form = owner_client.post(
            f"/api/forms/{form_id}/publish", headers=headers
        ).json()
        v2_id = v2_form["published_version_id"]
        assert v2_id != v1_id

        # Submit response r2 against v2
        r2 = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": [
                    {"questionId": "q1", "value": "User Two"},
                    {"questionId": "q2", "value": "New answer"},
                    {"questionId": "q3", "value": "opt-a"},
                ]
            },
        ).json()
        assert r2["version_id"] == v2_id
        assert r2["version_number"] == 2

        # Historical r1 still carries v1 question titles, q4, and "Alpha" option label
        r1_fetched = owner_client.get(f"/api/responses/{r1['id']}").json()
        assert r1_fetched["version_number"] == 1
        assert [q["id"] for q in r1_fetched["version_questions"]] == [
            "q1",
            "q2",
            "q3",
            "q4",
        ]
        assert r1_fetched["version_questions"][1]["title"] == "Original Q2 Wording"
        assert r1_fetched["version_questions"][2]["options"][0]["label"] == "Alpha"

        # CSV export preserves both v1 ("Alpha", "Q4 answer") and v2 ("Alpha Renamed")
        csv_res = owner_client.get(f"/api/forms/{form_id}/responses/export")
        assert csv_res.status_code == 200
        rows = list(csv.reader(io.StringIO(csv_res.content.decode("utf-8-sig"))))
        assert len(rows) == 3
        assert "Deleted Later Q4" in rows[0]
        by_id = {row[0]: row for row in rows[1:]}
        assert by_id[r1["id"]][1] == "v1"
        assert "Alpha" in by_id[r1["id"]]
        assert "Q4 answer" in by_id[r1["id"]]
        assert by_id[r2["id"]][1] == "v2"
        assert "Alpha Renamed" in by_id[r2["id"]]


def test_event_deduplication_and_unpublished_rejection(db_session_factory):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "Evt Owner", "evtowner@example.com", "password123"
        )
        draft = owner_client.post(
            "/api/forms",
            json={"title": "Event Form", "status": "draft", "questions": []},
            headers=headers,
        ).json()
        form_id = draft["id"]

        # Draft form rejects public events
        assert (
            public_client.post(
                f"/api/public/forms/{form_id}/events",
                json={"event": "view", "visit_id": "visit-1"},
            ).status_code
            == 404
        )

        owner_client.post(f"/api/forms/{form_id}/publish", headers=headers)

        # Repeated view/start with same visit_id only count once
        for _ in range(3):
            assert (
                public_client.post(
                    f"/api/public/forms/{form_id}/events",
                    json={"event": "view", "visit_id": "visit-1"},
                ).status_code
                == 204
            )
            assert (
                public_client.post(
                    f"/api/public/forms/{form_id}/events",
                    json={"event": "start", "visit_id": "visit-1"},
                ).status_code
                == 204
            )

        # New visit_id increments again
        assert (
            public_client.post(
                f"/api/public/forms/{form_id}/events",
                json={"event": "view", "visit_id": "visit-2"},
            ).status_code
            == 204
        )

        form_state = owner_client.get(f"/api/forms/{form_id}").json()
        assert form_state["view_count"] == 2
        assert form_state["start_count"] == 1

        # Unpublishing stops future events
        owner_client.post(f"/api/forms/{form_id}/unpublish", headers=headers)
        assert (
            public_client.post(
                f"/api/public/forms/{form_id}/events",
                json={"event": "view", "visit_id": "visit-3"},
            ).status_code
            == 404
        )


def test_response_preserves_version_logic_across_publications(db_session_factory) -> None:
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "Logic Owner", "logicowner@example.com", "password123"
        )
        v1_questions = [
            {"id": "q1", "type": "yes_no", "title": "Show q2?", "required": True},
            {"id": "q2", "type": "short_text", "title": "Details", "required": False},
        ]
        v1_logic = [
            {
                "id": "rule-1",
                "action": "show",
                "targetQuestionId": "q2",
                "combinator": "AND",
                "conditions": [
                    {
                        "id": "cond-1",
                        "sourceQuestionId": "q1",
                        "operator": "equals",
                        "value": "Yes",
                    }
                ],
            }
        ]
        form = owner_client.post(
            "/api/forms",
            json={
                "title": "Versioned Logic Form",
                "status": "draft",
                "questions": v1_questions,
                "logic": v1_logic,
            },
            headers=headers,
        ).json()
        form_id = form["id"]
        owner_client.post(f"/api/forms/{form_id}/publish", headers=headers)

        r1 = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={"answers": [{"questionId": "q1", "value": "No"}]},
        ).json()

        # Remove logic in v2 and publish
        owner_client.put(
            f"/api/forms/{form_id}",
            json={"logic": []},
            headers=headers,
        )
        owner_client.post(f"/api/forms/{form_id}/publish", headers=headers)

        r1_fetched = owner_client.get(f"/api/responses/{r1['id']}").json()
        assert len(r1_fetched["version_logic"]) == 1
        assert r1_fetched["version_logic"][0]["targetQuestionId"] == "q2"


def test_required_dependent_questions_respect_conditional_logic_and_published_version(
    db_session_factory,
) -> None:
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "Car Owner", "carowner@example.com", "password123"
        )
        questions = [
            {
                "id": "q-own",
                "type": "yes_no",
                "title": "Do you own a car?",
                "required": True,
            },
            {
                "id": "q-brand",
                "type": "multiple_choice",
                "title": "Which car do you own?",
                "required": True,
                "options": [
                    {"id": "opt-toyota", "label": "Toyota"},
                    {"id": "opt-honda", "label": "Honda"},
                    {"id": "opt-hyundai", "label": "Hyundai"},
                ],
            },
            {
                "id": "q-years",
                "type": "number",
                "title": "Years owned?",
                "required": True,
            },
        ]
        logic = [
            {
                "id": "r-brand",
                "combinator": "AND",
                "action": "show",
                "targetQuestionId": "q-brand",
                "conditions": [
                    {
                        "id": "c-own",
                        "sourceQuestionId": "q-own",
                        "operator": "equals",
                        "value": "Yes",
                    }
                ],
            },
            {
                "id": "r-years",
                "combinator": "AND",
                "action": "show",
                "targetQuestionId": "q-years",
                "conditions": [
                    {
                        "id": "c-brand",
                        "sourceQuestionId": "q-brand",
                        "operator": "is_answered",
                    }
                ],
            },
        ]
        form = owner_client.post(
            "/api/forms",
            json={
                "title": "Car Survey",
                "status": "draft",
                "questions": questions,
                "logic": logic,
            },
            headers=headers,
        ).json()
        form_id = form["id"]
        owner_client.post(f"/api/forms/{form_id}/publish", headers=headers)

        # 1. Selecting "No" skips hidden required questions q-brand & q-years
        #    and strips any stale answers sent for hidden questions.
        res_no = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": [
                    {"questionId": "q-own", "value": "No"},
                    {"questionId": "q-brand", "value": "opt-toyota"},
                    {"questionId": "q-years", "value": 3},
                ]
            },
        )
        assert res_no.status_code == 201
        assert res_no.json()["answers"] == [{"questionId": "q-own", "value": "No"}]

        # 2. Selecting "Yes" requires q-brand (422 if missing)
        res_yes_missing = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={"answers": [{"questionId": "q-own", "value": "Yes"}]},
        )
        assert res_yes_missing.status_code == 422

        # 3. Selecting "Yes" + "Toyota" + 4 succeeds
        res_yes_ok = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": [
                    {"questionId": "q-own", "value": "Yes"},
                    {"questionId": "q-brand", "value": "opt-toyota"},
                    {"questionId": "q-years", "value": 4},
                ]
            },
        )
        assert res_yes_ok.status_code == 201
        assert len(res_yes_ok.json()["answers"]) == 3

        # 4. Removing logic in draft without republishing keeps live published snapshot logic intact
        owner_client.put(
            f"/api/forms/{form_id}",
            json={"logic": []},
            headers=headers,
        )
        res_still_published_v1 = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={"answers": [{"questionId": "q-own", "value": "No"}]},
        )
        assert res_still_published_v1.status_code == 201


def test_component_design_settings_persist_validate_duplicate_and_publish(
    db_session_factory,
) -> None:
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "Designer", "designer@example.com", "password123"
        )
        form = owner_client.post(
            "/api/forms",
            json={
                "title": "Styled Form",
                "status": "draft",
                "questions": [
                    {"id": "q1", "type": "short_text", "title": "Name", "required": True},
                    {"id": "q2", "type": "rating", "title": "Score", "required": False},
                ],
                "theme": {
                    "preset": "colorful",
                    "backgroundColor": "#FFF7ED",
                    "accentColor": "#EA580C",
                    "textColor": "#292524",
                    "componentPreset": "glass",
                    "componentStyles": {
                        "short_text": {
                            "variant": "filled",
                            "backgroundColor": "#FFFFFF",
                            "backgroundOpacity": 80,
                            "borderWidth": 2,
                            "size": "lg",
                        },
                        "rating": {
                            "variant": "outline",
                            "shape": "circle",
                            "spacing": "spacious",
                            "selectedStyle": "solid",
                        },
                    },
                },
            },
            headers=headers,
        )
        assert form.status_code == 201
        form_data = form.json()
        form_id = form_data["id"]
        assert form_data["theme"]["componentPreset"] == "glass"
        assert form_data["theme"]["componentStyles"]["short_text"]["variant"] == "filled"
        assert form_data["theme"]["componentStyles"]["rating"]["shape"] == "circle"

        # Invalid hex color or opacity > 100 should be rejected
        bad_update = owner_client.put(
            f"/api/forms/{form_id}",
            json={
                "theme": {
                    **form_data["theme"],
                    "componentStyles": {
                        "short_text": {"backgroundOpacity": 150}
                    },
                }
            },
            headers=headers,
        )
        assert bad_update.status_code == 422

        # Duplicate preserves component design settings
        dup = owner_client.post(
            f"/api/forms/{form_id}/duplicate", headers=headers
        )
        assert dup.status_code == 201
        assert dup.json()["theme"]["componentPreset"] == "glass"
        assert dup.json()["theme"]["componentStyles"]["rating"]["shape"] == "circle"

        # Publish & verify public endpoint returns component design settings
        owner_client.post(f"/api/forms/{form_id}/publish", headers=headers)
        pub = public_client.get(f"/api/public/forms/{form_id}")
        assert pub.status_code == 200
        assert pub.json()["theme"]["componentPreset"] == "glass"
        assert pub.json()["theme"]["componentStyles"]["short_text"]["size"] == "lg"


def test_page_overrides_persist_remap_on_duplication_and_publish(
    db_session_factory,
) -> None:
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "Scope Owner", "scope@example.com", "password123"
        )
        form = owner_client.post(
            "/api/forms",
            json={
                "title": "Scoped Theme Form",
                "status": "draft",
                "questions": [
                    {"id": "q-orig", "type": "short_text", "title": "Name", "required": True}
                ],
                "theme": {
                    "preset": "minimal",
                    "backgroundColor": "#F7F7F7",
                    "accentColor": "#262627",
                    "textColor": "#262627",
                    "pageOverrides": {
                        "welcome": {"backgroundColor": "#EEF2FF"},
                        "q-orig": {"fontFamily": "serif", "layoutSpacing": "spacious"},
                    },
                },
            },
            headers=headers,
        )
        assert form.status_code == 201
        form_id = form.json()["id"]
        assert form.json()["theme"]["pageOverrides"]["q-orig"]["fontFamily"] == "serif"

        # Duplicate remaps question ID in pageOverrides
        dup = owner_client.post(f"/api/forms/{form_id}/duplicate", headers=headers)
        assert dup.status_code == 201
        dup_data = dup.json()
        new_q_id = dup_data["questions"][0]["id"]
        assert new_q_id != "q-orig"
        assert dup_data["theme"]["pageOverrides"]["welcome"]["backgroundColor"] == "#EEF2FF"
        assert dup_data["theme"]["pageOverrides"][new_q_id]["fontFamily"] == "serif"

        # Publish & verify public snapshot preserves pageOverrides
        owner_client.post(f"/api/forms/{form_id}/publish", headers=headers)
        pub = public_client.get(f"/api/public/forms/{form_id}")
        assert pub.status_code == 200
        assert pub.json()["theme"]["pageOverrides"]["q-orig"]["layoutSpacing"] == "spacious"


def test_thank_you_card_design_persists_validates_duplicates_and_publishes(
    db_session_factory,
) -> None:
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "TY Designer", "tydesigner@example.com", "password123"
        )
        form = owner_client.post(
            "/api/forms",
            json={
                "title": "TY Card Form",
                "status": "draft",
                "questions": [
                    {"id": "q1", "type": "short_text", "title": "Name", "required": False}
                ],
                "thank_you_screen": {
                    "enabled": True,
                    "heading": "All done!",
                    "description": "Thanks for sharing.",
                    "buttonText": "Start over",
                    "card": {
                        "backgroundColor": "#18181B",
                        "backgroundOpacity": 90,
                        "borderColor": "#3F3F46",
                        "borderWidth": 2,
                        "borderRadius": "lg",
                        "shadow": "md",
                        "width": "wide",
                        "padding": "spacious",
                        "iconVariant": "checkmark",
                        "iconColor": "#4ADE80",
                        "headingColor": "#FAFAFA",
                        "descriptionColor": "#A1A1AA",
                        "buttonStyle": "outline",
                        "buttonColor": "#4ADE80",
                    },
                },
            },
            headers=headers,
        )
        assert form.status_code == 201
        form_id = form.json()["id"]
        assert form.json()["thank_you_screen"]["card"]["width"] == "wide"
        assert form.json()["thank_you_screen"]["card"]["iconVariant"] == "checkmark"

        # Invalid hex color in card should be rejected
        bad = owner_client.put(
            f"/api/forms/{form_id}",
            json={
                "thank_you_screen": {
                    "enabled": True,
                    "heading": "All done!",
                    "buttonText": "Start over",
                    "card": {"backgroundColor": "not-a-color"},
                }
            },
            headers=headers,
        )
        assert bad.status_code == 422

        # Duplicate preserves thank_you_screen.card
        dup = owner_client.post(f"/api/forms/{form_id}/duplicate", headers=headers)
        assert dup.status_code == 201
        assert dup.json()["thank_you_screen"]["card"]["buttonStyle"] == "outline"

        # Publish & verify public endpoint returns thank_you_screen.card
        owner_client.post(f"/api/forms/{form_id}/publish", headers=headers)
        pub = public_client.get(f"/api/public/forms/{form_id}")
        assert pub.status_code == 200
        assert pub.json()["thank_you_screen"]["card"]["backgroundOpacity"] == 90
        assert pub.json()["thank_you_screen"]["card"]["headingColor"] == "#FAFAFA"


def test_page_layout_persists_duplicates_publishes_and_validates_multi_page_responses(
    db_session_factory,
):
    with (
        _make_client(db_session_factory) as owner_client,
        _make_client(db_session_factory) as public_client,
    ):
        headers, _ = _signup_and_headers(
            owner_client, "Layout Owner", "layout@example.com", "password123"
        )

        # 1. Create a form with custom page grouping + pageOverrides + conditional logic
        created = owner_client.post(
            "/api/forms",
            json={
                "title": "Multi-page Survey",
                "status": "draft",
                "questions": [
                    {
                        "id": "q1",
                        "type": "yes_no",
                        "title": "Have feedback?",
                        "required": True,
                    },
                    {
                        "id": "q2",
                        "type": "short_text",
                        "title": "Share feedback",
                        "required": True,
                    },
                    {
                        "id": "q3",
                        "type": "email",
                        "title": "Contact email",
                        "required": False,
                    },
                ],
                "logic": [
                    {
                        "id": "rule-1",
                        "targetQuestionId": "q2",
                        "action": "show",
                        "combinator": "AND",
                        "conditions": [
                            {
                                "id": "cond-1",
                                "sourceQuestionId": "q1",
                                "operator": "equals",
                                "value": "Yes",
                            }
                        ],
                    }
                ],
                "theme": {
                    "preset": "minimal",
                    "pageLayout": {
                        "mode": "custom",
                        "pages": [
                            {
                                "id": "page-intro",
                                "title": "Intro",
                                "questionIds": ["q1", "q2"],
                            },
                            {
                                "id": "page-contact",
                                "title": "Contact",
                                "questionIds": ["q3"],
                            },
                        ],
                    },
                    "pageOverrides": {
                        "page-intro": {"backgroundColor": "#F0F9FF"},
                    },
                },
            },
            headers=headers,
        )
        assert created.status_code == 201
        form_data = created.json()
        form_id = form_data["id"]
        assert form_data["theme"]["pageLayout"]["mode"] == "custom"
        assert len(form_data["theme"]["pageLayout"]["pages"]) == 2
        assert (
            form_data["theme"]["pageOverrides"]["page-intro"]["backgroundColor"]
            == "#F0F9FF"
        )

        # 2. Duplicate remaps both question IDs and page IDs & pageOverrides keys
        dup = owner_client.post(f"/api/forms/{form_id}/duplicate", headers=headers)
        assert dup.status_code == 201
        dup_data = dup.json()
        dup_q_ids = [q["id"] for q in dup_data["questions"]]
        dup_pages = dup_data["theme"]["pageLayout"]["pages"]
        assert len(dup_pages) == 2
        assert dup_pages[0]["id"] != "page-intro"
        assert dup_pages[0]["questionIds"] == dup_q_ids[:2]
        assert dup_pages[1]["questionIds"] == dup_q_ids[2:]
        assert dup_pages[0]["id"] in dup_data["theme"]["pageOverrides"]
        assert "page-intro" not in dup_data["theme"]["pageOverrides"]

        # 3. Publish original form & verify public endpoint returns pageLayout
        pub_resp = owner_client.post(
            f"/api/forms/{form_id}/publish", headers=headers
        )
        assert pub_resp.status_code == 200
        pub_form = public_client.get(f"/api/public/forms/{form_id}").json()
        assert pub_form["theme"]["pageLayout"]["mode"] == "custom"
        assert pub_form["theme"]["pageLayout"]["pages"][0]["questionIds"] == [
            "q1",
            "q2",
        ]

        # 4. Submitting "No" for q1 skips hidden required q2 cleanly
        sub = public_client.post(
            f"/api/forms/{form_id}/responses",
            json={
                "answers": [
                    {"questionId": "q1", "value": "No"},
                    {"questionId": "q3", "value": "user@example.com"},
                ]
            },
        )
        assert sub.status_code == 201
        assert len(sub.json()["answers"]) == 2
