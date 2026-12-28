from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.schemas.blog_author import (
    BlogAuthorCreate,
    BlogAuthorListResponse,
    BlogAuthorResponse,
    BlogAuthorUpdate,
)
from app.services.blog_author_service import (
    BlogAuthorConflictError,
    BlogAuthorNotFoundError,
    author_response,
    create_author,
    delete_author,
    get_author,
    list_authors,
    update_author,
)


router = APIRouter(
    prefix="/admin/blog-authors",
    tags=["Admin - Blog Authors"],
    dependencies=[Depends(require_super_admin)],
)


def _mutation(request: Request, action):
    verify_admin_request_origin(request)
    try:
        return author_response(action())
    except BlogAuthorNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except BlogAuthorConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error


@router.get("", response_model=BlogAuthorListResponse)
def get_authors(include_inactive: bool = True, db: Session = Depends(get_db)):
    items = [author_response(author) for author in list_authors(db, include_inactive)]
    return {"items": items, "total": len(items)}


@router.post("", response_model=BlogAuthorResponse, status_code=status.HTTP_201_CREATED)
def post_author(request: Request, payload: BlogAuthorCreate, db: Session = Depends(get_db)):
    return _mutation(request, lambda: create_author(db, payload))


@router.get("/{author_id}", response_model=BlogAuthorResponse)
def get_author_detail(author_id: int, db: Session = Depends(get_db)):
    try:
        return author_response(get_author(db, author_id))
    except BlogAuthorNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.put("/{author_id}", response_model=BlogAuthorResponse)
def put_author(
    author_id: int, request: Request, payload: BlogAuthorUpdate, db: Session = Depends(get_db)
):
    return _mutation(request, lambda: update_author(db, author_id, payload))


@router.post("/{author_id}/activate", response_model=BlogAuthorResponse)
def activate_author(author_id: int, request: Request, db: Session = Depends(get_db)):
    return _mutation(request, lambda: update_author(db, author_id, BlogAuthorUpdate(is_active=True)))


@router.post("/{author_id}/deactivate", response_model=BlogAuthorResponse)
def deactivate_author(author_id: int, request: Request, db: Session = Depends(get_db)):
    return _mutation(request, lambda: update_author(db, author_id, BlogAuthorUpdate(is_active=False)))


@router.delete("/{record_id}", status_code=204)
def remove_author(record_id: int, request: Request, db: Session = Depends(get_db)):
    verify_admin_request_origin(request)
    try:
        delete_author(db, record_id)
    except BlogAuthorNotFoundError as error:
        raise HTTPException(404, str(error)) from error
    except BlogAuthorConflictError as error:
        raise HTTPException(409, str(error)) from error
    return Response(status_code=204)
