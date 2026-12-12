from datetime import datetime, timezone
from typing import Any
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.form import FormModel
from app.models.form_version import FormEventDedupModel, FormVersionModel
from app.models.response import ResponseModel
from app.schemas.form import (
    FormCreate,
    FormRead,
    FormThemeSchema,
    FormUpdate,
    LogicRuleSchema,
    PublicFormRead,
    ThankYouScreenSchema,
    WelcomeScreenSchema,
)
from app.services.logic_service import validate_logic_rules


def _extract_settings(
    form: FormModel,
) -> tuple[
    FormThemeSchema,
    WelcomeScreenSchema,
    ThankYouScreenSchema,
    list[LogicRuleSchema],
]:
    raw = form.settings or {}
    theme = FormThemeSchema.model_validate(raw.get("theme") or {})
    welcome = WelcomeScreenSchema.model_validate(raw.get("welcome_screen") or {})
    thank_you = ThankYouScreenSchema.model_validate(
        raw.get("thank_you_screen") or {}
    )
    logic = [
        LogicRuleSchema.model_validate(rule)
        for rule in (raw.get("logic") or [])
    ]
    return theme, welcome, thank_you, logic


def build_published_snapshot(form: FormModel) -> dict[str, Any]:
    theme, welcome, thank_you, logic = _extract_settings(form)
    return {
        "title": form.title,
        "description": form.description,
        "questions": form.questions or [],
        "theme": theme.model_dump(),
        "welcome_screen": welcome.model_dump(),
        "thank_you_screen": thank_you.model_dump(),
        "logic": [r.model_dump() for r in logic],
    }


def _to_form_read(form: FormModel, response_count: int) -> FormRead:
    questions = form.questions or []
    theme, welcome, thank_you, logic = _extract_settings(form)
    return FormRead(
        id=form.id,
        title=form.title,
        description=form.description,
        status=form.status,  # type: ignore[arg-type]
        accent_color=form.accent_color,
        questions=questions,  # type: ignore[arg-type]
        theme=theme,
        welcome_screen=welcome,
        thank_you_screen=thank_you,
        logic=logic,
        question_count=len(questions),
        response_count=response_count,
        view_count=form.view_count or 0,
        start_count=form.start_count or 0,
        has_unpublished_changes=bool(form.has_unpublished_changes),
        published_version_id=form.published_version_id,
        published_at=form.published_at,
        created_at=form.created_at,
        updated_at=form.updated_at,
    )


def _create_form_version(
    db: Session, form: FormModel, created_at: datetime
) -> FormVersionModel:
    max_num = db.execute(
        select(func.max(FormVersionModel.version_number)).where(
            FormVersionModel.form_id == form.id
        )
    ).scalar_one()
    next_num = (max_num or 0) + 1
    version = FormVersionModel(
        id=str(uuid.uuid4()),
        form_id=form.id,
        version_number=next_num,
        snapshot=build_published_snapshot(form),
        created_at=created_at,
    )
    db.add(version)
    db.flush()
    return version


def _get_form_or_404(db: Session, form_id: str) -> FormModel:
    form = db.get(FormModel, form_id)
    if form is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Form '{form_id}' not found.",
        )
    return form


def get_owned_form_or_error(
    db: Session, form_id: str, owner_id: str
) -> FormModel:
    form = _get_form_or_404(db, form_id)
    if form.owner_id != owner_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this form.",
        )
    return form


def _clone_questions_and_remap(
    questions: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], dict[str, str], dict[str, str]]:
    cloned: list[dict[str, Any]] = []
    q_id_map: dict[str, str] = {}
    opt_id_map: dict[str, str] = {}

    for question in questions:
        old_q_id = question["id"]
        new_q_id = f"q-{uuid.uuid4().hex[:8]}"
        q_id_map[old_q_id] = new_q_id

        copy = {
            **question,
            "id": new_q_id,
        }
        if isinstance(question.get("options"), list):
            new_options = []
            for opt in question["options"]:
                old_opt_id = opt["id"]
                new_opt_id = f"opt-{uuid.uuid4().hex[:8]}"
                opt_id_map[old_opt_id] = new_opt_id
                new_options.append({**opt, "id": new_opt_id})
            copy["options"] = new_options
        if isinstance(question.get("ratingConfig"), dict):
            copy["ratingConfig"] = {**question["ratingConfig"]}
        cloned.append(copy)

    return cloned, q_id_map, opt_id_map


def _remap_logic(
    rules: list[dict[str, Any]],
    q_id_map: dict[str, str],
    opt_id_map: dict[str, str],
) -> list[dict[str, Any]]:
    remapped: list[dict[str, Any]] = []
    for rule in rules:
        new_conditions = []
        for cond in rule.get("conditions") or []:
            val = cond.get("value")
            if isinstance(val, str) and val in opt_id_map:
                val = opt_id_map[val]
            new_conditions.append(
                {
                    **cond,
                    "id": f"cond-{uuid.uuid4().hex[:8]}",
                    "sourceQuestionId": q_id_map.get(
                        cond.get("sourceQuestionId", ""),
                        cond.get("sourceQuestionId", ""),
                    ),
                    "value": val,
                }
            )
        remapped.append(
            {
                **rule,
                "id": f"rule-{uuid.uuid4().hex[:8]}",
                "targetQuestionId": q_id_map.get(
                    rule.get("targetQuestionId", ""),
                    rule.get("targetQuestionId", ""),
                ),
                "conditions": new_conditions,
            }
        )
    return remapped


def list_forms(db: Session, owner_id: str) -> list[FormRead]:
    stmt = (
        select(FormModel, func.count(ResponseModel.id).label("response_count"))
        .outerjoin(ResponseModel, ResponseModel.form_id == FormModel.id)
        .where(FormModel.owner_id == owner_id)
        .group_by(FormModel.id)
        .order_by(FormModel.updated_at.desc())
    )
    rows = db.execute(stmt).all()
    return [_to_form_read(form, count) for form, count in rows]


def get_form(db: Session, form_id: str, owner_id: str) -> FormRead:
    form = get_owned_form_or_error(db, form_id, owner_id)
    count_stmt = select(func.count(ResponseModel.id)).where(
        ResponseModel.form_id == form_id
    )
    response_count = db.execute(count_stmt).scalar_one()
    return _to_form_read(form, response_count)


def get_public_form(db: Session, form_id: str) -> PublicFormRead:
    form = _get_form_or_404(db, form_id)
    if form.status != "published":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Form '{form_id}' not found.",
        )

    snap = None
    if form.published_version_id:
        ver = db.get(FormVersionModel, form.published_version_id)
        if ver is not None:
            snap = ver.snapshot
    if snap is None:
        snap = form.published_snapshot
    if snap:
        return PublicFormRead(
            id=form.id,
            title=snap.get("title") or form.title,
            description=snap.get("description"),
            questions=snap.get("questions") or [],
            theme=FormThemeSchema.model_validate(snap.get("theme") or {}),
            welcome_screen=WelcomeScreenSchema.model_validate(
                snap.get("welcome_screen") or {}
            ),
            thank_you_screen=ThankYouScreenSchema.model_validate(
                snap.get("thank_you_screen") or {}
            ),
            logic=[
                LogicRuleSchema.model_validate(r)
                for r in (snap.get("logic") or [])
            ],
        )

    theme, welcome, thank_you, logic = _extract_settings(form)
    return PublicFormRead(
        id=form.id,
        title=form.title,
        description=form.description,
        questions=form.questions or [],  # type: ignore[arg-type]
        theme=theme,
        welcome_screen=welcome,
        thank_you_screen=thank_you,
        logic=logic,
    )


def record_public_event(
    db: Session,
    form_id: str,
    event_type: str,
    visit_id: str | None = None,
) -> None:
    form = _get_form_or_404(db, form_id)
    if form.status != "published":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Form '{form_id}' not found.",
        )

    cleaned_visit = visit_id.strip() if visit_id else None
    if cleaned_visit:
        existing = db.execute(
            select(FormEventDedupModel).where(
                FormEventDedupModel.form_id == form_id,
                FormEventDedupModel.visit_id == cleaned_visit,
                FormEventDedupModel.event_type == event_type,
            )
        ).scalar_one_or_none()
        if existing is not None:
            return
        db.add(
            FormEventDedupModel(
                id=str(uuid.uuid4()),
                form_id=form_id,
                visit_id=cleaned_visit,
                event_type=event_type,
                created_at=datetime.now(timezone.utc),
            )
        )

    if event_type == "view":
        form.view_count = (form.view_count or 0) + 1
    elif event_type == "start":
        form.start_count = (form.start_count or 0) + 1

    try:
        db.commit()
    except IntegrityError:
        db.rollback()


def create_form(db: Session, payload: FormCreate, owner_id: str) -> FormRead:
    questions_dump = [q.model_dump() for q in payload.questions]
    logic_dump = [r.model_dump() for r in payload.logic]
    validate_logic_rules(questions_dump, logic_dump)

    now = datetime.now(timezone.utc)
    settings_dict = {
        "theme": payload.theme.model_dump(),
        "welcome_screen": payload.welcome_screen.model_dump(),
        "thank_you_screen": payload.thank_you_screen.model_dump(),
        "logic": logic_dump,
    }
    is_published = payload.status == "published"

    form = FormModel(
        id=str(uuid.uuid4()),
        owner_id=owner_id,
        title=payload.title.strip(),
        description=payload.description,
        status=payload.status,
        accent_color=payload.accent_color,
        questions=questions_dump,
        settings=settings_dict,
        published_snapshot=None,
        published_version_id=None,
        published_at=now if is_published else None,
        has_unpublished_changes=False,
        created_at=now,
        updated_at=now,
    )
    db.add(form)
    if is_published:
        db.flush()
        version = _create_form_version(db, form, now)
        form.published_version_id = version.id
        form.published_snapshot = version.snapshot
    db.commit()
    db.refresh(form)
    return _to_form_read(form, 0)


def update_form(
    db: Session, form_id: str, payload: FormUpdate, owner_id: str
) -> FormRead:
    form = get_owned_form_or_error(db, form_id, owner_id)

    next_questions = (
        [q.model_dump() for q in payload.questions]
        if payload.questions is not None
        else (form.questions or [])
    )
    current_settings = dict(form.settings or {})
    next_logic = (
        [r.model_dump() for r in payload.logic]
        if payload.logic is not None
        else (current_settings.get("logic") or [])
    )
    validate_logic_rules(next_questions, next_logic)

    content_changed = False
    if payload.title is not None:
        form.title = payload.title.strip()
        content_changed = True
    if payload.description is not None:
        form.description = payload.description
        content_changed = True
    if payload.accent_color is not None:
        form.accent_color = payload.accent_color
    if payload.questions is not None:
        form.questions = next_questions
        content_changed = True

    if payload.theme is not None:
        current_settings["theme"] = payload.theme.model_dump()
        content_changed = True
    if payload.welcome_screen is not None:
        current_settings["welcome_screen"] = payload.welcome_screen.model_dump()
        content_changed = True
    if payload.thank_you_screen is not None:
        current_settings["thank_you_screen"] = (
            payload.thank_you_screen.model_dump()
        )
        content_changed = True
    if payload.logic is not None:
        current_settings["logic"] = next_logic
        content_changed = True

    now = datetime.now(timezone.utc)
    if payload.status is not None:
        form.status = payload.status
        if payload.status == "published":
            form.settings = current_settings
            version = _create_form_version(db, form, now)
            form.published_version_id = version.id
            form.published_snapshot = version.snapshot
            form.published_at = now
            form.has_unpublished_changes = False
        elif payload.status == "unpublished":
            form.has_unpublished_changes = False
    elif form.status == "published" and content_changed:
        # Preserve live published_snapshot; mark edits as pending publish
        form.has_unpublished_changes = True

    form.settings = current_settings
    form.updated_at = now
    db.commit()
    db.refresh(form)

    count_stmt = select(func.count(ResponseModel.id)).where(
        ResponseModel.form_id == form_id
    )
    response_count = db.execute(count_stmt).scalar_one()
    return _to_form_read(form, response_count)


def publish_form(db: Session, form_id: str, owner_id: str) -> FormRead:
    form = get_owned_form_or_error(db, form_id, owner_id)
    now = datetime.now(timezone.utc)
    version = _create_form_version(db, form, now)
    form.status = "published"
    form.published_version_id = version.id
    form.published_snapshot = version.snapshot
    form.published_at = now
    form.has_unpublished_changes = False
    form.updated_at = now
    db.commit()
    db.refresh(form)

    count_stmt = select(func.count(ResponseModel.id)).where(
        ResponseModel.form_id == form_id
    )
    response_count = db.execute(count_stmt).scalar_one()
    return _to_form_read(form, response_count)


def unpublish_form(db: Session, form_id: str, owner_id: str) -> FormRead:
    form = get_owned_form_or_error(db, form_id, owner_id)
    form.status = "unpublished"
    form.has_unpublished_changes = False
    form.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(form)

    count_stmt = select(func.count(ResponseModel.id)).where(
        ResponseModel.form_id == form_id
    )
    response_count = db.execute(count_stmt).scalar_one()
    return _to_form_read(form, response_count)


def delete_form(db: Session, form_id: str, owner_id: str) -> None:
    form = get_owned_form_or_error(db, form_id, owner_id)
    db.delete(form)
    db.commit()


def duplicate_form(db: Session, form_id: str, owner_id: str) -> FormRead:
    source = get_owned_form_or_error(db, form_id, owner_id)
    now = datetime.now(timezone.utc)

    cloned_questions, q_id_map, opt_id_map = _clone_questions_and_remap(
        source.questions or []
    )
    source_settings = dict(source.settings or {})
    cloned_logic = _remap_logic(
        source_settings.get("logic") or [], q_id_map, opt_id_map
    )
    raw_theme = dict(source_settings.get("theme") or FormThemeSchema().model_dump())
    page_id_map: dict[str, str] = {}
    raw_page_layout = raw_theme.get("pageLayout")
    if isinstance(raw_page_layout, dict) and isinstance(
        raw_page_layout.get("pages"), list
    ):
        remapped_pages = []
        for page in raw_page_layout["pages"]:
            if not isinstance(page, dict):
                continue
            old_pid = str(page.get("id", ""))
            new_pid = f"page-{uuid.uuid4().hex[:8]}"
            if old_pid:
                page_id_map[old_pid] = new_pid
            remapped_qids = [
                q_id_map.get(qid, qid)
                for qid in (page.get("questionIds") or [])
            ]
            remapped_pages.append(
                {
                    **page,
                    "id": new_pid,
                    "questionIds": remapped_qids,
                }
            )
        raw_theme["pageLayout"] = {
            **raw_page_layout,
            "pages": remapped_pages,
        }

    raw_page_overrides = raw_theme.get("pageOverrides")
    if isinstance(raw_page_overrides, dict):
        raw_theme["pageOverrides"] = {
            page_id_map.get(page_key, q_id_map.get(page_key, page_key)): dict(
                override
            )
            for page_key, override in raw_page_overrides.items()
            if isinstance(override, dict)
        }

    copy = FormModel(
        id=str(uuid.uuid4()),
        owner_id=owner_id,
        title=f"Copy of {source.title}",
        description=source.description,
        status="draft",
        accent_color=source.accent_color,
        questions=cloned_questions,
        settings={
            "theme": raw_theme,
            "welcome_screen": source_settings.get("welcome_screen")
            or WelcomeScreenSchema().model_dump(),
            "thank_you_screen": source_settings.get("thank_you_screen")
            or ThankYouScreenSchema().model_dump(),
            "logic": cloned_logic,
        },
        published_snapshot=None,
        published_at=None,
        has_unpublished_changes=False,
        created_at=now,
        updated_at=now,
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return _to_form_read(copy, 0)
