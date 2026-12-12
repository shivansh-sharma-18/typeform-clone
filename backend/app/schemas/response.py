from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class AnswerItemSchema(BaseModel):
    questionId: str = Field(..., min_length=1)
    value: Any = None


class ResponseCreate(BaseModel):
    answers: list[AnswerItemSchema] = Field(default_factory=list)


class ResponseRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    form_id: str
    answers: list[AnswerItemSchema]
    submitted_at: datetime

    @field_validator("submitted_at", mode="after")
    @classmethod
    def ensure_utc(cls, value: datetime) -> datetime:
        """Attach UTC tzinfo when SQLite returns naive UTC datetimes."""
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
