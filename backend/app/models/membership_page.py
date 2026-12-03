
from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    func,
    text,
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class MembershipPage(Base):
    """
    Global Membership marketing page CMS.

    Keeps drafts and published content separate.
    Testimonials are managed by Homepage CMS.
    """

    __tablename__ = "membership_pages"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
    )

    scope: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        unique=True,
        default="global",
    )

    draft_content: Mapped[dict[str, Any] | None] = (
        mapped_column(
            JSON,
            nullable=True,
        )
    )

    published_content: Mapped[
        dict[str, Any] | None
    ] = mapped_column(
        JSON,
        nullable=True,
    )

    draft_version: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )

    published_version: Mapped[int] = (
        mapped_column(
            Integer,
            nullable=False,
            default=0,
            server_default=text("0"),
        )
    )

    updated_by_admin_id: Mapped[
        int | None
    ] = mapped_column(
        Integer,
        ForeignKey(
            "admin_users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    published_by_admin_id: Mapped[
        int | None
    ] = mapped_column(
        Integer,
        ForeignKey(
            "admin_users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    created_at: Mapped[datetime] = (
        mapped_column(
            DateTime,
            nullable=False,
            server_default=func.now(),
        )
    )

    updated_at: Mapped[datetime] = (
        mapped_column(
            DateTime,
            nullable=False,
            server_default=func.now(),
            onupdate=func.now(),
        )
    )

    published_at: Mapped[
        datetime | None
    ] = mapped_column(
        DateTime,
        nullable=True,
    )
