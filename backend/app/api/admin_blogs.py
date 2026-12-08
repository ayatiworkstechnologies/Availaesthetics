from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.models.admin_user import AdminUser
from app.schemas.blog import (
    BlogPostAdminListResponse,
    BlogPostAdminResponse,
    BlogPostCreate,
    BlogPostDeleteRequest,
    BlogPostDraftUpdate,
    BlogPostPublishRequest,
)
from app.services.blog_service import (
    BlogConflictError,
    BlogNotFoundError,
    BlogValidationError,
    archive_blog,
    create_blog,
    delete_blog,
    get_blog,
    list_admin_blogs,
    publish_blog,
    restore_blog,
    save_blog_draft,
    unpublish_blog,
)


router = APIRouter(
    prefix="/admin/blogs",
    tags=["Admin - Blogs"],
    dependencies=[Depends(require_super_admin)],
)


def _run(action):
    try:
        return action()
    except BlogNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except BlogConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except BlogValidationError as error:
        raise HTTPException(
            status_code=422,
            detail={"message": "Blog post validation failed.", "issues": error.issues},
        ) from error


@router.get("", response_model=BlogPostAdminListResponse)
def get_blogs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=200),
    category_id: int | None = Query(default=None, gt=0),
    author_id: int | None = Query(default=None, gt=0),
    publication_status: Literal["draft", "published", "unpublished", "archived"] | None = None,
    is_featured: bool | None = None,
    show_on_homepage: bool | None = None,
    sort: Literal["updated_desc", "updated_asc", "title_asc", "title_desc", "published_desc"] = "updated_desc",
    db: Session = Depends(get_db),
):
    return list_admin_blogs(
        db,
        page=page,
        page_size=page_size,
        search=search,
        category_id=category_id,
        author_id=author_id,
        status=publication_status,
        is_featured=is_featured,
        show_on_homepage=show_on_homepage,
        sort=sort,
    )


@router.post("", response_model=BlogPostAdminResponse, status_code=status.HTTP_201_CREATED)
def post_blog(
    request: Request,
    payload: BlogPostCreate,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    verify_admin_request_origin(request)
    return _run(lambda: create_blog(db, payload.content, admin.id))


@router.get("/{post_id}", response_model=BlogPostAdminResponse)
def get_blog_detail(post_id: int, db: Session = Depends(get_db)):
    return _run(lambda: get_blog(db, post_id))


@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_blog_post(
    post_id: int,
    request: Request,
    payload: BlogPostDeleteRequest,
    db: Session = Depends(get_db),
):
    verify_admin_request_origin(request)
    _run(lambda: delete_blog(db, post_id, payload.expected_draft_version))


@router.put("/{post_id}/draft", response_model=BlogPostAdminResponse)
def put_blog_draft(
    post_id: int,
    request: Request,
    payload: BlogPostDraftUpdate,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    verify_admin_request_origin(request)
    return _run(lambda: save_blog_draft(db, post_id, payload, admin.id))


@router.get("/{post_id}/preview", response_model=BlogPostAdminResponse)
def preview_blog(post_id: int, db: Session = Depends(get_db)):
    return _run(lambda: get_blog(db, post_id))


@router.post("/{post_id}/publish", response_model=BlogPostAdminResponse)
def publish_blog_post(
    post_id: int,
    request: Request,
    payload: BlogPostPublishRequest,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    verify_admin_request_origin(request)
    return _run(lambda: publish_blog(db, post_id, payload.expected_draft_version, admin.id))


def _state_mutation(post_id: int, request: Request, action):
    verify_admin_request_origin(request)
    return _run(lambda: action(post_id))


@router.post("/{post_id}/unpublish", response_model=BlogPostAdminResponse)
def unpublish_blog_post(post_id: int, request: Request, db: Session = Depends(get_db)):
    return _state_mutation(post_id, request, lambda item: unpublish_blog(db, item))


@router.post("/{post_id}/archive", response_model=BlogPostAdminResponse)
def archive_blog_post(post_id: int, request: Request, db: Session = Depends(get_db)):
    return _state_mutation(post_id, request, lambda item: archive_blog(db, item))


@router.post("/{post_id}/restore", response_model=BlogPostAdminResponse)
def restore_blog_post(post_id: int, request: Request, db: Session = Depends(get_db)):
    return _state_mutation(post_id, request, lambda item: restore_blog(db, item))
