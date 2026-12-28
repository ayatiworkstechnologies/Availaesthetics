from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.orm import Session

from app.core.csrf import verify_admin_request_origin
from app.core.permissions import require_super_admin
from app.database import get_db
from app.models.admin_user import AdminUser
from app.schemas.treatment_category import TreatmentCategoryBranch, TreatmentCategoryInput, TreatmentCategoryResponse
from app.services import treatment_category_service as service

router = APIRouter(prefix="/admin/treatment-categories", tags=["Admin - Treatment Categories"],
                   dependencies=[Depends(require_super_admin)])


def execute(action, *args, **kwargs):
    try:
        return action(*args, **kwargs)
    except service.CategoryError as error:
        raise HTTPException(error.status, str(error)) from error


@router.get("", response_model=list[TreatmentCategoryResponse])
def list_categories(search: str = Query("", max_length=150), active: bool | None = None,
                    main_id: int | None = Query(None, gt=0), db: Session = Depends(get_db)):
    return service.list_categories(db, search, active, main_id)


@router.get("/tree", response_model=list[TreatmentCategoryBranch])
def tree(active_only: bool = False, db: Session = Depends(get_db)):
    rows = service.list_categories(db, active=True if active_only else None)
    children = {}
    for row in rows:
        children.setdefault(row.parent_id, []).append(row)
    return [
        TreatmentCategoryBranch(
            **TreatmentCategoryResponse.model_validate(root).model_dump(),
            children=children.get(root.id, []),
        )
        for root in children.get(None, [])
    ]


@router.get("/{category_id}", response_model=TreatmentCategoryResponse)
def detail(category_id: int, db: Session = Depends(get_db)):
    return execute(service.get_category, db, category_id)


@router.delete("/{category_id}", status_code=204)
def remove_category(category_id: int, request: Request, db: Session = Depends(get_db)):
    verify_admin_request_origin(request)
    execute(service.delete_category, db, category_id)
    return Response(status_code=204)


@router.post("", response_model=TreatmentCategoryResponse, status_code=201)
def create(payload: TreatmentCategoryInput, request: Request, db: Session = Depends(get_db),
           admin: AdminUser = Depends(require_super_admin)):
    verify_admin_request_origin(request)
    return execute(service.save_category, db, admin.id, payload)


@router.put("/{category_id}", response_model=TreatmentCategoryResponse)
def update(category_id: int, payload: TreatmentCategoryInput, request: Request,
           db: Session = Depends(get_db), admin: AdminUser = Depends(require_super_admin)):
    verify_admin_request_origin(request)
    return execute(service.save_category, db, admin.id, payload, category_id)


@router.post("/{category_id}/{action}", response_model=TreatmentCategoryResponse)
def set_status(category_id: int, action: str, request: Request,
               db: Session = Depends(get_db), admin: AdminUser = Depends(require_super_admin)):
    verify_admin_request_origin(request)
    if action not in {"activate", "deactivate"}:
        raise HTTPException(404, "Unknown category action.")
    return execute(service.save_category, db, admin.id, category_id=category_id, active=action == "activate")
