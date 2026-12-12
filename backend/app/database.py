import os
from collections.abc import Generator
from pathlib import Path
from typing import Any

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BACKEND_DIR / "typeform.db"
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{DEFAULT_DB_PATH}"

connect_args = (
    {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)

engine = create_engine(DATABASE_URL, connect_args=connect_args)


@event.listens_for(engine, "connect")
def set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
    """Enforce SQLite foreign-key constraints on every connection."""
    if DATABASE_URL.startswith("sqlite"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    """Provide a transactional database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create database tables and apply safe backward-compatible migrations."""
    from app.models import (  # noqa: F401
        form,
        form_version,
        response,
        session,
        user,
    )

    Base.metadata.create_all(bind=engine)

    # Safe migration for existing SQLite databases created before Phase B:
    # add forms.owner_id if missing without altering existing rows.
    if DATABASE_URL.startswith("sqlite"):
        with engine.begin() as conn:
            cols = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(forms)")).all()
            }
            if "owner_id" not in cols:
                conn.execute(
                    text(
                        "ALTER TABLE forms ADD COLUMN owner_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE"
                    )
                )
                conn.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_forms_owner_id ON forms (owner_id)"
                    )
                )
            if "settings" not in cols:
                conn.execute(
                    text("ALTER TABLE forms ADD COLUMN settings JSON")
                )
            if "published_snapshot" not in cols:
                conn.execute(
                    text("ALTER TABLE forms ADD COLUMN published_snapshot JSON")
                )
            if "published_at" not in cols:
                conn.execute(
                    text("ALTER TABLE forms ADD COLUMN published_at DATETIME")
                )
            if "has_unpublished_changes" not in cols:
                conn.execute(
                    text(
                        "ALTER TABLE forms ADD COLUMN has_unpublished_changes BOOLEAN NOT NULL DEFAULT 0"
                    )
                )
            if "view_count" not in cols:
                conn.execute(
                    text(
                        "ALTER TABLE forms ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0"
                    )
                )
            if "start_count" not in cols:
                conn.execute(
                    text(
                        "ALTER TABLE forms ADD COLUMN start_count INTEGER NOT NULL DEFAULT 0"
                    )
                )
            if "published_version_id" not in cols:
                conn.execute(
                    text(
                        "ALTER TABLE forms ADD COLUMN published_version_id VARCHAR(36) REFERENCES form_versions(id) ON DELETE SET NULL"
                    )
                )

            # Backfill published_snapshot for existing published forms so they stay live
            import json

            published_rows = conn.execute(
                text(
                    "SELECT id, title, description, questions, settings, updated_at FROM forms WHERE status = 'published' AND published_snapshot IS NULL"
                )
            ).all()
            for row in published_rows:
                raw_settings = row[4]
                if isinstance(raw_settings, str):
                    try:
                        settings_dict = json.loads(raw_settings)
                    except ValueError:
                        settings_dict = {}
                elif isinstance(raw_settings, dict):
                    settings_dict = raw_settings
                else:
                    settings_dict = {}

                raw_questions = row[3]
                if isinstance(raw_questions, str):
                    try:
                        questions_list = json.loads(raw_questions)
                    except ValueError:
                        questions_list = []
                elif isinstance(raw_questions, list):
                    questions_list = raw_questions
                else:
                    questions_list = []

                snapshot = json.dumps(
                    {
                        "title": row[1],
                        "description": row[2],
                        "questions": questions_list,
                        "theme": settings_dict.get("theme") or {},
                        "welcome_screen": settings_dict.get("welcome_screen")
                        or {},
                        "thank_you_screen": settings_dict.get(
                            "thank_you_screen"
                        )
                        or {},
                        "logic": settings_dict.get("logic") or [],
                    }
                )
                conn.execute(
                    text(
                        "UPDATE forms SET published_snapshot = :snap, published_at = :pub_at WHERE id = :fid"
                    ),
                    {"snap": snapshot, "pub_at": row[5], "fid": row[0]},
                )

            resp_cols = {
                row[1]
                for row in conn.execute(
                    text("PRAGMA table_info(responses)")
                ).all()
            }
            if "started_at" not in resp_cols:
                conn.execute(
                    text("ALTER TABLE responses ADD COLUMN started_at DATETIME")
                )
            if "idempotency_key" not in resp_cols:
                conn.execute(
                    text(
                        "ALTER TABLE responses ADD COLUMN idempotency_key VARCHAR(64)"
                    )
                )
                conn.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_responses_idempotency_key ON responses (idempotency_key)"
                    )
                )
            if "version_id" not in resp_cols:
                conn.execute(
                    text(
                        "ALTER TABLE responses ADD COLUMN version_id VARCHAR(36) REFERENCES form_versions(id) ON DELETE SET NULL"
                    )
                )
                conn.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_responses_version_id ON responses (version_id)"
                    )
                )

            # Backfill immutable FormVersion rows for existing forms with published_snapshot
            import uuid

            forms_needing_version = conn.execute(
                text(
                    "SELECT id, published_snapshot, published_at, updated_at FROM forms WHERE published_snapshot IS NOT NULL AND published_version_id IS NULL"
                )
            ).all()
            for f_row in forms_needing_version:
                ver_id = str(uuid.uuid4())
                snap_val = f_row[1]
                if not isinstance(snap_val, str):
                    snap_val = json.dumps(snap_val)
                conn.execute(
                    text(
                        "INSERT INTO form_versions (id, form_id, version_number, snapshot, created_at) VALUES (:vid, :fid, 1, :snap, :cat)"
                    ),
                    {
                        "vid": ver_id,
                        "fid": f_row[0],
                        "snap": snap_val,
                        "cat": f_row[2] or f_row[3],
                    },
                )
                conn.execute(
                    text(
                        "UPDATE forms SET published_version_id = :vid WHERE id = :fid"
                    ),
                    {"vid": ver_id, "fid": f_row[0]},
                )

            # Associate unversioned historical responses with their form's current published_version_id when available
            conn.execute(
                text(
                    """
                    UPDATE responses
                    SET version_id = (
                        SELECT forms.published_version_id
                        FROM forms
                        WHERE forms.id = responses.form_id
                    )
                    WHERE version_id IS NULL
                    """
                )
            )
