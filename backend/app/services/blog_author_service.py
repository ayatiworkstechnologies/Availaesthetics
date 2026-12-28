from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.models.blog_post import BlogPost

from app.models.blog_author import BlogAuthor
from app.schemas.blog_author import BlogAuthorCreate, BlogAuthorResponse, BlogAuthorUpdate


class BlogAuthorNotFoundError(Exception):
    pass


class BlogAuthorConflictError(Exception):
    pass


def _validate_profile_media(db: Session, media_id: int | None) -> None:
    if media_id is None:
        return
    from app.models.media_asset import MediaAsset

    media = db.scalar(select(MediaAsset).where(MediaAsset.id == media_id).with_for_update())
    if media is None or media.status != "active" or media.scope != "global":
        raise BlogAuthorConflictError("Profile image must be active global media.")


def _ensure_slug_unique(db: Session, slug: str, exclude_id: int | None = None) -> None:
    statement = select(BlogAuthor.id).where(BlogAuthor.slug == slug)
    if exclude_id is not None:
        statement = statement.where(BlogAuthor.id != exclude_id)
    if db.scalar(statement) is not None:
        raise BlogAuthorConflictError("An author with this slug already exists.")


def author_response(author: BlogAuthor) -> BlogAuthorResponse:
    return BlogAuthorResponse(
        id=author.id,
        name=author.name,
        slug=author.slug,
        designation=author.designation,
        biography=author.biography,
        profile_image_id=author.profile_image_id,
        profile_image=(f"/api/media/{author.profile_image_id}" if author.profile_image_id else None),
        profile_image_alt=author.profile_image_alt,
        is_active=author.is_active,
        created_at=author.created_at,
        updated_at=author.updated_at,
    )


def list_authors(db: Session, include_inactive: bool = True) -> list[BlogAuthor]:
    statement = select(BlogAuthor)
    if not include_inactive:
        statement = statement.where(BlogAuthor.is_active.is_(True))
    return list(db.scalars(statement.order_by(BlogAuthor.name, BlogAuthor.id)).all())


def get_author(db: Session, author_id: int) -> BlogAuthor:
    author = db.get(BlogAuthor, author_id)
    if author is None:
        raise BlogAuthorNotFoundError("Blog author not found.")
    return author


def create_author(db: Session, payload: BlogAuthorCreate) -> BlogAuthor:
    _ensure_slug_unique(db, payload.slug)
    _validate_profile_media(db, payload.profile_image_id)
    author = BlogAuthor(**payload.model_dump())
    try:
        db.add(author)
        db.commit()
        db.refresh(author)
        return author
    except Exception:
        db.rollback()
        raise


def update_author(db: Session, author_id: int, payload: BlogAuthorUpdate) -> BlogAuthor:
    author = db.scalar(select(BlogAuthor).where(BlogAuthor.id == author_id).with_for_update())
    if author is None:
        raise BlogAuthorNotFoundError("Blog author not found.")
    data = payload.model_dump(exclude_unset=True)
    if not data:
        raise BlogAuthorConflictError("At least one field is required.")
    if data.get("slug"):
        _ensure_slug_unique(db, data["slug"], author.id)
    if "profile_image_id" in data:
        _validate_profile_media(db, data["profile_image_id"])
    for field, value in data.items():
        setattr(author, field, value)
    try:
        db.commit()
        db.refresh(author)
        return author
    except Exception:
        db.rollback()
        raise


def delete_author(db: Session, record_id: int) -> None:
    from sqlalchemy import func, or_, select

    row = db.scalar(select(BlogAuthor).where(BlogAuthor.id == record_id).with_for_update())
    if row is None:
        raise BlogAuthorNotFoundError("Blog author not found.")
    dependencies = db.scalar(select(func.count(BlogPost.id)).where(or_(
        BlogPost.author_id == record_id, BlogPost.published_content["author"]["id"].as_integer() == record_id,
        BlogPost.published_content["author_id"].as_integer() == record_id,
    ))) or 0
    if dependencies:
        raise BlogAuthorConflictError(
            f"This author is used by {dependencies} blog article(s). Reassign those articles and publish any updated snapshots before deleting it."
        )
    try:
        db.delete(row)
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise BlogAuthorConflictError("This author is referenced and cannot be deleted.") from error
