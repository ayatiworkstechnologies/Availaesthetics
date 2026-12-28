from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class BlogPost(Base):
    __tablename__ = "blog_posts"
    __table_args__ = (
        CheckConstraint(
            "status IN ('draft', 'published', 'unpublished', 'archived')",
            name="ck_blog_posts_status",
        ),
        Index("ix_blog_posts_public_listing", "status", "first_published_at", "id"),
        Index(
            "ix_blog_posts_homepage",
            "status",
            "published_show_on_homepage",
            "published_homepage_sort_order",
        ),
        Index("ix_blog_posts_admin_filters", "status", "category_id", "author_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Current editable identity and relations. All other editable fields live in
    # draft_content so a saved draft remains an atomic snapshot.
    draft_title: Mapped[str] = mapped_column(String(200), nullable=False)
    draft_slug: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    category_id: Mapped[int] = mapped_column(
        ForeignKey("blog_categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    author_id: Mapped[int] = mapped_column(
        ForeignKey("blog_authors.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    draft_content: Mapped[dict] = mapped_column(JSON, nullable=False)

    # Immutable-until-explicit-publish public snapshot and query columns.
    published_content: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    published_title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    published_slug: Mapped[str | None] = mapped_column(
        String(200), unique=True, nullable=True
    )
    published_category_id: Mapped[int | None] = mapped_column(
        ForeignKey("blog_categories.id", ondelete="RESTRICT"), nullable=True, index=True
    )
    published_category_slug: Mapped[str | None] = mapped_column(
        String(100), nullable=True, index=True
    )
    published_is_featured: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )
    published_show_on_homepage: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )
    published_homepage_sort_order: Mapped[int | None] = mapped_column(Integer, nullable=True)
    published_comments_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="0"
    )

    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="draft", server_default="draft", index=True
    )
    pre_archive_status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    draft_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default="1")
    published_version: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")

    created_by_admin_id: Mapped[int] = mapped_column(
        ForeignKey("admin_users.id", ondelete="RESTRICT"), nullable=False
    )
    updated_by_admin_id: Mapped[int] = mapped_column(
        ForeignKey("admin_users.id", ondelete="RESTRICT"), nullable=False
    )
    published_by_admin_id: Mapped[int | None] = mapped_column(
        ForeignKey("admin_users.id", ondelete="RESTRICT"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )
    first_published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    deleted_at: Mapped[datetime | None] = mapped_column(DateTime, index=True)
