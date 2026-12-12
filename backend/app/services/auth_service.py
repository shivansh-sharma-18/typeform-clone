from datetime import datetime, timedelta, timezone
import hashlib
import re
import secrets
import uuid

import bcrypt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.session import SessionModel
from app.models.user import UserModel
from app.schemas.auth import ChangePasswordRequest, LoginRequest, SignupRequest

SESSION_COOKIE_NAME = "tf_session"
SESSION_TTL_DAYS = 7
_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_password(password: str) -> str:
    hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt())
    return hashed.decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            password.encode("utf-8"), password_hash.encode("utf-8")
        )
    except ValueError:
        return False


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _create_session(db: Session, user_id: str) -> tuple[str, str]:
    raw_token = secrets.token_urlsafe(32)
    csrf_token = secrets.token_hex(32)
    now = datetime.now(timezone.utc)

    session = SessionModel(
        id=str(uuid.uuid4()),
        user_id=user_id,
        token_hash=_hash_token(raw_token),
        csrf_token=csrf_token,
        created_at=now,
        expires_at=now + timedelta(days=SESSION_TTL_DAYS),
    )
    db.add(session)
    db.commit()
    return raw_token, csrf_token


def signup_user(
    db: Session, payload: SignupRequest
) -> tuple[UserModel, str, str]:
    email = normalize_email(payload.email)
    if not _EMAIL_RE.match(email):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Please enter a valid email address.",
        )

    existing = db.execute(
        select(UserModel).where(UserModel.email == email)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = UserModel(
        id=str(uuid.uuid4()),
        email=email,
        name=payload.name.strip(),
        password_hash=hash_password(payload.password),
        created_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    raw_token, csrf_token = _create_session(db, user.id)
    return user, raw_token, csrf_token


def login_user(
    db: Session, payload: LoginRequest
) -> tuple[UserModel, str, str]:
    email = normalize_email(payload.email)
    user = db.execute(
        select(UserModel).where(UserModel.email == email)
    ).scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    raw_token, csrf_token = _create_session(db, user.id)
    return user, raw_token, csrf_token


def logout_session(db: Session, session: SessionModel) -> None:
    db.delete(session)
    db.commit()


def change_user_password(
    db: Session,
    user: UserModel,
    payload: ChangePasswordRequest,
) -> tuple[str, str]:
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    user.password_hash = hash_password(payload.new_password)
    # Invalidate all existing sessions for this user so old sessions cannot continue
    db.query(SessionModel).filter(SessionModel.user_id == user.id).delete()
    db.commit()

    return _create_session(db, user.id)


def get_current_session(
    request: Request, db: Session = Depends(get_db)
) -> SessionModel:
    raw_token = request.cookies.get(SESSION_COOKIE_NAME)
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    session = db.execute(
        select(SessionModel).where(
            SessionModel.token_hash == _hash_token(raw_token)
        )
    ).scalar_one_or_none()

    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session.",
        )

    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= datetime.now(timezone.utc):
        db.delete(session)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired.",
        )

    return session


def get_current_user(
    session: SessionModel = Depends(get_current_session),
) -> UserModel:
    if session.user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found for session.",
        )
    return session.user


def require_csrf(
    request: Request,
    session: SessionModel = Depends(get_current_session),
) -> UserModel:
    header_token = request.headers.get("X-CSRF-Token")
    if not header_token or not secrets.compare_digest(
        header_token, session.csrf_token
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid or missing CSRF token.",
        )
    return get_current_user(session)
