from sqlalchemy import func, select
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.blog_category import BlogCategory
from app.models.blog_post import BlogPost
from app.schemas.blog_category import BlogCategoryCreate, BlogCategoryUpdate


class BlogCategoryNotFoundError(Exception):
    pass


class BlogCategoryConflictError(Exception):
    pass


def list_categories(db: Session, include_inactive: bool = True) -> list[BlogCategory]:
    statement = select(BlogCategory)
    if not include_inactive:
        statement = statement.where(BlogCategory.is_active.is_(True))
    return list(db.scalars(statement.order_by(BlogCategory.sort_order, BlogCategory.name)).all())


def get_category(db: Session, category_id: int) -> BlogCategory:
    category = db.get(BlogCategory, category_id)
    if category is None:
        raise BlogCategoryNotFoundError("Blog category not found.")
    return category


def _ensure_unique(db: Session, name: str, slug: str, exclude_id: int | None = None) -> None:
    statement = select(BlogCategory.id).where(
        (func.lower(BlogCategory.name) == name.lower()) | (BlogCategory.slug == slug)
    )
    if exclude_id is not None:
        statement = statement.where(BlogCategory.id != exclude_id)
    if db.scalar(statement) is not None:
        raise BlogCategoryConflictError("A category with this name or slug already exists.")


def create_category(db: Session, payload: BlogCategoryCreate) -> BlogCategory:
    _ensure_unique(db, payload.name, payload.slug)
    category = BlogCategory(**payload.model_dump())
    try:
        db.add(category)
        db.commit()
        db.refresh(category)
        return category
    except Exception:
        db.rollback()
        raise


def update_category(db: Session, category_id: int, payload: BlogCategoryUpdate) -> BlogCategory:
    category = db.scalar(
        select(BlogCategory).where(BlogCategory.id == category_id).with_for_update()
    )
    if category is None:
        raise BlogCategoryNotFoundError("Blog category not found.")
    data = payload.model_dump(exclude_unset=True)
    if not data:
        raise BlogCategoryConflictError("At least one field is required.")
    name = data.get("name", category.name)
    slug = data.get("slug", category.slug)
    _ensure_unique(db, name, slug, exclude_id=category.id)
    for field, value in data.items():
        setattr(category, field, value)
    try:
        db.commit()
        db.refresh(category)
        return category
    except Exception:
        db.rollback()
        raise


def category_reference_count(db: Session, category_id: int) -> int:
    return db.scalar(
        select(func.count(BlogPost.id)).where(
            (BlogPost.category_id == category_id)
            | (BlogPost.published_category_id == category_id)
        )
    ) or 0


def delete_category(db: Session, record_id: int) -> None:
    from sqlalchemy import func, or_, select

    row = db.scalar(select(BlogCategory).where(BlogCategory.id == record_id).with_for_update())
    if row is None:
        raise BlogCategoryNotFoundError("Blog category not found.")
    dependencies = db.scalar(select(func.count(BlogPost.id)).where(or_(
        BlogPost.category_id == record_id, BlogPost.published_category_id == record_id,
        BlogPost.published_content["category_id"].as_integer() == record_id,
    ))) or 0
    if dependencies:
        raise BlogCategoryConflictError(
            f"This category is used by {dependencies} blog article(s). Reassign those articles and publish any updated snapshots before deleting it."
        )
    try:
        db.delete(row)
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise BlogCategoryConflictError("This category is referenced and cannot be deleted.") from error
