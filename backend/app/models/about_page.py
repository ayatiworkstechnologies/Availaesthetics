
from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
)

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
)

from app.database import Base


# =====================================
# UTC TIMESTAMP HELPER
# =====================================

def utc_now() -> datetime:
    return datetime.now(timezone.utc)


# =====================================
# ABOUT US PAGE CMS MODEL
# =====================================

class AboutPage(Base):
    __tablename__ = "about_pages"

    # ---------------------------------
    # PRIMARY KEY
    # ---------------------------------

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
    )

    # ---------------------------------
    # GLOBAL BRAND PAGE
    # ---------------------------------

    scope: Mapped[str] = mapped_column(
        String(30),
        unique=True,
        nullable=False,
        default="global",
    )

    # ---------------------------------
    # DRAFT CONTENT
    # ---------------------------------

    draft_content: Mapped[dict | None] = (
        mapped_column(
            JSON,
            nullable=True,
        )
    )

    # ---------------------------------
    # PUBLISHED CONTENT
    # ---------------------------------

    published_content: Mapped[dict | None] = (
        mapped_column(
            JSON,
            nullable=True,
        )
    )

    # ---------------------------------
    # VERSION CONTROL
    # ---------------------------------

    draft_version: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    published_version: Mapped[int] = (
        mapped_column(
            Integer,
            nullable=False,
            default=0,
        )
    )

    # ---------------------------------
    # ADMIN AUDIT FIELDS
    # ---------------------------------

    updated_by_admin_id: Mapped[int | None] = (
        mapped_column(
            Integer,
            ForeignKey("admin_users.id"),
            nullable=True,
        )
    )

    published_by_admin_id: Mapped[int | None] = (
        mapped_column(
            Integer,
            ForeignKey("admin_users.id"),
            nullable=True,
        )
    )

    # ---------------------------------
    # TIMESTAMPS
    # ---------------------------------

    created_at: Mapped[datetime] = (
        mapped_column(
            DateTime(timezone=True),
            nullable=False,
            default=utc_now,
        )
    )

    updated_at: Mapped[datetime] = (
        mapped_column(
            DateTime(timezone=True),
            nullable=False,
            default=utc_now,
            onupdate=utc_now,
        )
    )

    published_at: Mapped[datetime | None] = (
        mapped_column(
            DateTime(timezone=True),
            nullable=True,
        )
    )
