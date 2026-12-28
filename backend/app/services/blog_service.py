from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone
from typing import Any

from pydantic import ValidationError
from sqlalchemy import and_, extract, func, or_, select
from sqlalchemy.orm import Session

from app.models.blog_author import BlogAuthor
from app.models.blog_category import BlogCategory
from app.models.blog_comment import BlogComment
from app.models.blog_post import BlogPost
from app.models.media_asset import MediaAsset
from app.schemas.blog import (
    BlogPostAdminListResponse,
    BlogPostAdminResponse,
    BlogPostAdminSummary,
    BlogPostContent,
    BlogPostDraftUpdate,
    PublicBlogCard,
    PublicBlogDetail,
    PublicBlogListResponse,
    iter_article_media_paths,
    media_id_from_path,
)


def utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class BlogNotFoundError(Exception):
    pass


class BlogConflictError(Exception):
    pass


class BlogValidationError(Exception):
    def __init__(self, issues: list[str]):
        super().__init__("Blog post is not ready to publish.")
        self.issues = issues


def _has_publication_history(post: BlogPost) -> bool:
    return any(
        (
            post.published_content is not None,
            post.published_version != 0,
            post.published_slug is not None,
            post.first_published_at is not None,
            post.published_at is not None,
            post.published_by_admin_id is not None,
        )
    )


def _can_delete(post: BlogPost) -> bool:
    return post.deleted_at is None and post.status != "published"


def _admin_response(post: BlogPost) -> BlogPostAdminResponse:
    return BlogPostAdminResponse(
        id=post.id,
        draft_content=post.draft_content,
        published_content=post.published_content,
        status=post.status,
        draft_version=post.draft_version,
        published_version=post.published_version,
        created_at=post.created_at,
        updated_at=post.updated_at,
        first_published_at=post.first_published_at,
        published_at=post.published_at,
        published_slug=post.published_slug,
        can_delete=_can_delete(post),
    )


def _media_ids(content: BlogPostContent) -> set[int]:
    paths = [content.cover_image, content.social_image]
    paths.extend(link.logo for link in content.social_links)
    paths.extend(iter_article_media_paths(content.article_content))
    return {media_id for path in paths if (media_id := media_id_from_path(path)) is not None}


def validate_global_media(db: Session, media_ids: set[int]) -> None:
    if not media_ids:
        return
    media = list(
        db.scalars(
            select(MediaAsset).where(MediaAsset.id.in_(media_ids)).with_for_update()
        ).all()
    )
    valid_ids = {
        item.id for item in media if item.status == "active" and item.scope == "global"
    }
    missing = sorted(media_ids - valid_ids)
    if missing:
        raise BlogValidationError(
            [f"Media {media_id} must exist as active global media." for media_id in missing]
        )


def _relations(db: Session, content: BlogPostContent, *, lock: bool = False):
    category_statement = select(BlogCategory).where(BlogCategory.id == content.category_id)
    author_statement = select(BlogAuthor).where(BlogAuthor.id == content.author_id)
    if lock:
        category_statement = category_statement.with_for_update()
        author_statement = author_statement.with_for_update()
    category = db.scalar(category_statement)
    author = db.scalar(author_statement)
    issues = []
    if category is None or not category.is_active:
        issues.append("Category must exist and be active.")
    if author is None or not author.is_active:
        issues.append("Author must exist and be active.")
    if issues:
        raise BlogValidationError(issues)
    return category, author


def _validate_draft(db: Session, content: BlogPostContent, *, lock: bool = False):
    category, author = _relations(db, content, lock=lock)
    validate_global_media(db, _media_ids(content))
    return category, author


def create_blog(db: Session, content: BlogPostContent, admin_id: int) -> BlogPostAdminResponse:
    _validate_draft(db, content, lock=True)
    if db.scalar(select(BlogPost.id).where(BlogPost.draft_slug == content.slug)) is not None:
        raise BlogConflictError("A blog draft with this slug already exists.")
    post = BlogPost(
        draft_title=content.title,
        draft_slug=content.slug,
        category_id=content.category_id,
        author_id=content.author_id,
        draft_content=content.model_dump(mode="json"),
        status="draft",
        draft_version=1,
        created_by_admin_id=admin_id,
        updated_by_admin_id=admin_id,
    )
    try:
        db.add(post)
        db.commit()
        db.refresh(post)
        return _admin_response(post)
    except Exception:
        db.rollback()
        raise


def get_blog(db: Session, post_id: int) -> BlogPostAdminResponse:
    post = db.get(BlogPost, post_id)
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Blog post not found.")
    return _admin_response(post)


def save_blog_draft(
    db: Session, post_id: int, payload: BlogPostDraftUpdate, admin_id: int
) -> BlogPostAdminResponse:
    post = db.scalar(select(BlogPost).where(BlogPost.id == post_id).with_for_update())
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Blog post not found.")
    if post.status == "archived":
        raise BlogConflictError("Restore the archived blog before editing it.")
    if post.draft_version != payload.expected_draft_version:
        raise BlogConflictError("Draft version conflict. Refresh before saving.")
    duplicate = db.scalar(
        select(BlogPost.id).where(
            BlogPost.draft_slug == payload.content.slug, BlogPost.id != post.id
        )
    )
    if duplicate is not None:
        raise BlogConflictError("A blog draft with this slug already exists.")
    _validate_draft(db, payload.content, lock=True)
    post.draft_title = payload.content.title
    post.draft_slug = payload.content.slug
    post.category_id = payload.content.category_id
    post.author_id = payload.content.author_id
    post.draft_content = payload.content.model_dump(mode="json")
    post.draft_version += 1
    post.updated_by_admin_id = admin_id
    try:
        db.commit()
        db.refresh(post)
        return _admin_response(post)
    except Exception:
        db.rollback()
        raise


def _publication_snapshot(
    content: BlogPostContent, category: BlogCategory, author: BlogAuthor
) -> dict[str, Any]:
    snapshot = deepcopy(content.model_dump(mode="json"))
    snapshot["category"] = {
        "id": category.id,
        "name": category.name,
        "slug": category.slug,
        "description": category.description,
    }
    snapshot["author"] = {
        "id": author.id,
        "name": author.name,
        "slug": author.slug,
        "designation": author.designation,
        "biography": author.biography,
        "profile_image": (
            f"/api/media/{author.profile_image_id}" if author.profile_image_id else None
        ),
        "profile_image_alt": author.profile_image_alt,
    }
    return snapshot


def publish_blog(
    db: Session, post_id: int, expected_draft_version: int, admin_id: int
) -> BlogPostAdminResponse:
    post = db.scalar(select(BlogPost).where(BlogPost.id == post_id).with_for_update())
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Blog post not found.")
    if post.status == "archived":
        raise BlogConflictError("Restore the archived blog before publishing it.")
    if post.draft_version != expected_draft_version:
        raise BlogConflictError("Draft version conflict. Refresh before publishing.")
    if post.published_version == post.draft_version and post.status == "published":
        raise BlogConflictError("This draft version is already published.")
    try:
        content = BlogPostContent.model_validate(post.draft_content)
    except ValidationError as error:
        raise BlogValidationError([item["msg"] for item in error.errors()]) from error
    if not content.cover_image:
        raise BlogValidationError(["Select a cover image before publishing."])
    if content.show_on_homepage:
        # A deterministic global database mutex makes the three-slot check
        # safe even when two different posts are published concurrently.
        db.scalar(
            select(BlogCategory.id)
            .order_by(BlogCategory.id)
            .limit(1)
            .with_for_update()
        )
    category, author = _validate_draft(db, content, lock=True)
    if post.published_slug and post.published_slug != content.slug:
        raise BlogValidationError(
            ["Published slugs are frozen until a redirect table is implemented."]
        )
    duplicate = db.scalar(
        select(BlogPost.id).where(
            BlogPost.published_slug == content.slug, BlogPost.id != post.id
        )
    )
    if duplicate is not None:
        raise BlogValidationError(["Published slug is already in use."])
    if content.show_on_homepage:
        homepage_ids = list(
            db.scalars(
                select(BlogPost.id)
                .where(
                    BlogPost.status == "published",
                    BlogPost.published_show_on_homepage.is_(True),
                    BlogPost.id != post.id,
                )
                .order_by(BlogPost.id)
                .with_for_update()
            ).all()
        )
        if len(homepage_ids) >= 3:
            raise BlogValidationError(["The homepage can contain at most three blogs."])
    now = utc_now()
    post.published_content = _publication_snapshot(content, category, author)
    post.published_title = content.title
    post.published_slug = content.slug
    post.published_category_id = content.category_id
    post.published_category_slug = category.slug
    post.published_is_featured = content.is_featured
    post.published_show_on_homepage = content.show_on_homepage
    post.published_homepage_sort_order = content.homepage_sort_order
    post.published_comments_enabled = content.comments_enabled
    post.status = "published"
    post.published_version = post.draft_version
    post.published_by_admin_id = admin_id
    post.published_at = now
    post.first_published_at = post.first_published_at or now
    try:
        db.commit()
        db.refresh(post)
        return _admin_response(post)
    except Exception:
        db.rollback()
        raise


def unpublish_blog(db: Session, post_id: int) -> BlogPostAdminResponse:
    post = db.scalar(select(BlogPost).where(BlogPost.id == post_id).with_for_update())
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Blog post not found.")
    if post.status != "published":
        raise BlogConflictError("Only a published blog can be unpublished.")
    post.status = "unpublished"
    try:
        db.commit()
        db.refresh(post)
        return _admin_response(post)
    except Exception:
        db.rollback()
        raise


def archive_blog(db: Session, post_id: int) -> BlogPostAdminResponse:
    post = db.scalar(select(BlogPost).where(BlogPost.id == post_id).with_for_update())
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Blog post not found.")
    if post.status == "archived":
        raise BlogConflictError("Blog post is already archived.")
    post.pre_archive_status = post.status
    post.status = "archived"
    try:
        db.commit()
        db.refresh(post)
        return _admin_response(post)
    except Exception:
        db.rollback()
        raise


def restore_blog(db: Session, post_id: int) -> BlogPostAdminResponse:
    post = db.scalar(select(BlogPost).where(BlogPost.id == post_id).with_for_update())
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Blog post not found.")
    if post.status != "archived":
        raise BlogConflictError("Only an archived blog can be restored.")
    # Restoration never republishes implicitly.
    post.status = "unpublished" if post.published_content else "draft"
    post.pre_archive_status = None
    try:
        db.commit()
        db.refresh(post)
        return _admin_response(post)
    except Exception:
        db.rollback()
        raise


def delete_blog(db: Session, post_id: int, expected_draft_version: int) -> None:
    post = db.scalar(select(BlogPost).where(BlogPost.id == post_id).with_for_update())
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Blog post not found.")
    if post.draft_version != expected_draft_version:
        raise BlogConflictError("Draft version conflict. Refresh before deleting.")
    if not _can_delete(post):
        raise BlogConflictError(
            "Unpublish this article before deleting it."
        )
    comment_count = db.scalar(
        select(func.count(BlogComment.id)).where(BlogComment.blog_post_id == post.id)
    ) or 0
    try:
        if comment_count or _has_publication_history(post):
            post.deleted_at = datetime.now(timezone.utc).replace(tzinfo=None)
            post.status = "archived"
        else:
            db.delete(post)
        db.commit()
    except Exception:
        db.rollback()
        raise


def list_admin_blogs(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None = None,
    category_id: int | None = None,
    author_id: int | None = None,
    status: str | None = None,
    is_featured: bool | None = None,
    show_on_homepage: bool | None = None,
    sort: str = "updated_desc",
) -> BlogPostAdminListResponse:
    conditions = [BlogPost.deleted_at.is_(None)]
    if search:
        conditions.append(BlogPost.draft_title.contains(search.strip(), autoescape=True))
    if category_id:
        conditions.append(BlogPost.category_id == category_id)
    if author_id:
        conditions.append(BlogPost.author_id == author_id)
    if status:
        conditions.append(BlogPost.status == status)
    if is_featured is not None:
        conditions.append(BlogPost.published_is_featured.is_(is_featured))
    if show_on_homepage is not None:
        conditions.append(BlogPost.published_show_on_homepage.is_(show_on_homepage))
    total = db.scalar(select(func.count(BlogPost.id)).where(*conditions)) or 0
    order_map = {
        "updated_asc": (BlogPost.updated_at.asc(), BlogPost.id.asc()),
        "title_asc": (BlogPost.draft_title.asc(), BlogPost.id.asc()),
        "title_desc": (BlogPost.draft_title.desc(), BlogPost.id.desc()),
        "published_desc": (BlogPost.published_at.desc(), BlogPost.id.desc()),
    }
    ordering = order_map.get(sort, (BlogPost.updated_at.desc(), BlogPost.id.desc()))
    posts = list(
        db.scalars(
            select(BlogPost)
            .where(*conditions)
            .order_by(*ordering)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    grouped = dict(
        db.execute(select(BlogPost.status, func.count(BlogPost.id)).where(BlogPost.deleted_at.is_(None)).group_by(BlogPost.status)).all()
    )
    counts = {name: int(grouped.get(name, 0)) for name in ("draft", "published", "unpublished", "archived")}
    counts["total"] = sum(counts.values())
    return BlogPostAdminListResponse(
        items=[
            BlogPostAdminSummary(
                id=post.id,
                title=post.draft_title,
                slug=post.draft_slug,
                cover_image=post.draft_content["cover_image"],
                category_id=post.category_id,
                author_id=post.author_id,
                status=post.status,
                is_featured=bool(post.draft_content.get("is_featured", False)),
                show_on_homepage=bool(post.draft_content.get("show_on_homepage", False)),
                draft_version=post.draft_version,
                published_version=post.published_version,
                updated_at=post.updated_at,
                published_at=post.published_at,
                published_slug=post.published_slug,
                can_delete=_can_delete(post),
            )
            for post in posts
        ],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
        counts=counts,
    )


def _approved_comment_count(db: Session, post_id: int) -> int:
    return db.scalar(
        select(func.count(BlogComment.id)).where(
            BlogComment.blog_post_id == post_id,
            BlogComment.moderation_status == "approved",
        )
    ) or 0


def _cover_alt(db: Session, content: dict[str, Any]) -> str:
    if alt := content.get("cover_image_alt"):
        return alt
    asset_id = media_id_from_path(content["cover_image"])
    asset = db.get(MediaAsset, asset_id) if asset_id is not None else None
    return (asset.alt_text or "") if asset else ""


def _public_card(db: Session, post: BlogPost) -> PublicBlogCard:
    content = post.published_content or {}
    return PublicBlogCard(
        slug=post.published_slug,
        title=content["title"],
        short_description=content["short_description"],
        cover_image=content["cover_image"],
        cover_image_alt=_cover_alt(db, content),
        is_featured=content["is_featured"],
        published_at=post.first_published_at,
        category=content["category"],
        author=content["author"],
        approved_comment_count=_approved_comment_count(db, post.id),
    )


def list_public_blogs(
    db: Session,
    *,
    page: int = 1,
    page_size: int = 6,
    category_slug: str | None = None,
    archive_year: int | None = None,
    archive_month: int | None = None,
) -> PublicBlogListResponse:
    conditions = [BlogPost.status == "published"]
    statement = select(BlogPost)
    count_statement = select(func.count(BlogPost.id))
    if category_slug:
        conditions.append(BlogPost.published_category_slug == category_slug)
    if archive_year:
        conditions.append(extract("year", BlogPost.first_published_at) == archive_year)
    if archive_month:
        conditions.append(extract("month", BlogPost.first_published_at) == archive_month)
    total = db.scalar(count_statement.where(*conditions)) or 0
    posts = list(
        db.scalars(
            statement.where(*conditions)
            .order_by(BlogPost.first_published_at.desc(), BlogPost.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return PublicBlogListResponse(
        items=[_public_card(db, post) for post in posts],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


def list_featured_blogs(db: Session) -> list[PublicBlogCard]:
    posts = list(
        db.scalars(
            select(BlogPost)
            .where(
                BlogPost.status == "published",
                BlogPost.published_show_on_homepage.is_(True),
            )
            .order_by(
                BlogPost.published_homepage_sort_order.asc(),
                BlogPost.published_at.desc(),
                BlogPost.id.desc(),
            )
            .limit(3)
        ).all()
    )
    return [_public_card(db, post) for post in posts]


def get_public_blog(db: Session, slug: str) -> PublicBlogDetail:
    post = db.scalar(
        select(BlogPost).where(
            BlogPost.status == "published", BlogPost.published_slug == slug
        )
    )
    if post is None or post.deleted_at is not None:
        raise BlogNotFoundError("Published blog post not found.")
    content = post.published_content or {}
    older = db.scalar(
        select(BlogPost)
        .where(
            BlogPost.status == "published",
            or_(
                BlogPost.first_published_at < post.first_published_at,
                and_(
                    BlogPost.first_published_at == post.first_published_at,
                    BlogPost.id < post.id,
                ),
            ),
        )
        .order_by(BlogPost.first_published_at.desc(), BlogPost.id.desc())
        .limit(1)
    )
    newer = db.scalar(
        select(BlogPost)
        .where(
            BlogPost.status == "published",
            or_(
                BlogPost.first_published_at > post.first_published_at,
                and_(
                    BlogPost.first_published_at == post.first_published_at,
                    BlogPost.id > post.id,
                ),
            ),
        )
        .order_by(BlogPost.first_published_at.asc(), BlogPost.id.asc())
        .limit(1)
    )
    adjacent = lambda item: (
        {"slug": item.published_slug, "title": item.published_title, "category_slug": item.published_content["category"]["slug"]}
        if item else None
    )
    return PublicBlogDetail(
        slug=post.published_slug,
        title=content["title"],
        short_description=content["short_description"],
        cover_image=content["cover_image"],
        cover_image_alt=_cover_alt(db, content),
        article_content=content["article_content"],
        is_featured=content["is_featured"],
        comments_enabled=content["comments_enabled"],
        social_links=content.get("social_links", []),
        seo={
            "title": content.get("seo_title") or content["title"],
            "description": content.get("meta_description") or content.get("short_description") or None,
            "canonical_url": content.get("canonical_url"),
            "original_legacy_url": content.get("original_legacy_url"),
            "social_image": content.get("social_image") or content.get("cover_image"),
        },
        category=content["category"],
        author=content["author"],
        published_at=post.first_published_at,
        updated_at=post.published_at,
        approved_comment_count=_approved_comment_count(db, post.id),
        previous=adjacent(older),
        next=adjacent(newer),
    )


def public_archives(db: Session) -> list[dict[str, int]]:
    rows = db.execute(
        select(
            extract("year", BlogPost.first_published_at).label("year"),
            extract("month", BlogPost.first_published_at).label("month"),
            func.count(BlogPost.id).label("count"),
        )
        .where(BlogPost.status == "published")
        .group_by(
            extract("year", BlogPost.first_published_at),
            extract("month", BlogPost.first_published_at),
        )
        .order_by(
            extract("year", BlogPost.first_published_at).desc(),
            extract("month", BlogPost.first_published_at).desc(),
        )
    ).all()
    return [{"year": int(row.year), "month": int(row.month), "count": int(row.count)} for row in rows]
