from datetime import date

from fastapi import APIRouter, Depends, Query, Request, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import UserModel
from app.schemas.response import ResponseCreate, ResponseRead
from app.services import auth_service, response_service
from app.services.rate_limit import get_client_ip, rate_limiter

router = APIRouter(tags=["responses"])


@router.post(
    "/api/forms/{form_id}/responses",
    response_model=ResponseRead,
    status_code=status.HTTP_201_CREATED,
)
def submit_response(
    form_id: str,
    payload: ResponseCreate,
    request: Request,
    db: Session = Depends(get_db),
) -> ResponseRead:
    rate_limiter.check(
        f"submit:{get_client_ip(request)}:{form_id}",
        limit=20,
        window_seconds=60,
    )
    return response_service.submit_response(db, form_id, payload)


@router.get(
    "/api/forms/{form_id}/responses",
    response_model=list[ResponseRead],
)
def list_form_responses(
    form_id: str,
    current_user: UserModel = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
) -> list[ResponseRead]:
    return response_service.list_form_responses(db, form_id, current_user.id)


@router.get("/api/forms/{form_id}/responses/export")
def export_form_responses(
    form_id: str,
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    search: str | None = Query(default=None),
    current_user: UserModel = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    csv_content = response_service.export_form_responses_csv(
        db=db,
        form_id=form_id,
        owner_id=current_user.id,
        start_date=start_date,
        end_date=end_date,
        search=search,
    )
    filename = f"responses-{form_id[:8]}.csv"
    return Response(
        content=csv_content.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )


@router.get("/api/responses/{response_id}", response_model=ResponseRead)
def get_response(
    response_id: str,
    current_user: UserModel = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db),
) -> ResponseRead:
    return response_service.get_response(db, response_id, current_user.id)
