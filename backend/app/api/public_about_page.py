
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.database import get_db

from app.schemas.about_page import (
    AboutPageContent,
    AboutPagePublicResponse,
)

from app.services.about_page_service import (
    get_about_page,
    normalize_about_page_content,
)


# =====================================
# PUBLIC ABOUT US ROUTER
# =====================================

router = APIRouter(
    prefix="/public/about-page",
    tags=["Public About Us"],
)


# =====================================
# GET PUBLISHED ABOUT US CONTENT
# =====================================

@router.get(
    "",
    response_model=AboutPagePublicResponse,
)
def get_public_about_page(
    db: Session = Depends(get_db),
):
    """
    Public About Us endpoint.

    Returns only the published
    About Us CMS content.

    Never exposes:
    - Draft content
    - Administrator IDs
    - Draft versions
    - Internal publication metadata
    """

    # ---------------------------------
    # 1. RETRIEVE GLOBAL ABOUT PAGE
    # ---------------------------------

    record = get_about_page(db=db)

    # ---------------------------------
    # 2. REQUIRE PUBLISHED CONTENT
    # ---------------------------------

    if (
        record is None
        or record.published_content is None
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "About Us page is not published."
            ),
        )

    # ---------------------------------
    # 3. VALIDATE PUBLISHED SNAPSHOT
    # ---------------------------------

    try:
        content = (
            AboutPageContent.model_validate(
                normalize_about_page_content(
                    record.published_content
                )
            )
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=(
                "Published About Us content "
                "is currently unavailable."
            ),
        ) from exc

    # ---------------------------------
    # 4. RETURN PUBLISHED CONTENT ONLY
    # ---------------------------------

    return AboutPagePublicResponse(
        **content.model_dump(mode="python")
    )
