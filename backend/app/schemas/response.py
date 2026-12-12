from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.form import LogicRuleSchema, QuestionSchema


class AnswerItemSchema(BaseModel):
    questionId: str = Field(..., min_length=1)
    value: Any = None


class ResponseCreate(BaseModel):
    answers: list[AnswerItemSchema] = Field(default_factory=list)
    started_at: datetime | None = None
    idempotency_key: str | None = Field(default=None, max_length=64)


class ResponseRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    form_id: str
    version_id: str | None = None
    version_number: int | None = None
    version_questions: list[QuestionSchema] | None = None
    version_logic: list[LogicRuleSchema] | None = None
    answers: list[AnswerItemSchema]
    started_at: datetime | None = None
    submitted_at: datetime
    duration_seconds: int | None = None

    @field_validator("started_at", "submitted_at", mode="after")
    @classmethod
    def ensure_utc(cls, value: datetime | None) -> datetime | None:
        """Attach UTC tzinfo when SQLite returns naive UTC datetimes."""
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
