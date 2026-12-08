from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.models.admin_user import AdminUser
from app.schemas.blog_page_settings import (
    BlogPageSettingsAdminResponse,
    BlogPageSettingsDraftUpdate,
    BlogPageSettingsPublishRequest,
)
from app.services.blog_page_settings_service import (
    get_settings_admin,
    publish_settings,
    save_settings_draft,
)
from app.services.blog_service import BlogConflictError, BlogValidationError


router = APIRouter(
    prefix="/admin/blog-settings",
    tags=["Admin - Blog Page Settings"],
    dependencies=[Depends(require_super_admin)],
)


def _run(action):
    try:
        return action()
    except BlogConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except BlogValidationError as error:
        raise HTTPException(status_code=422, detail={"issues": error.issues}) from error


@router.get("", response_model=BlogPageSettingsAdminResponse)
def get_settings(db: Session = Depends(get_db)):
    return get_settings_admin(db)


@router.put("/draft", response_model=BlogPageSettingsAdminResponse)
def put_settings_draft(
    request: Request,
    payload: BlogPageSettingsDraftUpdate,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    verify_admin_request_origin(request)
    return _run(lambda: save_settings_draft(db, payload, admin.id))


@router.post("/publish", response_model=BlogPageSettingsAdminResponse)
def publish_blog_settings(
    request: Request,
    payload: BlogPageSettingsPublishRequest,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(require_super_admin),
):
    verify_admin_request_origin(request)
    return _run(lambda: publish_settings(db, payload.expected_draft_version, admin.id))


@router.get("/preview", response_model=BlogPageSettingsAdminResponse)
def preview_settings(db: Session = Depends(get_db)):
    return get_settings_admin(db)
