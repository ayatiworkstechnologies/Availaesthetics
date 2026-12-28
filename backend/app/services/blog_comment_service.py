from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.blog_comment import BlogComment
from app.models.blog_post import BlogPost
from app.schemas.blog_comment import BlogCommentCreate
from app.services.blog_service import BlogNotFoundError, BlogConflictError, utc_now


class BlogCommentNotFoundError(Exception):
    pass


class BlogCommentRateLimitError(Exception):
    pass


def submit_comment(db: Session, slug: str, payload: BlogCommentCreate) -> BlogComment:
    post = db.scalar(
        select(BlogPost).where(
            BlogPost.status == "published", BlogPost.published_slug == slug
        ).with_for_update()
    )
    if post is None:
        raise BlogNotFoundError("Published blog post not found.")
    if not post.published_comments_enabled:
        raise BlogConflictError("Comments are disabled for this article.")
    recent_count = db.scalar(
        select(func.count(BlogComment.id)).where(
            BlogComment.blog_post_id == post.id,
            BlogComment.visitor_email == payload.visitor_email,
            BlogComment.created_at >= utc_now() - timedelta(hours=1),
        )
    ) or 0
    if recent_count >= 3:
        raise BlogCommentRateLimitError("Too many comments. Please try again later.")
    comment = BlogComment(
        blog_post_id=post.id,
        visitor_name=payload.visitor_name,
        visitor_email=payload.visitor_email,
        website_url=payload.website_url,
        comment=payload.comment,
        moderation_status="pending",
    )
    try:
        db.add(comment)
        db.commit()
        db.refresh(comment)
        return comment
    except Exception:
        db.rollback()
        raise


def list_public_comments(db: Session, slug: str, page: int, page_size: int):
    post = db.scalar(
        select(BlogPost).where(
            BlogPost.status == "published", BlogPost.published_slug == slug
        )
    )
    if post is None:
        raise BlogNotFoundError("Published blog post not found.")
    conditions = (
        BlogComment.blog_post_id == post.id,
        BlogComment.moderation_status == "approved",
    )
    total = db.scalar(select(func.count(BlogComment.id)).where(*conditions)) or 0
    comments = list(
        db.scalars(
            select(BlogComment)
            .where(*conditions)
            .order_by(BlogComment.created_at.asc(), BlogComment.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return comments, total


def list_admin_comments(
    db: Session, page: int, page_size: int, post_id: int | None, moderation_status: str | None
):
    conditions = [BlogComment.blog_post_id.in_(select(BlogPost.id).where(BlogPost.deleted_at.is_(None)))]
    if post_id:
        conditions.append(BlogComment.blog_post_id == post_id)
    if moderation_status:
        conditions.append(BlogComment.moderation_status == moderation_status)
    total = db.scalar(select(func.count(BlogComment.id)).where(*conditions)) or 0
    comments = list(
        db.scalars(
            select(BlogComment)
            .where(*conditions)
            .order_by(BlogComment.created_at.desc(), BlogComment.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return comments, total


def get_comment(db: Session, comment_id: int) -> BlogComment:
    comment = db.get(BlogComment, comment_id)
    if comment is None:
        raise BlogCommentNotFoundError("Blog comment not found.")
    return comment


def moderate_comment(db: Session, comment_id: int, new_status: str, admin_id: int) -> BlogComment:
    comment = db.scalar(
        select(BlogComment).where(BlogComment.id == comment_id).with_for_update()
    )
    if comment is None:
        raise BlogCommentNotFoundError("Blog comment not found.")
    comment.moderation_status = new_status
    comment.reviewed_by_admin_id = admin_id
    comment.reviewed_at = utc_now()
    try:
        db.commit()
        db.refresh(comment)
        return comment
    except Exception:
        db.rollback()
        raise


def recent_public_comments(db: Session, limit: int = 5) -> list[dict]:
    rows = db.execute(
        select(BlogComment, BlogPost.published_slug, BlogPost.published_title)
        .join(BlogPost, BlogPost.id == BlogComment.blog_post_id)
        .where(
            BlogComment.moderation_status == "approved",
            BlogPost.status == "published",
        )
        .order_by(BlogComment.created_at.desc(), BlogComment.id.desc())
        .limit(limit)
    ).all()
    return [
        {
            "id": comment.id,
            "visitor_name": comment.visitor_name,
            "comment": comment.comment,
            "created_at": comment.created_at,
            "article": {"slug": slug, "title": title},
        }
        for comment, slug, title in rows
    ]
