from datetime import datetime, timezone
from typing import TYPE_CHECKING, Any
import uuid

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.form_version import FormVersionModel
    from app.models.response import ResponseModel
    from app.models.user import UserModel


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class FormModel(Base):
    __tablename__ = "forms"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
    )
    owner_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="draft"
    )
    accent_color: Mapped[str] = mapped_column(
        String(20), nullable=False, default="#262627"
    )
    questions: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, nullable=False, default=list
    )
    settings: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, nullable=True, default=dict
    )
    published_snapshot: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, nullable=True
    )
    published_version_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("form_versions.id", ondelete="SET NULL"),
        nullable=True,
    )
    published_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    has_unpublished_changes: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    view_count: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0
    )
    start_count: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=_utc_now,
        onupdate=_utc_now,
        index=True,
    )

    owner: Mapped["UserModel | None"] = relationship(
        "UserModel", back_populates="forms"
    )
    responses: Mapped[list["ResponseModel"]] = relationship(
        "ResponseModel",
        back_populates="form",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    versions: Mapped[list["FormVersionModel"]] = relationship(
        "FormVersionModel",
        foreign_keys="FormVersionModel.form_id",
        back_populates="form",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
