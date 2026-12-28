from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.schemas.website_chrome import AdminSnapshot, DraftRequest, Section, VersionRequest
from app.services import website_chrome_service as service

admin_router = APIRouter(prefix="/admin/website-chrome", dependencies=[Depends(require_super_admin)])
public_router = APIRouter(prefix="/public/website-chrome")


@admin_router.get("/{section}", response_model=AdminSnapshot)
def read_section(section: Section, db: Session = Depends(get_db)):
    return service.admin_snapshot(db, service.get_section(db, section))


@admin_router.put("/{section}/draft", response_model=AdminSnapshot)
def save_draft(section: Section, payload: DraftRequest, request: Request, db: Session = Depends(get_db)):
    verify_admin_request_origin(request)
    return service.admin_snapshot(db, service.change_section(db, section, payload.expected_version, payload.content))


@admin_router.post("/{section}/publish", response_model=AdminSnapshot)
def publish(section: Section, payload: VersionRequest, request: Request, db: Session = Depends(get_db)):
    verify_admin_request_origin(request)
    return service.admin_snapshot(db, service.change_section(db, section, payload.expected_version, None))


@public_router.get("")
def read_published(db: Session = Depends(get_db)):
    return service.published_settings(db)
