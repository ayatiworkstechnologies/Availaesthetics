import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models.admin_user import AdminUser
from app.models.blog_author import BlogAuthor
from app.models.blog_category import BlogCategory
from app.models.media_asset import MediaAsset
from app.schemas.blog import BlogPostContent, BlogPostDraftUpdate
from app.schemas.blog_author import BlogAuthorCreate, BlogAuthorUpdate
from app.schemas.blog_category import BlogCategoryCreate
from app.schemas.blog_page_settings import (
    BlogPageSettingsDraftUpdate,
    BlogPageSettingsContent,
)
from app.schemas.media import MediaUpdateRequest
from app.services.blog_author_service import (
    BlogAuthorConflictError,
    create_author,
    update_author,
)
from app.services.blog_category_service import (
    BlogCategoryConflictError,
    create_category,
)
from app.services.blog_page_settings_service import (
    get_public_settings,
    publish_settings,
    save_settings_draft,
)
from app.services.blog_service import (
    BlogConflictError,
    BlogValidationError,
    archive_blog,
    create_blog,
    delete_blog,
    get_public_blog,
    list_featured_blogs,
    list_admin_blogs,
    list_public_blogs,
    public_archives,
    publish_blog,
    restore_blog,
    save_blog_draft,
    unpublish_blog,
)
from app.services.media_usage_service import find_media_usage, is_media_published
from app.services.media_service import MediaConflictError, update_media_metadata
from tests.blog_test_utils import make_engine, seed_core, valid_content


@pytest.fixture
def blog_db():
    engine = make_engine()
    with Session(engine, expire_on_commit=False) as db:
        admin, _location, category, author = seed_core(db)
        yield db, admin, category, author
    engine.dispose()


def content(category, author, slug="safe-article", **changes):
    return BlogPostContent.model_validate(valid_content(category.id, author.id, slug, **changes))


def test_create_publish_and_snapshot_isolation(blog_db):
    db, admin, category, author = blog_db
    created = create_blog(db, content(category, author), admin.id)
    assert created.status == "draft"
    published = publish_blog(db, created.id, 1, admin.id)
    assert published.status == "published"

    changed = content(category, author, title="Unpublished title")
    saved = save_blog_draft(
        db,
        created.id,
        BlogPostDraftUpdate(expected_draft_version=1, content=changed),
        admin.id,
    )
    assert saved.draft_content["title"] == "Unpublished title"
    assert saved.published_content["title"] == "Safe article"
    assert get_public_blog(db, "safe-article").title == "Safe article"


def test_version_conflict_and_slug_freeze(blog_db):
    db, admin, category, author = blog_db
    created = create_blog(db, content(category, author), admin.id)
    with pytest.raises(BlogConflictError):
        save_blog_draft(
            db,
            created.id,
            BlogPostDraftUpdate(expected_draft_version=99, content=content(category, author)),
            admin.id,
        )
    publish_blog(db, created.id, 1, admin.id)
    changed_slug = content(category, author, slug="changed-slug")
    save_blog_draft(
        db,
        created.id,
        BlogPostDraftUpdate(expected_draft_version=1, content=changed_slug),
        admin.id,
    )
    with pytest.raises(BlogValidationError):
        publish_blog(db, created.id, 2, admin.id)


def test_unpublish_archive_and_restore_are_not_public(blog_db):
    db, admin, category, author = blog_db
    created = create_blog(db, content(category, author), admin.id)
    publish_blog(db, created.id, 1, admin.id)
    assert list_public_blogs(db).total == 1
    unpublish_blog(db, created.id)
    assert list_public_blogs(db).total == 0
    archived = archive_blog(db, created.id)
    assert archived.status == "archived"
    restored = restore_blog(db, created.id)
    assert restored.status == "unpublished"
    assert list_public_blogs(db).total == 0


def test_homepage_limit_and_deterministic_order(blog_db):
    db, admin, category, author = blog_db
    for index in range(3):
        item = content(
            category,
            author,
            slug=f"article-{index}",
            title=f"Article {index}",
            show_on_homepage=True,
            homepage_sort_order=3 - index,
        )
        created = create_blog(db, item, admin.id)
        publish_blog(db, created.id, 1, admin.id)
    assert [item.title for item in list_featured_blogs(db)] == [
        "Article 2",
        "Article 1",
        "Article 0",
    ]
    fourth = create_blog(
        db,
        content(
            category,
            author,
            slug="article-4",
            show_on_homepage=True,
            homepage_sort_order=4,
        ),
        admin.id,
    )
    with pytest.raises(BlogValidationError):
        publish_blog(db, fourth.id, 1, admin.id)


def test_featured_badge_is_independent_from_homepage_visibility(blog_db):
    db, admin, category, author = blog_db
    featured_only = create_blog(
        db,
        content(category, author, is_featured=True),
        admin.id,
    )
    publish_blog(db, featured_only.id, 1, admin.id)
    listing = list_public_blogs(db)
    assert listing.items[0].is_featured is True
    assert list_featured_blogs(db) == []


def test_article_social_links_require_safe_logo_and_https_url(blog_db):
    _db, _admin, category, author = blog_db
    with pytest.raises(ValidationError):
        content(
            category,
            author,
            social_links=[
                {
                    "logo": "/api/media/1",
                    "logo_alt": "Facebook",
                    "url": "http://unsafe.example.com",
                }
            ],
        )
    with pytest.raises(ValidationError):
        content(
            category,
            author,
            social_links=[
                {
                    "logo": "https://unsafe.example.com/logo.png",
                    "logo_alt": "Facebook",
                    "url": "https://www.facebook.com/availaesthetics",
                }
            ],
        )


def test_homepage_cards_follow_published_snapshot_and_lifecycle(blog_db):
    db, admin, category, author = blog_db
    created = create_blog(
        db,
        content(
            category,
            author,
            title="Published homepage title",
            show_on_homepage=True,
            homepage_sort_order=1,
        ),
        admin.id,
    )
    publish_blog(db, created.id, 1, admin.id)
    assert [item.title for item in list_featured_blogs(db)] == [
        "Published homepage title"
    ]

    saved = save_blog_draft(
        db,
        created.id,
        BlogPostDraftUpdate(
            expected_draft_version=1,
            content=content(
                category,
                author,
                title="Draft-only homepage title",
                show_on_homepage=True,
                homepage_sort_order=1,
            ),
        ),
        admin.id,
    )
    assert saved.draft_version == 2
    assert [item.title for item in list_featured_blogs(db)] == [
        "Published homepage title"
    ]

    publish_blog(db, created.id, 2, admin.id)
    assert [item.title for item in list_featured_blogs(db)] == [
        "Draft-only homepage title"
    ]

    save_blog_draft(
        db,
        created.id,
        BlogPostDraftUpdate(
            expected_draft_version=2,
            content=content(
                category,
                author,
                title="Hidden after republish",
                show_on_homepage=False,
                homepage_sort_order=None,
            ),
        ),
        admin.id,
    )
    assert [item.title for item in list_featured_blogs(db)] == [
        "Draft-only homepage title"
    ]
    publish_blog(db, created.id, 3, admin.id)
    assert list_featured_blogs(db) == []

    save_blog_draft(
        db,
        created.id,
        BlogPostDraftUpdate(
            expected_draft_version=3,
            content=content(
                category,
                author,
                title="Visible again",
                show_on_homepage=True,
                homepage_sort_order=1,
            ),
        ),
        admin.id,
    )
    publish_blog(db, created.id, 4, admin.id)
    assert len(list_featured_blogs(db)) == 1
    unpublish_blog(db, created.id)
    assert list_featured_blogs(db) == []
    archive_blog(db, created.id)
    assert restore_blog(db, created.id).status == "unpublished"
    assert list_featured_blogs(db) == []


def test_admin_filters_pagination_archives_and_adjacent_navigation(blog_db):
    db, admin, category, author = blog_db
    ids = []
    for index in range(3):
        created = create_blog(
            db,
            content(
                category,
                author,
                slug=f"filter-article-{index}",
                title=f"Filter Article {index}",
                is_featured=index == 1,
            ),
            admin.id,
        )
        publish_blog(db, created.id, 1, admin.id)
        ids.append(created.id)
    result = list_admin_blogs(
        db,
        page=1,
        page_size=2,
        search="Filter Article",
        category_id=category.id,
        author_id=author.id,
        status="published",
        is_featured=None,
        show_on_homepage=None,
    )
    assert result.total == 3
    assert len(result.items) == 2
    assert result.items[0].cover_image.startswith("/avail/")
    assert result.total_pages == 2
    assert result.counts["published"] == 3
    assert public_archives(db)[0]["count"] == 3
    middle = get_public_blog(db, "filter-article-1")
    assert {middle.previous["slug"], middle.next["slug"]} == {
        "filter-article-0",
        "filter-article-2",
    }


def test_category_author_and_settings_management(blog_db):
    db, admin, _category, _author = blog_db
    created_category = create_category(
        db,
        BlogCategoryCreate(name="Wellness", slug="wellness"),
    )
    with pytest.raises(BlogCategoryConflictError):
        create_category(
            db,
            BlogCategoryCreate(name="Another", slug="wellness"),
        )
    created_author = create_author(
        db,
        BlogAuthorCreate(name="Author", slug="author", designation="Editor"),
    )
    updated_author = update_author(
        db,
        created_author.id,
        BlogAuthorUpdate(biography="Updated biography", is_active=False),
    )
    assert updated_author.biography == "Updated biography"
    assert updated_author.is_active is False
    with pytest.raises(BlogAuthorConflictError):
        create_author(db, BlogAuthorCreate(name="Duplicate", slug="author"))

    settings_content = BlogPageSettingsContent(
        page_heading="Blogs",
        desktop_hero_image="/avail/about/about-hero.jpg",
        mobile_hero_image="/avail/home/hero-mobile.png",
        hero_image_alt="Avail Aesthetics blog banner",
        seo_title="Blogs | Avail Aesthetics MD",
        meta_description="Published educational articles from Avail Aesthetics MD.",
    )
    saved = save_settings_draft(
        db,
        BlogPageSettingsDraftUpdate(expected_draft_version=0, content=settings_content),
        admin.id,
    )
    assert saved.draft_version == 1
    published = publish_settings(db, 1, admin.id)
    assert published.published_version == 1
    assert get_public_settings(db).page_heading == "Blogs"
    with pytest.raises(BlogConflictError):
        publish_settings(db, 1, admin.id)


def test_published_category_and_author_are_snapshot_safe(blog_db):
    db, admin, category, author = blog_db
    created = create_blog(db, content(category, author), admin.id)
    publish_blog(db, created.id, 1, admin.id)
    category.name = "Changed category"
    category.slug = "changed-category"
    author.name = "Changed author"
    db.commit()
    public = get_public_blog(db, "safe-article")
    assert public.category["name"] == "Skin"
    assert public.author["name"] == "Editorial Team"
    assert list_public_blogs(db, category_slug="skin").total == 1
    assert list_public_blogs(db, category_slug="changed-category").total == 0


def test_blog_media_is_public_only_while_article_is_published():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine, expire_on_commit=False) as db:
        admin = AdminUser(
            full_name="Admin",
            email="admin@example.invalid",
            password_hash="test",
            role="super_admin",
            is_active=True,
        )
        category = BlogCategory(name="Skin", slug="skin", is_active=True)
        author = BlogAuthor(name="Editorial", slug="editorial", is_active=True)
        db.add_all([admin, category, author])
        db.commit()
        media = MediaAsset(
            title="Cover",
            original_filename="cover.png",
            storage_key="test/cover.png",
            mime_type="image/png",
            file_size=100,
            width=100,
            height=100,
            scope="global",
            uploaded_by=admin.id,
            status="active",
        )
        social_logo = MediaAsset(
            title="Facebook logo",
            original_filename="facebook.png",
            storage_key="test/facebook.png",
            mime_type="image/png",
            file_size=100,
            width=100,
            height=100,
            scope="global",
            uploaded_by=admin.id,
            status="active",
        )
        db.add_all([media, social_logo])
        db.commit()
        post_content = content(
            category,
            author,
            cover_image=f"/api/media/{media.id}",
            social_links=[
                {
                    "logo": f"/api/media/{social_logo.id}",
                    "logo_alt": "Facebook",
                    "url": "https://www.facebook.com/availaesthetics",
                }
            ],
        )
        created = create_blog(db, post_content, admin.id)
        assert not is_media_published(db, media.id)
        assert not is_media_published(db, social_logo.id)
        assert {item.reference_type for item in find_media_usage(db, media.id)} == {"draft"}
        assert {item.field for item in find_media_usage(db, social_logo.id)} == {
            "social_links[0].logo"
        }
        with pytest.raises(MediaConflictError):
            update_media_metadata(db, media.id, MediaUpdateRequest(status="archived"))
        publish_blog(db, created.id, 1, admin.id)
        assert is_media_published(db, media.id)
        assert is_media_published(db, social_logo.id)
        assert get_public_blog(db, "safe-article").social_links[0].logo_alt == "Facebook"
        unpublish_blog(db, created.id)
        assert not is_media_published(db, media.id)
        assert not is_media_published(db, social_logo.id)
        assert find_media_usage(db, media.id)
    engine.dispose()


def test_deleting_draft_releases_media_reference_without_deleting_asset():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine, expire_on_commit=False) as db:
        admin = AdminUser(
            full_name="Admin",
            email="delete-media@example.invalid",
            password_hash="test",
            role="super_admin",
            is_active=True,
        )
        category = BlogCategory(name="Skin", slug="skin-delete", is_active=True)
        author = BlogAuthor(name="Editorial", slug="editorial-delete", is_active=True)
        db.add_all([admin, category, author])
        db.commit()
        media = MediaAsset(
            title="Draft Cover",
            original_filename="draft-cover.png",
            storage_key="test/draft-cover.png",
            mime_type="image/png",
            file_size=100,
            width=100,
            height=100,
            scope="global",
            uploaded_by=admin.id,
            status="active",
        )
        db.add(media)
        db.commit()
        media_id = media.id
        created = create_blog(
            db,
            content(category, author, slug="delete-media", cover_image=f"/api/media/{media_id}"),
            admin.id,
        )
        assert find_media_usage(db, media_id)

        delete_blog(db, created.id, created.draft_version)

        assert db.get(MediaAsset, media_id) is not None
        assert find_media_usage(db, media_id) == []
    engine.dispose()


@pytest.mark.parametrize(
    "bad_node",
    [
        {"type": "script", "attrs": {"src": "https://evil.invalid"}},
        {"type": "html", "text": "<script>alert(1)</script>"},
        {
            "type": "paragraph",
            "content": [
                {
                    "type": "text",
                    "text": "unsafe",
                    "marks": [{"type": "link", "attrs": {"href": "javascript:alert(1)"}}],
                }
            ],
        },
    ],
)
def test_unsafe_structured_content_is_rejected(blog_db, bad_node):
    _db, _admin, category, author = blog_db
    payload = valid_content(category.id, author.id)
    payload["article_content"] = {"type": "doc", "content": [bad_node]}
    with pytest.raises(ValidationError):
        BlogPostContent.model_validate(payload)
