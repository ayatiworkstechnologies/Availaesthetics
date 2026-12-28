from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.schemas.blog_category import (
    BlogCategoryCreate,
    BlogCategoryListResponse,
    BlogCategoryResponse,
    BlogCategoryUpdate,
)
from app.services.blog_category_service import (
    BlogCategoryConflictError,
    BlogCategoryNotFoundError,
    create_category,
    delete_category,
    get_category,
    list_categories,
    update_category,
)


router = APIRouter(
    prefix="/admin/blog-categories",
    tags=["Admin - Blog Categories"],
    dependencies=[Depends(require_super_admin)],
)


def _mutation(request: Request, action):
    verify_admin_request_origin(request)
    try:
        return action()
    except BlogCategoryNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except BlogCategoryConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error


@router.get("", response_model=BlogCategoryListResponse)
def get_categories(include_inactive: bool = True, db: Session = Depends(get_db)):
    items = list_categories(db, include_inactive)
    return {"items": items, "total": len(items)}


@router.post("", response_model=BlogCategoryResponse, status_code=status.HTTP_201_CREATED)
def post_category(request: Request, payload: BlogCategoryCreate, db: Session = Depends(get_db)):
    return _mutation(request, lambda: create_category(db, payload))


@router.get("/{category_id}", response_model=BlogCategoryResponse)
def get_category_detail(category_id: int, db: Session = Depends(get_db)):
    try:
        return get_category(db, category_id)
    except BlogCategoryNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.put("/{category_id}", response_model=BlogCategoryResponse)
def put_category(
    category_id: int, request: Request, payload: BlogCategoryUpdate, db: Session = Depends(get_db)
):
    return _mutation(request, lambda: update_category(db, category_id, payload))


@router.post("/{category_id}/activate", response_model=BlogCategoryResponse)
def activate_category(category_id: int, request: Request, db: Session = Depends(get_db)):
    return _mutation(
        request, lambda: update_category(db, category_id, BlogCategoryUpdate(is_active=True))
    )


@router.post("/{category_id}/deactivate", response_model=BlogCategoryResponse)
def deactivate_category(category_id: int, request: Request, db: Session = Depends(get_db)):
    return _mutation(
        request, lambda: update_category(db, category_id, BlogCategoryUpdate(is_active=False))
    )


@router.delete("/{record_id}", status_code=204)
def remove_category(record_id: int, request: Request, db: Session = Depends(get_db)):
    verify_admin_request_origin(request)
    try:
        delete_category(db, record_id)
    except BlogCategoryNotFoundError as error:
        raise HTTPException(404, str(error)) from error
    except BlogCategoryConflictError as error:
        raise HTTPException(409, str(error)) from error
    return Response(status_code=204)
