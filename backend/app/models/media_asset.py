
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class MediaAsset(Base):
    __tablename__ = "media_assets"

    __table_args__ = (
        CheckConstraint(
            "scope IN ('global', 'location')",
            name="ck_media_assets_scope",
        ),
        CheckConstraint(
            """
            (scope = 'global' AND location_id IS NULL)
            OR
            (scope = 'location' AND location_id IS NOT NULL)
            """,
            name="ck_media_assets_scope_location",
        ),
        CheckConstraint(
            "status IN ('active', 'archived')",
            name="ck_media_assets_status",
        ),
        CheckConstraint(
            "file_size > 0",
            name="ck_media_assets_file_size",
        ),
        CheckConstraint(
            "width > 0 AND height > 0",
            name="ck_media_assets_dimensions",
        ),
        Index(
            "ix_media_assets_scope_location",
            "scope",
            "location_id",
        ),
        Index(
            "ix_media_assets_status_created_at",
            "status",
            "created_at",
        ),
    )

    # ==========================================
    # PRIMARY KEY
    # ==========================================

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    # ==========================================
    # MEDIA INFORMATION
    # ==========================================

    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    original_filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    storage_key: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
    )

    mime_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    file_size: Mapped[int] = mapped_column(
        BigInteger,
        nullable=False,
    )

    width: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    height: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    # ==========================================
    # ACCESSIBILITY AND SEO
    # ==========================================

    alt_text: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    caption: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # ==========================================
    # MEDIA SCOPE
    # ==========================================

    scope: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="global",
        server_default="global",
    )

    location_id: Mapped[int | None] = mapped_column(
        ForeignKey(
            "locations.id",
            ondelete="RESTRICT",
        ),
        nullable=True,
        index=True,
    )

    # ==========================================
    # ADMIN AUDIT
    # ==========================================

    uploaded_by: Mapped[int] = mapped_column(
        ForeignKey(
            "admin_users.id",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )

    # ==========================================
    # MEDIA STATUS
    # ==========================================

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="active",
        server_default="active",
    )

    # ==========================================
    # TIMESTAMPS
    # ==========================================

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now(),
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
