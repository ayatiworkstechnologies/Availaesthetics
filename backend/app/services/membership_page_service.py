
from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.membership_page import MembershipPage

from app.schemas.membership_page import (
    MembershipPageContent,
    MembershipPageDraftUpdate,
    MembershipPagePublishRequest,
    MembershipPageAdminResponse,
    MembershipPagePublicResponse,
)


# ==========================================
# CONSTANTS
# ==========================================

GLOBAL_SCOPE = "global"


# ==========================================
# SERVICE EXCEPTIONS
# ==========================================

class MembershipCmsError(Exception):
    """Base Membership CMS exception."""


class MembershipConflictError(MembershipCmsError):
    """Raised when a draft version is outdated."""


class MembershipPublishValidationError(
    MembershipCmsError
):
    """Raised when content is not ready to publish."""

    def __init__(
        self,
        issues: list[str],
    ) -> None:
        self.issues = issues

        super().__init__(
            "Membership page is not ready to publish: "
            + "; ".join(issues)
        )


# ==========================================
# RESPONSE MAPPER
# ==========================================

def _to_admin_response(
    page: MembershipPage | None,
) -> MembershipPageAdminResponse:
    """
    Convert database state to the admin API
    response without exposing audit internals.
    """

    if page is None:
        return MembershipPageAdminResponse(
            scope="global",
            draft_content=None,
            published_content=None,
            draft_version=0,
            published_version=0,
            updated_at=None,
            published_at=None,
        )

    return MembershipPageAdminResponse(
        scope="global",
        draft_content=page.draft_content,
        published_content=page.published_content,
        draft_version=page.draft_version,
        published_version=page.published_version,
        updated_at=page.updated_at,
        published_at=page.published_at,
    )


# ==========================================
# READ GLOBAL MEMBERSHIP RECORD
# ==========================================

def _find_membership_page(
    db: Session,
    *,
    lock: bool = False,
) -> MembershipPage | None:
    statement = select(MembershipPage).where(
        MembershipPage.scope == GLOBAL_SCOPE
    )

    if lock:
        statement = statement.with_for_update()

    return db.execute(
        statement
    ).scalar_one_or_none()


# ==========================================
# GET ADMIN CMS DATA
# ==========================================

def get_membership_admin(
    db: Session,
) -> MembershipPageAdminResponse:
    """
    Returns both the draft and published state.

    Reading an empty CMS does not automatically
    create a database record.
    """

    page = _find_membership_page(db)

    return _to_admin_response(page)


# ==========================================
# GET PUBLIC MEMBERSHIP CONTENT
# ==========================================

def get_membership_published(
    db: Session,
) -> MembershipPagePublicResponse | None:
    """
    Public readers only receive published data.

    Unsaved or unpublished drafts are never
    exposed by this function.
    """

    page = _find_membership_page(db)

    if (
        page is None
        or page.published_content is None
    ):
        return None

    return MembershipPagePublicResponse.model_validate(
        page.published_content
    )


# ==========================================
# SAVE MEMBERSHIP DRAFT
# ==========================================

def save_membership_draft(
    db: Session,
    *,
    payload: MembershipPageDraftUpdate,
    admin_id: int,
) -> MembershipPageAdminResponse:
    """
    Save the Membership draft.

    Uses optimistic version checking and a
    database row lock to avoid lost updates.

    Does not change published content.
    """

    try:
        page = _find_membership_page(
            db,
            lock=True,
        )

        if page is None:
            if payload.expected_draft_version != 0:
                raise MembershipConflictError(
                    "Membership CMS has changed. "
                    "Reload before saving."
                )

            page = MembershipPage(
                scope=GLOBAL_SCOPE,
                draft_version=0,
                published_version=0,
            )

            db.add(page)

        else:
            if (
                page.draft_version
                != payload.expected_draft_version
            ):
                raise MembershipConflictError(
                    "Draft version conflict. "
                    "Another administrator has "
                    "updated the Membership page."
                )

        # Pydantic has already validated the
        # structure of the incoming content.
        #
        # Save JSON rather than ORM/Pydantic
        # objects inside the database column.

        content = payload.content.model_dump(
            mode="json"
        )

        page.draft_content = deepcopy(content)

        page.draft_version += 1

        page.updated_by_admin_id = admin_id

        page.updated_at = datetime.now(
            timezone.utc
        ).replace(tzinfo=None)

        db.commit()
        db.refresh(page)

        return _to_admin_response(page)

    except IntegrityError as error:
        db.rollback()

        # The unique global scope also protects
        # concurrent first-time CMS creation.
        existing = _find_membership_page(db)

        if existing is not None:
            raise MembershipConflictError(
                "The Membership CMS was updated "
                "concurrently. Reload and retry."
            ) from error

        raise

    except Exception:
        db.rollback()
        raise


# ==========================================
# PUBLISHING READINESS VALIDATION
# ==========================================

def validate_membership_for_publication(
    content: MembershipPageContent,
) -> list[str]:
    """
    Validate requirements that are stricter
    than saving a draft.

    Incomplete draft content can be saved,
    but cannot be published.
    """

    issues: list[str] = []

    # --------------------------------------
    # HERO IMAGES
    # --------------------------------------

    if not content.hero.desktopImageSrc:
        issues.append(
            "Desktop hero image is required."
        )

    if not content.hero.mobileImageSrc:
        issues.append(
            "Mobile hero image is required."
        )

    # --------------------------------------
    # MEMBERSHIP PLANS
    # --------------------------------------

    for plan in content.plans.items:
        if not plan.ctaHref:
            issues.append(
                f"Booking URL is required "
                f"for {plan.name}."
            )

    # --------------------------------------
    # HOW IT WORKS IMAGES
    # --------------------------------------

    if not content.howItWorks.desktopImageSrc:
        issues.append(
            "How It Works desktop image "
            "is required."
        )

    if not content.howItWorks.mobileImageSrc:
        issues.append(
            "How It Works mobile image "
            "is required."
        )

    # --------------------------------------
    # MEMBERSHIP FAQ ANSWERS
    # --------------------------------------

    for index, faq in enumerate(
        content.faq.items,
        start=1,
    ):
        if not faq.answer.strip():
            issues.append(
                f"FAQ {index} requires an "
                "approved answer."
            )

    return issues


# ==========================================
# PUBLISH MEMBERSHIP DRAFT
# ==========================================

def publish_membership_draft(
    db: Session,
    *,
    payload: MembershipPagePublishRequest,
    admin_id: int,
) -> MembershipPageAdminResponse:
    """
    Publish the latest saved Membership draft.

    Published content is a separate JSON snapshot.
    """

    try:
        page = _find_membership_page(
            db,
            lock=True,
        )

        if (
            page is None
            or page.draft_content is None
        ):
            raise MembershipPublishValidationError(
                [
                    "Save a Membership draft "
                    "before publishing."
                ]
            )

        # ----------------------------------
        # CHECK DRAFT VERSION
        # ----------------------------------

        if (
            page.draft_version
            != payload.expected_draft_version
        ):
            raise MembershipConflictError(
                "The draft has changed. "
                "Reload the latest version "
                "before publishing."
            )

        # ----------------------------------
        # PREVENT REDUNDANT PUBLICATION
        # ----------------------------------

        if (
            page.published_content is not None
            and page.published_version
            == page.draft_version
        ):
            raise MembershipConflictError(
                "There are no unpublished "
                "Membership changes."
            )

        # ----------------------------------
        # REVALIDATE SAVED CONTENT
        # ----------------------------------

        content = MembershipPageContent.model_validate(
            page.draft_content
        )

        # ----------------------------------
        # CHECK PUBLISHING READINESS
        # ----------------------------------

        issues = validate_membership_for_publication(
            content
        )

        if issues:
            raise MembershipPublishValidationError(
                issues
            )

        # ----------------------------------
        # CREATE PUBLISHED SNAPSHOT
        # ----------------------------------

        page.published_content = deepcopy(
            content.model_dump(mode="json")
        )

        page.published_version = (
            page.draft_version
        )

        page.published_by_admin_id = admin_id

        page.published_at = datetime.now(
            timezone.utc
        ).replace(tzinfo=None)

        db.commit()
        db.refresh(page)

        return _to_admin_response(page)

    except Exception:
        db.rollback()
        raise
