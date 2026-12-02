
from datetime import datetime, timezone

from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.about_page import AboutPage

from app.schemas.about_page import (
    AboutPageContent,
)



DEFAULT_LOCATION_NAME = "Avail Aesthetics MD – Katy"
DEFAULT_LOCATION_ADDRESS = (
    "23659 Katy Fwy\n"
    "Suite 400\n"
    "Katy, TX 77494"
)
DEFAULT_LOCATION_DESCRIPTION = (
    "At Avail Aesthetics MD, we believe aesthetic medicine should "
    "enhance your natural beauty, not change who you are. Our practice "
    "combines advanced medical aesthetics, evidence-based treatments, "
    "and personalized care to help you achieve healthy, radiant, and "
    "naturally refreshed results that reflect your individual goals."
)
DEFAULT_LOCATION_MAP_EMBED_URL = (
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3300."
    "4506693736485!2d-95.7816304!3d29.7843517!2m3!1f0!2f0!3f0!"
    "3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x864126e5e1faaaab%3A"
    "0x5386ca7831204254!2s23659%20Katy%20Fwy%20Ste%20400%2C%20"
    "Katy%2C%20TX%2077494%2C%20USA!5e1!3m2!1sen!2sin!4v"
    "1796115986449!5m2!1sen!2sin"
)


# =====================================
# ABOUT US CMS SERVICE EXCEPTIONS
# =====================================

class AboutPageConflictError(Exception):
    """
    Raised when draft versions conflict
    or an unchanged draft is republished.
    """

    pass


class AboutPageNotFoundError(Exception):
    """
    Raised when no saved About Us
    draft is available.
    """

    pass


class AboutPageValidationError(Exception):
    """
    Raised when the saved About Us
    content fails publishing checks.
    """

    pass


# =====================================
# UTC TIMESTAMP
# =====================================

def utc_now() -> datetime:
    return datetime.now(timezone.utc)


# =====================================
# 1. GET ABOUT US CMS RECORD
# =====================================

def get_about_page(
    db: Session,
) -> AboutPage | None:
    """
    Retrieve the global About Us
    CMS record.

    Returns None if no draft has
    been created yet.
    """

    statement = select(
        AboutPage
    ).where(
        AboutPage.scope == "global"
    )

    return db.scalar(statement)


# =====================================
# 2. NORMALIZE LEGACY JSON SNAPSHOTS
# =====================================

def normalize_about_page_content(
    content: dict | None,
) -> dict | None:
    """
    Convert the former featuredLocationId shape to the manual location
    fields without modifying the stored draft or published snapshot.

    The transformation is idempotent. Existing new-format values always
    take precedence, and the legacy description is preserved.
    """

    if content is None:
        return None

    normalized = dict(content)
    raw_location = normalized.get("location")
    location = (
        dict(raw_location)
        if isinstance(raw_location, dict)
        else {}
    )

    location.pop("featuredLocationId", None)
    normalized["location"] = location

    if all(
        key in location
        for key in (
            "name",
            "address",
            "mapEmbedUrl",
            "description",
        )
    ):
        return normalized

    normalized["location"] = {
        "name": location.get("name") or DEFAULT_LOCATION_NAME,
        "address": location.get("address") or DEFAULT_LOCATION_ADDRESS,
        "mapEmbedUrl": (
            location.get("mapEmbedUrl")
            or DEFAULT_LOCATION_MAP_EMBED_URL
        ),
        "description": (
            location.get("description")
            or DEFAULT_LOCATION_DESCRIPTION
        ),
    }

    return normalized


# =====================================
# 3. SAVE ABOUT US DRAFT
# =====================================

def save_about_page_draft(
    db: Session,
    content: AboutPageContent,
    expected_draft_version: int,
    updated_by_admin_id: int,
) -> AboutPage:
    """
    Save editable About Us content.

    IMPORTANT:
    - Validates the content schema
    - Preserves published content
    - Increments the draft version
    - Records the editing administrator
    - Does not commit the transaction
    """

    statement = (
        select(AboutPage)
        .where(
            AboutPage.scope == "global"
        )
        .with_for_update()
    )

    record = db.scalar(statement)

    # ---------------------------------
    # FIRST DRAFT
    # ---------------------------------

    if record is None:
        if expected_draft_version != 0:
            raise AboutPageConflictError(
                "About Us draft version conflict. "
                "Refresh the editor before saving."
            )

        record = AboutPage(
            scope="global",
            draft_version=0,
            published_version=0,
        )

        db.add(record)

    # ---------------------------------
    # EXISTING DRAFT VERSION CHECK
    # ---------------------------------

    elif (
        record.draft_version
        != expected_draft_version
    ):
        raise AboutPageConflictError(
            "About Us content was modified "
            "by another administrator. "
            "Refresh before saving."
        )

    # ---------------------------------
    # STORE VALIDATED DRAFT
    # ---------------------------------

    record.draft_content = (
        content.model_dump(mode="json")
    )

    record.draft_version += 1

    record.updated_by_admin_id = (
        updated_by_admin_id
    )

    record.updated_at = utc_now()

    # The API layer will commit.
    db.flush()

    return record


# =====================================
# 4. VALIDATE CONTENT FOR PUBLICATION
# =====================================

def validate_about_page_for_publication(
    db: Session,
    content: AboutPageContent,
) -> None:
    """
    Apply publication-only rules.

    The Pydantic content schema validates all manual location fields and
    the Google Maps embed URL. Publication additionally requires image
    metadata for the approved visual sections.
    """

    # ---------------------------------
    # HERO IMAGE
    # ---------------------------------

    if not content.hero.imageSrc:
        raise AboutPageValidationError(
            "About Us hero image is required."
        )

    if not content.hero.imageAlt.strip():
        raise AboutPageValidationError(
            "About Us hero image alt text "
            "is required."
        )

    # ---------------------------------
    # STORY IMAGE
    # ---------------------------------

    if not content.story.imageSrc:
        raise AboutPageValidationError(
            "Our Story image is required."
        )

    if not content.story.imageAlt.strip():
        raise AboutPageValidationError(
            "Our Story image alt text "
            "is required."
        )

    # ---------------------------------
    # MISSION IMAGE
    # ---------------------------------

    if not content.mission.imageSrc:
        raise AboutPageValidationError(
            "Our Mission image is required."
        )

    if not content.mission.imageAlt.strip():
        raise AboutPageValidationError(
            "Our Mission image alt text "
            "is required."
        )


# =====================================
# 5. PUBLISH ABOUT US PAGE
# =====================================

def publish_about_page(
    db: Session,
    expected_draft_version: int,
    published_by_admin_id: int,
) -> AboutPage:
    """
    Publish the latest saved About Us draft.

    IMPORTANT:
    - Requires an existing draft
    - Checks optimistic concurrency
    - Rejects duplicate publication
    - Revalidates stored JSON
    - Validates the featured clinic
    - Creates a published snapshot
    - Records publication metadata

    Transaction commit is handled
    by the API endpoint.
    """

    statement = (
        select(AboutPage)
        .where(
            AboutPage.scope == "global"
        )
        .with_for_update()
    )

    record = db.scalar(statement)

    # ---------------------------------
    # REQUIRE SAVED DRAFT
    # ---------------------------------

    if (
        record is None
        or record.draft_content is None
    ):
        raise AboutPageNotFoundError(
            "No About Us draft exists. "
            "Save a draft before publishing."
        )

    # ---------------------------------
    # DRAFT VERSION CHECK
    # ---------------------------------

    if (
        record.draft_version
        != expected_draft_version
    ):
        raise AboutPageConflictError(
            "About Us draft has changed. "
            "Refresh before publishing."
        )

    # ---------------------------------
    # PREVENT DUPLICATE PUBLICATION
    # ---------------------------------

    if (
        record.published_content is not None
        and record.published_version
        == record.draft_version
    ):
        raise AboutPageConflictError(
            "This About Us draft "
            "has already been published."
        )

    # ---------------------------------
    # REVALIDATE STORED DRAFT JSON
    # ---------------------------------

    try:
        content = AboutPageContent.model_validate(
            normalize_about_page_content(
                record.draft_content
            )
        )
    except ValidationError as exc:
        raise AboutPageValidationError(
            "Saved About Us content is invalid. "
            "Review and save the draft again."
        ) from exc

    # ---------------------------------
    # APPLY PUBLICATION CHECKS
    # ---------------------------------

    validate_about_page_for_publication(
        db=db,
        content=content,
    )

    # ---------------------------------
    # CREATE PUBLISHED SNAPSHOT
    # ---------------------------------

    record.published_content = (
        content.model_dump(mode="json")
    )

    record.published_version = (
        record.draft_version
    )

    record.published_by_admin_id = (
        published_by_admin_id
    )

    record.published_at = utc_now()

    db.flush()

    return record
