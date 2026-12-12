from datetime import datetime, timezone
from typing import Any
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.form import FormModel
from app.models.response import ResponseModel
from app.schemas.form import FormCreate, FormRead, FormUpdate


def _to_form_read(form: FormModel, response_count: int) -> FormRead:
    questions = form.questions or []
    return FormRead(
        id=form.id,
        title=form.title,
        description=form.description,
        status=form.status,  # type: ignore[arg-type]
        accent_color=form.accent_color,
        questions=questions,  # type: ignore[arg-type]
        question_count=len(questions),
        response_count=response_count,
        created_at=form.created_at,
        updated_at=form.updated_at,
    )


def _get_form_or_404(db: Session, form_id: str) -> FormModel:
    form = db.get(FormModel, form_id)
    if form is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Form '{form_id}' not found.",
        )
    return form


def _clone_questions(questions: list[dict[str, Any]]) -> list[dict[str, Any]]:
    cloned: list[dict[str, Any]] = []
    for question in questions:
        copy = {
            **question,
            "id": f"q-{uuid.uuid4().hex[:8]}",
        }
        if isinstance(question.get("options"), list):
            copy["options"] = [
                {**opt, "id": f"opt-{uuid.uuid4().hex[:8]}"}
                for opt in question["options"]
            ]
        if isinstance(question.get("ratingConfig"), dict):
            copy["ratingConfig"] = {**question["ratingConfig"]}
        cloned.append(copy)
    return cloned


def list_forms(db: Session) -> list[FormRead]:
    stmt = (
        select(FormModel, func.count(ResponseModel.id).label("response_count"))
        .outerjoin(ResponseModel, ResponseModel.form_id == FormModel.id)
        .group_by(FormModel.id)
        .order_by(FormModel.updated_at.desc())
    )
    rows = db.execute(stmt).all()
    return [_to_form_read(form, count) for form, count in rows]


def get_form(db: Session, form_id: str) -> FormRead:
    form = _get_form_or_404(db, form_id)
    count_stmt = select(func.count(ResponseModel.id)).where(
        ResponseModel.form_id == form_id
    )
    response_count = db.execute(count_stmt).scalar_one()
    return _to_form_read(form, response_count)


def create_form(db: Session, payload: FormCreate) -> FormRead:
    now = datetime.now(timezone.utc)
    form = FormModel(
        id=str(uuid.uuid4()),
        title=payload.title.strip(),
        description=payload.description,
        status=payload.status,
        accent_color=payload.accent_color,
        questions=[q.model_dump() for q in payload.questions],
        created_at=now,
        updated_at=now,
    )
    db.add(form)
    db.commit()
    db.refresh(form)
    return _to_form_read(form, 0)


def update_form(db: Session, form_id: str, payload: FormUpdate) -> FormRead:
    form = _get_form_or_404(db, form_id)

    if payload.title is not None:
        form.title = payload.title.strip()
    if payload.description is not None:
        form.description = payload.description
    if payload.status is not None:
        form.status = payload.status
    if payload.accent_color is not None:
        form.accent_color = payload.accent_color
    if payload.questions is not None:
        form.questions = [q.model_dump() for q in payload.questions]

    form.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(form)

    count_stmt = select(func.count(ResponseModel.id)).where(
        ResponseModel.form_id == form_id
    )
    response_count = db.execute(count_stmt).scalar_one()
    return _to_form_read(form, response_count)


def delete_form(db: Session, form_id: str) -> None:
    form = _get_form_or_404(db, form_id)
    db.delete(form)
    db.commit()


def duplicate_form(db: Session, form_id: str) -> FormRead:
    source = _get_form_or_404(db, form_id)
    now = datetime.now(timezone.utc)
    copy = FormModel(
        id=str(uuid.uuid4()),
        title=f"Copy of {source.title}",
        description=source.description,
        status="draft",
        accent_color=source.accent_color,
        questions=_clone_questions(source.questions or []),
        created_at=now,
        updated_at=now,
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return _to_form_read(copy, 0)
