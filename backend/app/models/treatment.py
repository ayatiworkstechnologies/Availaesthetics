from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Treatment(Base):
    __tablename__ = "treatments"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(150), unique=True)
    subcategory_id: Mapped[int] = mapped_column(ForeignKey("treatment_categories.id"), index=True)
    published_subcategory_id: Mapped[int | None] = mapped_column(ForeignKey("treatment_categories.id"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)
    version: Mapped[int] = mapped_column(default=1)
    published_version: Mapped[int | None] = mapped_column()
    draft_content: Mapped[dict] = mapped_column(JSON)
    published_content: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))
    created_by: Mapped[int] = mapped_column(ForeignKey("admin_users.id"))
    updated_by: Mapped[int] = mapped_column(ForeignKey("admin_users.id"))
    published_by: Mapped[int | None] = mapped_column(ForeignKey("admin_users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())
    published_at: Mapped[datetime | None] = mapped_column(DateTime)

    deleted_at: Mapped[datetime | None] = mapped_column(DateTime, index=True)
