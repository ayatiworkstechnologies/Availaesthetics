from contextlib import contextmanager

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models.admin_user import AdminUser
from app.models.blog_author import BlogAuthor
from app.models.blog_category import BlogCategory
from app.models.blog_comment import BlogComment
from app.models.blog_page_settings import BlogPageSettings
from app.models.blog_post import BlogPost


BLOG_TABLES = [
    AdminUser.__table__,
    BlogCategory.__table__,
    BlogAuthor.__table__,
    BlogPageSettings.__table__,
    BlogPost.__table__,
    BlogComment.__table__,
]


def make_engine():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=OFF")
        cursor.close()

    Base.metadata.create_all(engine, tables=BLOG_TABLES)
    return engine


def seed_core(db: Session):
    super_admin = AdminUser(
        full_name="Test Super Admin",
        email="super@example.invalid",
        password_hash="test-only",
        role="super_admin",
        is_active=True,
    )
    location_admin = AdminUser(
        full_name="Test Location Admin",
        email="location@example.invalid",
        password_hash="test-only",
        role="location_admin",
        is_active=True,
    )
    category = BlogCategory(name="Skin", slug="skin", sort_order=1, is_active=True)
    author = BlogAuthor(name="Editorial Team", slug="editorial-team", is_active=True)
    db.add_all([super_admin, location_admin, category, author])
    db.commit()
    return super_admin, location_admin, category, author


def valid_content(category_id: int, author_id: int, slug: str = "safe-article", **changes):
    value = {
        "title": "Safe article",
        "slug": slug,
        "category_id": category_id,
        "author_id": author_id,
        "short_description": "A concise approved description.",
        "cover_image": "/avail/home/blogs/skin-texture.png",
        "cover_image_alt": "Abstract skin texture",
        "article_content": {
            "type": "doc",
            "content": [
                {
                    "type": "quickSummary",
                    "content": [
                        {
                            "type": "paragraph",
                            "content": [{"type": "text", "text": "Summary."}],
                        }
                    ],
                },
                {
                    "type": "heading",
                    "attrs": {"level": 2},
                    "content": [{"type": "text", "text": "Details"}],
                },
                {
                    "type": "paragraph",
                    "content": [
                        {
                            "type": "text",
                            "text": "Read more",
                            "marks": [{"type": "link", "attrs": {"href": "https://example.com"}}],
                        }
                    ],
                },
            ],
        },
        "is_featured": False,
        "show_on_homepage": False,
        "homepage_sort_order": None,
        "seo_title": "Safe article | Avail Aesthetics MD",
        "meta_description": "A safe article used only by isolated automated tests.",
        "canonical_url": f"/blog/{slug}/",
        "original_legacy_url": None,
        "social_image": None,
        "social_links": [],
        "comments_enabled": False,
    }
    value.update(changes)
    return value
