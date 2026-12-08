from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.blog_post import BlogPost
from app.schemas.blog import PublicBlogDetail, PublicBlogListResponse
from app.schemas.blog_comment import (
    BlogCommentCreate,
    BlogCommentPublicResponse,
    BlogCommentSubmissionResponse,
    PublicBlogCommentListResponse,
)
from app.schemas.blog_page_settings import BlogPageSettingsPublicResponse
from app.services.blog_comment_service import (
    BlogCommentRateLimitError,
    list_public_comments,
    recent_public_comments,
    submit_comment,
)
from app.services.blog_page_settings_service import get_public_settings
from app.services.blog_service import (
    BlogConflictError,
    BlogNotFoundError,
    get_public_blog,
    list_featured_blogs,
    list_public_blogs,
    public_archives,
)


router = APIRouter(prefix="/public/blogs", tags=["Public - Blogs"])


def _not_found(action):
    try:
        return action()
    except BlogNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.get("", response_model=PublicBlogListResponse)
def get_blog_listing(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=6, ge=1, le=24),
    category: str | None = Query(default=None, max_length=100),
    year: int | None = Query(default=None, ge=2000, le=2200),
    month: int | None = Query(default=None, ge=1, le=12),
    db: Session = Depends(get_db),
):
    if month and not year:
        raise HTTPException(status_code=422, detail="Archive month requires a year.")
    return list_public_blogs(
        db,
        page=page,
        page_size=page_size,
        category_slug=category,
        archive_year=year,
        archive_month=month,
    )


# Static routes intentionally precede /{slug}.
@router.get("/featured")
def get_featured_blogs(db: Session = Depends(get_db)):
    return {"items": list_featured_blogs(db)}


@router.get("/categories")
def get_public_categories(db: Session = Depends(get_db)):
    posts = db.scalars(
        select(BlogPost)
        .where(BlogPost.status == "published")
        .order_by(BlogPost.published_category_slug, BlogPost.id)
    ).all()
    categories: dict[str, dict] = {}
    for post in posts:
        snapshot = (post.published_content or {}).get("category")
        if not isinstance(snapshot, dict):
            continue
        slug = snapshot.get("slug")
        if not isinstance(slug, str):
            continue
        item = categories.setdefault(
            slug,
            {
                "id": snapshot.get("id"),
                "name": snapshot.get("name"),
                "slug": slug,
                "description": snapshot.get("description"),
                "post_count": 0,
            },
        )
        item["post_count"] += 1
    return {
        "items": sorted(categories.values(), key=lambda item: (item["name"], item["slug"]))
    }


@router.get("/archives")
def get_archives(db: Session = Depends(get_db)):
    return {"items": public_archives(db)}


@router.get("/recent-comments")
def get_recent_comments(limit: int = Query(default=5, ge=1, le=20), db: Session = Depends(get_db)):
    return {"items": recent_public_comments(db, limit)}


@router.get("/settings", response_model=BlogPageSettingsPublicResponse)
def get_blog_settings(db: Session = Depends(get_db)):
    settings = get_public_settings(db)
    if settings is None:
        raise HTTPException(status_code=404, detail="Blog page settings have not been published.")
    return settings


@router.get("/{slug}", response_model=PublicBlogDetail)
def get_blog_by_slug(slug: str, db: Session = Depends(get_db)):
    return _not_found(lambda: get_public_blog(db, slug))


@router.get("/{slug}/comments", response_model=PublicBlogCommentListResponse)
def get_blog_comments(
    slug: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    comments, total = _not_found(lambda: list_public_comments(db, slug, page, page_size))
    return {
        "items": [
            BlogCommentPublicResponse(
                id=item.id,
                visitor_name=item.visitor_name,
                website_url=item.website_url,
                comment=item.comment,
                created_at=item.created_at,
            )
            for item in comments
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }


@router.post(
    "/{slug}/comments",
    response_model=BlogCommentSubmissionResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def post_blog_comment(slug: str, payload: BlogCommentCreate, db: Session = Depends(get_db)):
    try:
        submit_comment(db, slug, payload)
    except BlogNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except BlogConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except BlogCommentRateLimitError as error:
        raise HTTPException(status_code=429, detail=str(error)) from error
    return BlogCommentSubmissionResponse(message="Comment submitted for moderation.")
