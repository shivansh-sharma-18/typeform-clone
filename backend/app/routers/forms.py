from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.form import FormCreate, FormRead, FormUpdate
from app.services import form_service

router = APIRouter(prefix="/api/forms", tags=["forms"])


@router.get("", response_model=list[FormRead])
def list_forms(db: Session = Depends(get_db)) -> list[FormRead]:
    return form_service.list_forms(db)


@router.post("", response_model=FormRead, status_code=status.HTTP_201_CREATED)
def create_form(
    payload: FormCreate, db: Session = Depends(get_db)
) -> FormRead:
    return form_service.create_form(db, payload)


@router.get("/{form_id}", response_model=FormRead)
def get_form(form_id: str, db: Session = Depends(get_db)) -> FormRead:
    return form_service.get_form(db, form_id)


@router.put("/{form_id}", response_model=FormRead)
def update_form(
    form_id: str, payload: FormUpdate, db: Session = Depends(get_db)
) -> FormRead:
    return form_service.update_form(db, form_id, payload)


@router.delete("/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_form(form_id: str, db: Session = Depends(get_db)) -> Response:
    form_service.delete_form(db, form_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{form_id}/duplicate",
    response_model=FormRead,
    status_code=status.HTTP_201_CREATED,
)
def duplicate_form(form_id: str, db: Session = Depends(get_db)) -> FormRead:
    return form_service.duplicate_form(db, form_id)
