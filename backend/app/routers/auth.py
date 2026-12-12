import os

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.session import SessionModel
from app.models.user import UserModel
from app.schemas.auth import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    SignupRequest,
    UserRead,
)
from app.services import auth_service
from app.services.rate_limit import get_client_ip, rate_limiter

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _cookie_secure() -> bool:
    return os.getenv("COOKIE_SECURE", "false").lower() == "true"


def _set_session_cookie(response: Response, raw_token: str) -> None:
    response.set_cookie(
        key=auth_service.SESSION_COOKIE_NAME,
        value=raw_token,
        httponly=True,
        samesite="lax",
        secure=_cookie_secure(),
        max_age=auth_service.SESSION_TTL_DAYS * 24 * 3600,
        path="/",
    )


@router.post(
    "/signup",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def signup(
    payload: SignupRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    rate_limiter.check(f"auth:{get_client_ip(request)}", limit=10, window_seconds=60)
    user, raw_token, csrf_token = auth_service.signup_user(db, payload)
    _set_session_cookie(response, raw_token)
    return AuthResponse(
        user=UserRead.model_validate(user),
        csrf_token=csrf_token,
    )


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    rate_limiter.check(f"auth:{get_client_ip(request)}", limit=10, window_seconds=60)
    user, raw_token, csrf_token = auth_service.login_user(db, payload)
    _set_session_cookie(response, raw_token)
    return AuthResponse(
        user=UserRead.model_validate(user),
        csrf_token=csrf_token,
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    _user: object = Depends(auth_service.require_csrf),
    session: SessionModel = Depends(auth_service.get_current_session),
    db: Session = Depends(get_db),
) -> Response:
    auth_service.logout_session(db, session)
    response.delete_cookie(
        key=auth_service.SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        samesite="lax",
        secure=_cookie_secure(),
    )
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.get("/me", response_model=AuthResponse)
def me(
    session: SessionModel = Depends(auth_service.get_current_session),
) -> AuthResponse:
    user = auth_service.get_current_user(session)
    return AuthResponse(
        user=UserRead.model_validate(user),
        csrf_token=session.csrf_token,
    )


@router.post("/change-password", response_model=AuthResponse)
def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    user: UserModel = Depends(auth_service.require_csrf),
    db: Session = Depends(get_db),
) -> AuthResponse:
    raw_token, csrf_token = auth_service.change_user_password(db, user, payload)
    _set_session_cookie(response, raw_token)
    return AuthResponse(
        user=UserRead.model_validate(user),
        csrf_token=csrf_token,
    )
