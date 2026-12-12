from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

FormStatus = Literal["draft", "published"]

QuestionType = Literal[
    "short_text",
    "long_text",
    "multiple_choice",
    "dropdown",
    "email",
    "number",
    "yes_no",
    "rating",
]


class QuestionOptionSchema(BaseModel):
    id: str
    label: str


class RatingConfigSchema(BaseModel):
    min: int = Field(default=1, ge=0, le=1)
    max: int = Field(default=5, ge=3, le=10)
    minLabel: str | None = None
    maxLabel: str | None = None


class QuestionSchema(BaseModel):
    id: str
    type: QuestionType
    title: str
    description: str | None = None
    placeholder: str | None = None
    required: bool = False
    options: list[QuestionOptionSchema] | None = None
    ratingConfig: RatingConfigSchema | None = None


class FormCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    status: FormStatus = "draft"
    accent_color: str = "#262627"
    questions: list[QuestionSchema] = Field(default_factory=list)


class FormUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    status: FormStatus | None = None
    accent_color: str | None = None
    questions: list[QuestionSchema] | None = None


class FormRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str | None = None
    status: FormStatus
    accent_color: str
    questions: list[QuestionSchema]
    question_count: int
    response_count: int
    created_at: datetime
    updated_at: datetime

    @field_validator("created_at", "updated_at", mode="after")
    @classmethod
    def ensure_utc(cls, value: datetime) -> datetime:
        """Attach UTC tzinfo when SQLite returns naive UTC datetimes."""
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
