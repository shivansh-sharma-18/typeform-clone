from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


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
