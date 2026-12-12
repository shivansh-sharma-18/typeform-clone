import csv
from datetime import date, datetime, time, timezone
import io
import math
import re
from typing import Any
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.form import FormModel
from app.models.form_version import FormVersionModel
from app.models.response import ResponseModel
from app.schemas.response import ResponseCreate, ResponseRead
from app.services.form_service import get_owned_form_or_error
from app.services.logic_service import evaluate_reachable_question_ids

_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _to_response_read(row: ResponseModel) -> ResponseRead:
    started = _as_utc(row.started_at)
    submitted = _as_utc(row.submitted_at) or datetime.now(timezone.utc)
    duration: int | None = None
    if started is not None and submitted >= started:
        duration = int((submitted - started).total_seconds())

    ver_num: int | None = None
    ver_questions: list[dict[str, Any]] | None = None
    ver_logic: list[dict[str, Any]] | None = None
    if row.version is not None:
        ver_num = row.version.version_number
        snap = row.version.snapshot or {}
        raw_qs = snap.get("questions")
        if isinstance(raw_qs, list):
            ver_questions = raw_qs
        raw_logic = snap.get("logic")
        if isinstance(raw_logic, list):
            ver_logic = raw_logic

    return ResponseRead(
        id=row.id,
        form_id=row.form_id,
        version_id=row.version_id,
        version_number=ver_num,
        version_questions=ver_questions,  # type: ignore[arg-type]
        version_logic=ver_logic,  # type: ignore[arg-type]
        answers=row.answers or [],  # type: ignore[arg-type]
        started_at=started,
        submitted_at=submitted,
        duration_seconds=duration,
    )


def _get_form_or_404(db: Session, form_id: str) -> FormModel:
    form = db.get(FormModel, form_id)
    if form is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Form '{form_id}' not found.",
        )
    return form


def _is_empty(value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, str):
        return value.strip() == ""
    return False


def _validate_answer_value(question: dict[str, Any], value: Any) -> None:
    q_id = question.get("id", "")
    q_type = question.get("type")
    required = bool(question.get("required", False))

    if _is_empty(value):
        if required:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' is required.",
            )
        return

    if q_type == "email":
        if not isinstance(value, str) or not _EMAIL_RE.match(value.strip()):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' requires a valid email address.",
            )
    elif q_type == "number":
        if isinstance(value, bool):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' requires a valid number.",
            )
        try:
            num = float(value)
        except (TypeError, ValueError):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' requires a valid number.",
            ) from None
        if not math.isfinite(num):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' requires a finite number.",
            )
    elif q_type == "rating":
        if isinstance(value, bool):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' requires an integer rating.",
            )
        try:
            rating = int(value)
            if isinstance(value, float) and not value.is_integer():
                raise ValueError
        except (TypeError, ValueError):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' requires an integer rating.",
            ) from None
        rating_cfg = question.get("ratingConfig") or {}
        min_val = int(rating_cfg.get("min", 1))
        max_val = int(rating_cfg.get("max", 5))
        if rating < min_val or rating > max_val:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Rating for question '{q_id}' must be between {min_val} and {max_val}.",
            )
    elif q_type == "yes_no":
        if not isinstance(value, str) or value not in {"Yes", "No"}:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' must be 'Yes' or 'No'.",
            )
    elif q_type in {"multiple_choice", "dropdown"}:
        valid_option_ids = {
            opt["id"]
            for opt in (question.get("options") or [])
            if isinstance(opt, dict) and "id" in opt
        }
        if not isinstance(value, str) or value not in valid_option_ids:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' received an invalid option ID.",
            )
    elif q_type in {"short_text", "long_text"}:
        if not isinstance(value, str):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Question '{q_id}' requires a text response.",
            )


def submit_response(
    db: Session, form_id: str, payload: ResponseCreate
) -> ResponseRead:
    form = _get_form_or_404(db, form_id)
    if form.status != "published":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This form is not published and cannot accept responses.",
        )

    if payload.idempotency_key:
        existing = db.execute(
            select(ResponseModel).where(
                ResponseModel.form_id == form_id,
                ResponseModel.idempotency_key == payload.idempotency_key,
            )
        ).scalar_one_or_none()
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Duplicate submission detected.",
            )

    snap = None
    if form.published_version_id:
        ver = db.get(FormVersionModel, form.published_version_id)
        if ver is not None:
            snap = ver.snapshot
    if snap is None:
        snap = form.published_snapshot
    raw_questions = (
        snap.get("questions") if snap else form.questions
    ) or []
    questions = [
        q for q in raw_questions if isinstance(q, dict) and "id" in q
    ]
    questions_by_id = {q["id"]: q for q in questions}

    seen_ids: set[str] = set()
    answers_by_id: dict[str, Any] = {}
    for answer in payload.answers:
        if answer.questionId not in questions_by_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question ID '{answer.questionId}' does not belong to form '{form_id}'.",
            )
        if answer.questionId in seen_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Duplicate answer for question ID '{answer.questionId}'.",
            )
        seen_ids.add(answer.questionId)
        answers_by_id[answer.questionId] = answer.value

    rules = (
        (snap.get("logic") if snap else (form.settings or {}).get("logic"))
        or []
    )
    reachable_ids = evaluate_reachable_question_ids(
        questions, rules, answers_by_id
    )

    for question in questions:
        if question["id"] in reachable_ids:
            _validate_answer_value(question, answers_by_id.get(question["id"]))

    filtered_answers = [
        item.model_dump()
        for item in payload.answers
        if item.questionId in reachable_ids
    ]

    submitted_at = datetime.now(timezone.utc)
    started_at = _as_utc(payload.started_at)
    if started_at is not None and started_at > submitted_at:
        started_at = submitted_at

    response = ResponseModel(
        id=str(uuid.uuid4()),
        form_id=form_id,
        version_id=form.published_version_id,
        answers=filtered_answers,
        started_at=started_at,
        idempotency_key=payload.idempotency_key,
        submitted_at=submitted_at,
    )
    db.add(response)
    db.commit()
    db.refresh(response)
    return _to_response_read(response)


def list_form_responses(
    db: Session, form_id: str, owner_id: str
) -> list[ResponseRead]:
    get_owned_form_or_error(db, form_id, owner_id)
    stmt = (
        select(ResponseModel)
        .where(ResponseModel.form_id == form_id)
        .order_by(ResponseModel.submitted_at.desc())
    )
    rows = db.execute(stmt).scalars().all()
    return [_to_response_read(row) for row in rows]


def get_response(
    db: Session, response_id: str, owner_id: str
) -> ResponseRead:
    response = db.get(ResponseModel, response_id)
    if response is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Response '{response_id}' not found.",
        )
    if response.form is None or response.form.owner_id != owner_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this response.",
        )
    return _to_response_read(response)


def _format_csv_cell(question: dict[str, Any], value: Any) -> str:
    if _is_empty(value):
        return ""

    q_type = question.get("type")
    if q_type in {"multiple_choice", "dropdown"}:
        for opt in question.get("options") or []:
            if isinstance(opt, dict) and opt.get("id") == str(value):
                text = str(opt.get("label", ""))
                break
        else:
            text = str(value)
    else:
        text = str(value)

    # Neutralize spreadsheet formula injection for non-numeric strings
    if text and text[0] in {"=", "+", "@", "\t", "\r"}:
        return f"'{text}"
    if text.startswith("-") and _to_float(text) is None:
        return f"'{text}"
    return text


def _to_float(text: str) -> float | None:
    try:
        return float(text)
    except ValueError:
        return None


def export_form_responses_csv(
    db: Session,
    form_id: str,
    owner_id: str,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
) -> str:
    form = get_owned_form_or_error(db, form_id, owner_id)
    current_questions = [
        q for q in (form.questions or []) if isinstance(q, dict) and "id" in q
    ]

    stmt = (
        select(ResponseModel)
        .where(ResponseModel.form_id == form_id)
        .order_by(ResponseModel.submitted_at.desc())
    )
    rows = db.execute(stmt).scalars().all()

    # Build ordered column definitions: current questions first, then any
    # historical-only questions removed in later published versions.
    columns_by_id: dict[str, dict[str, Any]] = {
        q["id"]: q for q in current_questions
    }
    ordered_column_ids: list[str] = [q["id"] for q in current_questions]
    for row in rows:
        ver_qs = (
            (row.version.snapshot or {}).get("questions", [])
            if row.version is not None
            else []
        )
        for q in ver_qs:
            if isinstance(q, dict) and "id" in q and q["id"] not in columns_by_id:
                columns_by_id[q["id"]] = q
                ordered_column_ids.append(q["id"])

    start_dt = (
        datetime.combine(start_date, time.min, tzinfo=timezone.utc)
        if start_date
        else None
    )
    end_dt = (
        datetime.combine(end_date, time.max, tzinfo=timezone.utc)
        if end_date
        else None
    )
    raw_query = (search or "").strip().lower()
    id_query = raw_query[1:] if raw_query.startswith("#") else raw_query

    output = io.StringIO()
    # UTF-8 BOM ensures Excel opens Unicode characters cleanly
    output.write("\ufeff")
    writer = csv.writer(output)

    headers = [
        "Response ID",
        "Version",
        "Submitted At (UTC)",
        "Duration (seconds)",
        *[
            str(columns_by_id[qid].get("title") or "Untitled question")
            for qid in ordered_column_ids
        ],
    ]
    writer.writerow(headers)

    for row in rows:
        sub_at = _as_utc(row.submitted_at) or datetime.now(timezone.utc)
        if start_dt and sub_at < start_dt:
            continue
        if end_dt and sub_at > end_dt:
            continue

        row_questions_by_id = dict(columns_by_id)
        if row.version is not None:
            for vq in (row.version.snapshot or {}).get("questions", []):
                if isinstance(vq, dict) and "id" in vq:
                    row_questions_by_id[vq["id"]] = vq

        answers_map = {
            a["questionId"]: a.get("value")
            for a in (row.answers or [])
            if isinstance(a, dict) and "questionId" in a
        }

        if raw_query:
            id_match = bool(id_query and id_query in row.id.lower())
            ans_match = any(
                raw_query
                in _format_csv_cell(
                    row_questions_by_id[qid], answers_map.get(qid)
                ).lower()
                for qid in ordered_column_ids
            )
            if not id_match and not ans_match:
                continue

        read_model = _to_response_read(row)
        version_label = (
            f"v{read_model.version_number}"
            if read_model.version_number is not None
            else ""
        )
        row_cells = [
            row.id,
            version_label,
            sub_at.isoformat(),
            ""
            if read_model.duration_seconds is None
            else str(read_model.duration_seconds),
            *[
                _format_csv_cell(row_questions_by_id[qid], answers_map.get(qid))
                for qid in ordered_column_ids
            ],
        ]
        writer.writerow(row_cells)

    return output.getvalue()
