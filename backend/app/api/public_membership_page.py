
from __future__ import annotations

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)
from sqlalchemy.orm import Session

from app.database import get_db

from app.schemas.membership_page import (
    MembershipPagePublicResponse,
)

from app.services.membership_page_service import (
    get_membership_published,
)


# ==========================================
# PUBLIC MEMBERSHIP ROUTER
# ==========================================

router = APIRouter(
    prefix="/public/membership-page",
    tags=["Public - Membership Page"],
)


# ==========================================
# GET PUBLISHED MEMBERSHIP PAGE
# ==========================================

@router.get(
    "",
    response_model=MembershipPagePublicResponse,
)
def get_public_membership_page(
    db: Session = Depends(get_db),
):
    """
    Public endpoint.

    Returns only the published Membership
    CMS snapshot.

    Never exposes draft_content,
    draft versions or admin audit fields.
    """

    content = get_membership_published(db)

    if content is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "Membership page has not "
                "been published yet."
            ),
        )

    return content
