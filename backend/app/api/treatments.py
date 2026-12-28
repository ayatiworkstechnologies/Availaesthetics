from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.models.admin_user import AdminUser
from app.models.treatment import Treatment
from app.schemas.treatment import CreateTreatment, Status, TreatmentList, TreatmentResponse, UpdateTreatment, VersionRequest
from app.services import treatment_service as service

admin_router = APIRouter(prefix="/admin/treatments", tags=["Admin - Treatments"],
                         dependencies=[Depends(require_super_admin)])
public_router = APIRouter(prefix="/public/treatments", tags=["Public Treatments"])


def execute(action, *args):
    try:
        return action(*args)
    except service.TreatmentError as error:
        raise HTTPException(error.status, str(error)) from error


@admin_router.get("", response_model=TreatmentList)
def list_admin(search: str = Query("", max_length=150), main_id: int | None = Query(None, gt=0),
               subcategory_id: int | None = Query(None, gt=0), status: Status | None = None,
               sort: Literal["display_order", "name", "updated"] = "display_order",
               page: int = Query(1, ge=1, le=100000), page_size: int = Query(20, ge=1, le=100),
               db: Session = Depends(get_db)):
    return service.list_admin(db, search, main_id, subcategory_id, status, page, page_size, sort)


@admin_router.post("", status_code=201, response_model=TreatmentResponse)
def create(payload: CreateTreatment, request: Request, db: Session = Depends(get_db),
           admin: AdminUser = Depends(require_super_admin)):
    verify_admin_request_origin(request)
    return execute(service.save_draft, db, payload.content, admin.id)


@admin_router.get("/{treatment_id}", response_model=TreatmentResponse)
def detail(treatment_id: int, db: Session = Depends(get_db)):
    return execute(service.get_treatment, db, treatment_id)


@admin_router.get("/{treatment_id}/preview")
def preview(treatment_id: int, db: Session = Depends(get_db)):
    row = execute(service.get_treatment, db, treatment_id)
    return {"version": row.version, "content": service.with_rendered_image_alt(db, row.draft_content)}


@admin_router.put("/{treatment_id}", response_model=TreatmentResponse)
@admin_router.put("/{treatment_id}/draft", response_model=TreatmentResponse)
def update(treatment_id: int, payload: UpdateTreatment, request: Request,
           db: Session = Depends(get_db), admin: AdminUser = Depends(require_super_admin)):
    verify_admin_request_origin(request)
    return execute(service.save_draft, db, payload.content, admin.id, treatment_id, payload.expected_version)


@admin_router.post("/{treatment_id}/{action}", response_model=TreatmentResponse)
def transition(treatment_id: int, action: str, payload: VersionRequest, request: Request,
               db: Session = Depends(get_db), admin: AdminUser = Depends(require_super_admin)):
    verify_admin_request_origin(request)
    if action not in {"publish", "unpublish", "archive", "restore"}:
        raise HTTPException(404, "Unknown treatment action.")
    return execute(service.transition, db, treatment_id, action, payload.expected_version, admin.id)


@admin_router.delete("/{treatment_id}", status_code=204)
def delete_treatment(treatment_id: int, payload: VersionRequest, request: Request,
                     db: Session = Depends(get_db), admin: AdminUser = Depends(require_super_admin)):
    verify_admin_request_origin(request)
    execute(service.delete_treatment, db, treatment_id, payload.expected_version, admin.id)
    return Response(status_code=204)


@public_router.get("")
def list_public(page: int = Query(1, ge=1, le=100000), page_size: int = Query(20, ge=1, le=100),
                db: Session = Depends(get_db)):
    return service.list_public(db, page, page_size)


@public_router.get("/{slug}")
def get_public(slug: str, db: Session = Depends(get_db)):
    row = db.scalar(service.visible_treatments().where(Treatment.slug == slug))
    if row is None:
        raise HTTPException(404, "Treatment not found.")
    return service.public_detail(db, row)


@public_router.get("/catalogue/navigation")
def get_catalogue_navigation(db: Session = Depends(get_db)):
    return service.catalogue_navigation(db)


@public_router.get("/{main_slug}/{subcategory_slug}/{slug}")
def get_public_by_category(main_slug: str, subcategory_slug: str, slug: str, db: Session = Depends(get_db)):
    row = db.scalar(service.visible_treatments(main_slug, subcategory_slug).where(Treatment.slug == slug))
    if row is None:
        raise HTTPException(404, "Treatment not found.")
    return service.public_detail(db, row)
