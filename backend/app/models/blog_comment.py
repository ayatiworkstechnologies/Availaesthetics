from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class BlogComment(Base):
    __tablename__ = "blog_comments"
    __table_args__ = (
        CheckConstraint(
            "moderation_status IN ('pending', 'approved', 'rejected', 'spam')",
            name="ck_blog_comments_moderation_status",
        ),
        Index(
            "ix_blog_comments_post_status_created",
            "blog_post_id",
            "moderation_status",
            "created_at",
        ),
        Index("ix_blog_comments_status_created", "moderation_status", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    blog_post_id: Mapped[int] = mapped_column(
        ForeignKey("blog_posts.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    visitor_name: Mapped[str] = mapped_column(String(100), nullable=False)
    visitor_email: Mapped[str] = mapped_column(String(254), nullable=False)
    website_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    comment: Mapped[str] = mapped_column(Text, nullable=False)
    moderation_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending", server_default="pending"
    )
    reviewed_by_admin_id: Mapped[int | None] = mapped_column(
        ForeignKey("admin_users.id", ondelete="RESTRICT"), nullable=True
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )
