from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.models.admin_user import AdminUser
from app.schemas.blog_comment import (
    BlogCommentActionResponse,
    BlogCommentAdminResponse,
    BlogCommentListResponse,
)
from app.services.blog_comment_service import (
    BlogCommentNotFoundError,
    get_comment,
    list_admin_comments,
    moderate_comment,
)


router = APIRouter(
    prefix="/admin/blog-comments",
    tags=["Admin - Blog Comments"],
    dependencies=[Depends(require_super_admin)],
)


def _not_found(action):
    try:
        return action()
    except BlogCommentNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.get("", response_model=BlogCommentListResponse)
def get_comments(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    blog_post_id: int | None = Query(default=None, gt=0),
    moderation_status: Literal["pending", "approved", "rejected", "spam"] | None = None,
    db: Session = Depends(get_db),
):
    items, total = list_admin_comments(db, page, page_size, blog_post_id, moderation_status)
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }


@router.get("/{comment_id}", response_model=BlogCommentAdminResponse)
def get_comment_detail(comment_id: int, db: Session = Depends(get_db)):
    return _not_found(lambda: get_comment(db, comment_id))


def _moderate(
    comment_id: int, new_status: str, request: Request, db: Session, admin: AdminUser
):
    verify_admin_request_origin(request)
    comment = _not_found(lambda: moderate_comment(db, comment_id, new_status, admin.id))
    return {"message": f"Comment marked as {new_status}.", "comment": comment}


@router.post("/{comment_id}/approve", response_model=BlogCommentActionResponse)
def approve_comment(
    comment_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    return _moderate(comment_id, "approved", request, db, admin)


@router.post("/{comment_id}/reject", response_model=BlogCommentActionResponse)
def reject_comment(
    comment_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    return _moderate(comment_id, "rejected", request, db, admin)


@router.post("/{comment_id}/spam", response_model=BlogCommentActionResponse)
def spam_comment(
    comment_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    return _moderate(comment_id, "spam", request, db, admin)
