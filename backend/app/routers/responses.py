from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.response import ResponseCreate, ResponseRead
from app.services import response_service

router = APIRouter(tags=["responses"])


@router.post(
    "/api/forms/{form_id}/responses",
    response_model=ResponseRead,
    status_code=status.HTTP_201_CREATED,
)
def submit_response(
    form_id: str, payload: ResponseCreate, db: Session = Depends(get_db)
) -> ResponseRead:
    return response_service.submit_response(db, form_id, payload)


@router.get(
    "/api/forms/{form_id}/responses",
    response_model=list[ResponseRead],
)
def list_form_responses(
    form_id: str, db: Session = Depends(get_db)
) -> list[ResponseRead]:
    return response_service.list_form_responses(db, form_id)


@router.get("/api/responses/{response_id}", response_model=ResponseRead)
def get_response(
    response_id: str, db: Session = Depends(get_db)
) -> ResponseRead:
    return response_service.get_response(db, response_id)
