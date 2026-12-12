from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import UserModel
from app.schemas.form import (
    FormCreate,
    FormRead,
    FormUpdate,
    PublicEventRequest,
    PublicFormRead,
)
from app.services import auth_service, form_service
from app.services.rate_limit import get_client_ip, rate_limiter

router = APIRouter(tags=["forms"])


@router.get("/api/forms", response_model=list[FormRead])
def list_forms(
    current_user: UserModel = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
) -> list[FormRead]:
    return form_service.list_forms(db, current_user.id)


@router.post(
    "/api/forms",
    response_model=FormRead,
    status_code=status.HTTP_201_CREATED,
)
def create_form(
    payload: FormCreate,
    current_user: UserModel = Depends(auth_service.require_csrf),
    db: Session = Depends(get_db),
) -> FormRead:
    return form_service.create_form(db, payload, current_user.id)


@router.get("/api/forms/{form_id}", response_model=FormRead)
def get_form(
    form_id: str,
    current_user: UserModel = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
) -> FormRead:
    return form_service.get_form(db, form_id, current_user.id)


@router.get("/api/public/forms/{form_id}", response_model=PublicFormRead)
def get_public_form(
    form_id: str, db: Session = Depends(get_db)
) -> PublicFormRead:
    return form_service.get_public_form(db, form_id)


@router.put("/api/forms/{form_id}", response_model=FormRead)
def update_form(
    form_id: str,
    payload: FormUpdate,
    current_user: UserModel = Depends(auth_service.require_csrf),
    db: Session = Depends(get_db),
) -> FormRead:
    return form_service.update_form(db, form_id, payload, current_user.id)


@router.delete("/api/forms/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_form(
    form_id: str,
    current_user: UserModel = Depends(auth_service.require_csrf),
    db: Session = Depends(get_db),
) -> Response:
    form_service.delete_form(db, form_id, current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/api/forms/{form_id}/duplicate",
    response_model=FormRead,
    status_code=status.HTTP_201_CREATED,
)
def duplicate_form(
    form_id: str,
    current_user: UserModel = Depends(auth_service.require_csrf),
    db: Session = Depends(get_db),
) -> FormRead:
    return form_service.duplicate_form(db, form_id, current_user.id)


@router.post("/api/forms/{form_id}/publish", response_model=FormRead)
def publish_form(
    form_id: str,
    current_user: UserModel = Depends(auth_service.require_csrf),
    db: Session = Depends(get_db),
) -> FormRead:
    return form_service.publish_form(db, form_id, current_user.id)


@router.post("/api/forms/{form_id}/unpublish", response_model=FormRead)
def unpublish_form(
    form_id: str,
    current_user: UserModel = Depends(auth_service.require_csrf),
    db: Session = Depends(get_db),
) -> FormRead:
    return form_service.unpublish_form(db, form_id, current_user.id)


@router.post(
    "/api/public/forms/{form_id}/events",
    status_code=status.HTTP_204_NO_CONTENT,
)
def record_public_event(
    form_id: str,
    payload: PublicEventRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> Response:
    rate_limiter.check(
        f"event:{get_client_ip(request)}:{form_id}",
        limit=60,
        window_seconds=60,
    )
    form_service.record_public_event(
        db, form_id, payload.event, payload.visit_id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
