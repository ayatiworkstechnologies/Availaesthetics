
from __future__ import annotations

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    status,
)
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.permissions import require_super_admin
from app.core.csrf import verify_admin_request_origin

from app.schemas.membership_page import (
    MembershipPageAdminResponse,
    MembershipPageDraftUpdate,
    MembershipPagePublishRequest,
)

from app.services.membership_page_service import (
    MembershipConflictError,
    MembershipPublishValidationError,
    get_membership_admin,
    save_membership_draft,
    publish_membership_draft,
)


# ==========================================
# ADMIN MEMBERSHIP ROUTER
# ==========================================

router = APIRouter(
    prefix="/admin/membership-page",
    tags=["Admin - Membership Page CMS"],
)


# ==========================================
# GET MEMBERSHIP CMS
# ==========================================

@router.get(
    "",
    response_model=MembershipPageAdminResponse,
)
def get_admin_membership_page(
    db: Session = Depends(get_db),
    admin=Depends(require_super_admin),
):
    """
    Super Admin only.

    Returns:
      - Draft content
      - Published content
      - Draft version
      - Published version
      - Publication timestamps

    An empty CMS returns version 0 and
    null content rather than a 404.
    """

    return get_membership_admin(db)


# ==========================================
# SAVE MEMBERSHIP DRAFT
# ==========================================

@router.put(
    "/draft",
    response_model=MembershipPageAdminResponse,
)
def update_membership_draft(
    request: Request,
    payload: MembershipPageDraftUpdate,
    db: Session = Depends(get_db),
    admin=Depends(require_super_admin),
):
    """
    Super Admin only.

    Validate request origin to protect
    cookie-authenticated write requests.

    Saves draft content without changing
    the published Membership page.
    """

    verify_admin_request_origin(request)

    try:
        return save_membership_draft(
            db,
            payload=payload,
            admin_id=admin.id,
        )

    except MembershipConflictError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error


# ==========================================
# PUBLISH MEMBERSHIP PAGE
# ==========================================

@router.post(
    "/publish",
    response_model=MembershipPageAdminResponse,
)
def publish_admin_membership_page(
    request: Request,
    payload: MembershipPagePublishRequest,
    db: Session = Depends(get_db),
    admin=Depends(require_super_admin),
):
    """
    Super Admin only.

    Checks:
      - Trusted request origin
      - Existing saved draft
      - Draft version
      - Publishing readiness
      - No duplicate publication

    Copies the validated draft into the
    published JSON snapshot.
    """

    verify_admin_request_origin(request)

    try:
        return publish_membership_draft(
            db,
            payload=payload,
            admin_id=admin.id,
        )

    except MembershipConflictError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error

    except MembershipPublishValidationError as error:
        raise HTTPException(
            status_code=422,
            detail={
                "message": (
                    "Membership page is not ready "
                    "to publish."
                ),
                "issues": error.issues,
            },
        ) from error
