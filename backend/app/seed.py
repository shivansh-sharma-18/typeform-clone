"""Idempotent seed script for local development."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.database import SessionLocal, init_db
from app.models.form import FormModel
from app.models.response import ResponseModel
from app.models.user import UserModel
from app.services.auth_service import hash_password

SEED_FORMS = [
    {
        "id": "frm-customer-onboarding",
        "title": "Customer Onboarding Survey",
        "description": "Help us tailor your workspace setup in under 2 minutes.",
        "status": "published",
        "accent_color": "#262627",
        "questions": [
            {
                "id": "q-onboard-name",
                "type": "short_text",
                "title": "What's your name?",
                "placeholder": "Jane Doe",
                "required": True,
            },
            {
                "id": "q-onboard-email",
                "type": "email",
                "title": "Which email should we use for your workspace?",
                "placeholder": "name@company.com",
                "required": True,
            },
            {
                "id": "q-onboard-goal",
                "type": "multiple_choice",
                "title": "What brings you here today?",
                "required": True,
                "options": [
                    {"id": "opt-goal-1", "label": "Customer feedback"},
                    {"id": "opt-goal-2", "label": "Lead generation"},
                    {"id": "opt-goal-3", "label": "User research"},
                ],
            },
            {
                "id": "q-onboard-team-size",
                "type": "dropdown",
                "title": "How large is your team?",
                "placeholder": "Select team size...",
                "required": False,
                "options": [
                    {"id": "opt-size-1", "label": "Just me"},
                    {"id": "opt-size-2", "label": "2–10 people"},
                    {"id": "opt-size-3", "label": "11–50 people"},
                    {"id": "opt-size-4", "label": "50+ people"},
                ],
            },
        ],
    },
    {
        "id": "frm-q4-product-feedback",
        "title": "Q4 Product Feedback & NPS",
        "description": "Share candid feedback on your recent product experience.",
        "status": "published",
        "accent_color": "#3B82F6",
        "questions": [
            {
                "id": "q-nps-score",
                "type": "rating",
                "title": "How likely are you to recommend us to a colleague?",
                "required": True,
                "ratingConfig": {
                    "min": 1,
                    "max": 5,
                    "minLabel": "Not likely",
                    "maxLabel": "Very likely",
                },
            },
            {
                "id": "q-nps-improve",
                "type": "long_text",
                "title": "What is one thing we could improve?",
                "placeholder": "Share your thoughts...",
                "required": False,
            },
        ],
    },
    {
        "id": "frm-design-sprint-rsvp",
        "title": "Design Sprint Workshop RSVP",
        "description": "Confirm your attendance and seat count for Friday's session.",
        "status": "draft",
        "accent_color": "#D97706",
        "questions": [
            {
                "id": "q-rsvp-attend",
                "type": "yes_no",
                "title": "Will you be joining the in-person session?",
                "required": True,
            },
            {
                "id": "q-rsvp-guests",
                "type": "number",
                "title": "How many teammates are joining with you?",
                "placeholder": "0",
                "required": False,
            },
        ],
    },
]

SEED_RESPONSES = [
    {
        "id": "resp-seed-1",
        "form_id": "frm-customer-onboarding",
        "answers": [
            {"questionId": "q-onboard-name", "value": "Aarav Mehta"},
            {"questionId": "q-onboard-email", "value": "aarav@acme.io"},
            {"questionId": "q-onboard-goal", "value": "opt-goal-1"},
            {"questionId": "q-onboard-team-size", "value": "opt-size-2"},
        ],
    },
    {
        "id": "resp-seed-2",
        "form_id": "frm-customer-onboarding",
        "answers": [
            {"questionId": "q-onboard-name", "value": "Elena Rostova"},
            {"questionId": "q-onboard-email", "value": "elena@northstar.dev"},
            {"questionId": "q-onboard-goal", "value": "opt-goal-3"},
            {"questionId": "q-onboard-team-size", "value": "opt-size-3"},
        ],
    },
]


def seed() -> None:
    init_db()
    db = SessionLocal()
    now = datetime.now(timezone.utc)
    try:
        demo_email = "demo@typeform.local"
        demo_user = db.execute(
            select(UserModel).where(UserModel.email == demo_email)
        ).scalar_one_or_none()
        if demo_user is None:
            demo_user = UserModel(
                id="user-demo-1",
                email=demo_email,
                name="Demo Creator",
                password_hash=hash_password("demo12345"),
                created_at=now,
            )
            db.add(demo_user)
            db.flush()

        for idx, form_data in enumerate(SEED_FORMS):
            existing = db.get(FormModel, form_data["id"])
            if existing is None:
                timestamp = now - timedelta(hours=idx * 6)
                db.add(
                    FormModel(
                        id=form_data["id"],
                        owner_id=demo_user.id,
                        title=form_data["title"],
                        description=form_data["description"],
                        status=form_data["status"],
                        accent_color=form_data["accent_color"],
                        questions=form_data["questions"],
                        created_at=timestamp,
                        updated_at=timestamp,
                    )
                )
            elif existing.owner_id is None:
                existing.owner_id = demo_user.id

        db.flush()

        for idx, resp_data in enumerate(SEED_RESPONSES):
            existing_resp = db.get(ResponseModel, resp_data["id"])
            if existing_resp is None:
                db.add(
                    ResponseModel(
                        id=resp_data["id"],
                        form_id=resp_data["form_id"],
                        answers=resp_data["answers"],
                        submitted_at=now - timedelta(minutes=(idx + 1) * 30),
                    )
                )

        db.commit()
        print("Seed completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
