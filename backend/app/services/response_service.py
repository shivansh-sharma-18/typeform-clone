from datetime import datetime, timezone
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.form import FormModel
from app.models.response import ResponseModel
from app.schemas.response import ResponseCreate, ResponseRead


def _get_form_or_404(db: Session, form_id: str) -> FormModel:
    form = db.get(FormModel, form_id)
    if form is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Form '{form_id}' not found.",
        )
    return form


def submit_response(
    db: Session, form_id: str, payload: ResponseCreate
) -> ResponseRead:
    form = _get_form_or_404(db, form_id)
    valid_question_ids = {
        q["id"] for q in (form.questions or []) if isinstance(q, dict) and "id" in q
    }

    for answer in payload.answers:
        if answer.questionId not in valid_question_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question ID '{answer.questionId}' does not belong to form '{form_id}'.",
            )

    response = ResponseModel(
        id=str(uuid.uuid4()),
        form_id=form_id,
        answers=[item.model_dump() for item in payload.answers],
        submitted_at=datetime.now(timezone.utc),
    )
    db.add(response)
    db.commit()
    db.refresh(response)
    return ResponseRead.model_validate(response)


def list_form_responses(db: Session, form_id: str) -> list[ResponseRead]:
    _get_form_or_404(db, form_id)
    stmt = (
        select(ResponseModel)
        .where(ResponseModel.form_id == form_id)
        .order_by(ResponseModel.submitted_at.desc())
    )
    rows = db.execute(stmt).scalars().all()
    return [ResponseRead.model_validate(row) for row in rows]


def get_response(db: Session, response_id: str) -> ResponseRead:
    response = db.get(ResponseModel, response_id)
    if response is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Response '{response_id}' not found.",
        )
    return ResponseRead.model_validate(response)
