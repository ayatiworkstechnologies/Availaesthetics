
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    status,
)

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db

from app.core.permissions import (
    require_super_admin,
)

from app.core.csrf import (
    verify_admin_request_origin,
)

from app.models.about_page import (
    AboutPage,
)

from app.schemas.about_page import (
    AboutPageAdminResponse,
    AboutPageDraftUpdate,
    AboutPagePublishRequest,
)

from app.services.about_page_service import (
    AboutPageConflictError,
    AboutPageNotFoundError,
    AboutPageValidationError,
    get_about_page,
    normalize_about_page_content,
    save_about_page_draft,
    publish_about_page,
)


# =====================================
# SUPER ADMIN ABOUT US ROUTER
# =====================================

router = APIRouter(
    prefix="/admin/about-page",
    tags=["Admin About Us CMS"],
)


# =====================================
# BUILD ADMIN RESPONSE
# =====================================

def build_admin_response(
    record: AboutPage | None,
) -> AboutPageAdminResponse:
    """
    Return draft and published content
    to authorized Super Admin users.

    This response must never be
    exposed by the public endpoint.
    """

    if record is None:
        return AboutPageAdminResponse(
            scope="global",
            draft_content=None,
            published_content=None,
            draft_version=0,
            published_version=0,
            updated_at=None,
            published_at=None,
        )

    return AboutPageAdminResponse(
        scope="global",
        draft_content=normalize_about_page_content(
            record.draft_content
        ),
        published_content=normalize_about_page_content(
            record.published_content
        ),
        draft_version=record.draft_version,
        published_version=record.published_version,
        updated_at=record.updated_at,
        published_at=record.published_at,
    )


# =====================================
# 1. GET ABOUT US CMS SETTINGS
# =====================================

@router.get(
    "",
    response_model=AboutPageAdminResponse,
)
def get_admin_about_page(
    db: Session = Depends(get_db),
    admin=Depends(require_super_admin),
):
    """
    Super Admin only.

    Returns:
    - Saved draft content
    - Published content
    - Draft version
    - Published version
    - Last updated timestamp
    - Published timestamp

    If no record exists, returns an
    empty CMS response with version 0.
    """

    record = get_about_page(db=db)

    return build_admin_response(record)


# =====================================
# 2. SAVE ABOUT US DRAFT
# =====================================

@router.put(
    "/draft",
    response_model=AboutPageAdminResponse,
)
def save_admin_about_page_draft(
    payload: AboutPageDraftUpdate,
    request: Request,
    db: Session = Depends(get_db),
    admin=Depends(require_super_admin),
):
    """
    Save validated About Us content
    without modifying the live website.

    Requires:
    - Valid Super Admin session
    - Existing CSRF origin validation
    - Expected current draft version
    """

    verify_admin_request_origin(request)

    try:
        record = save_about_page_draft(
            db=db,
            content=payload.content,
            expected_draft_version=(
                payload.expected_draft_version
            ),
            updated_by_admin_id=admin.id,
        )

        db.commit()
        db.refresh(record)

        return build_admin_response(record)

    except AboutPageConflictError as exc:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except IntegrityError as exc:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "About Us content was modified "
                "concurrently. Refresh the editor "
                "and try again."
            ),
        ) from exc


# =====================================
# 3. PUBLISH ABOUT US PAGE
# =====================================

@router.post(
    "/publish",
    response_model=AboutPageAdminResponse,
)
def publish_admin_about_page(
    payload: AboutPagePublishRequest,
    request: Request,
    db: Session = Depends(get_db),
    admin=Depends(require_super_admin),
):
    """
    Publish the latest saved About Us draft.

    Requires:
    - Existing saved draft
    - Matching draft version
    - Valid hero, story and mission
    - Valid manual location and Google Maps data
    - Successful publication checks

    The service updates the published
    snapshot only after validation.
    """

    verify_admin_request_origin(request)

    try:
        record = publish_about_page(
            db=db,
            expected_draft_version=(
                payload.expected_draft_version
            ),
            published_by_admin_id=admin.id,
        )

        db.commit()
        db.refresh(record)

        return build_admin_response(record)

    except AboutPageConflictError as exc:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except AboutPageNotFoundError as exc:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except AboutPageValidationError as exc:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    except IntegrityError as exc:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "About Us could not be published "
                "because of a concurrent update."
            ),
        ) from exc
