from datetime import datetime, timezone

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.media_asset import MediaAsset
from app.models.treatment_category import TreatmentCategory
from app.models.website_chrome import WebsiteChrome
from app.schemas.website_chrome import FooterSettings, HeaderSettings, Section, SocialSettings
from app.services.treatment_service import RESERVED_NAVIGATION_ROOTS

MODELS = {"header": HeaderSettings, "footer": FooterSettings, "social": SocialSettings}


def get_section(db: Session, section: Section, *, lock: bool = False) -> WebsiteChrome:
    query = select(WebsiteChrome).where(WebsiteChrome.section == section)
    row = db.scalar(query.with_for_update() if lock else query)
    if row is None:
        raise HTTPException(404, "Website settings are not initialized.")
    return row


def published_settings(db: Session) -> dict:
    return {row.section: rendered_content(db, row.section, row.published_content) for row in db.scalars(select(WebsiteChrome))}


def rendered_content(db: Session, section: Section, content: dict) -> dict:
    if section != "header":
        return content
    items = content.get("navigation", [])
    slugs = {item.get("category_slug") or item["id"] for item in items if not item.get("category_id") and
             (item.get("category_slug") or item["id"] in {"aesthetics", "wellness"})}
    if not slugs:
        return content
    ids = dict(db.execute(select(TreatmentCategory.slug, TreatmentCategory.id).where(
        TreatmentCategory.parent_id.is_(None), TreatmentCategory.slug.in_(slugs)
    )).all())
    return {**content, "navigation": [
        {**item, "category_id": category_id}
        if not item.get("category_id") and (item.get("category_slug") or item["id"] in {"aesthetics", "wellness"})
        and (category_id := ids.get(item.get("category_slug") or item["id"])) else item
        for item in items
    ]}


def admin_snapshot(db: Session, row: WebsiteChrome) -> dict:
    return {
        "version": row.version, "published_version": row.published_version,
        "saved_at": row.saved_at, "published_at": row.published_at,
        "draft_content": rendered_content(db, row.section, row.draft_content),
        "published_content": rendered_content(db, row.section, row.published_content),
    }


def change_section(db: Session, section: Section, expected_version: int, content: dict | None) -> WebsiteChrome:
    row = get_section(db, section, lock=True)
    if row.version != expected_version:
        raise HTTPException(409, "These settings changed in another session. Reload before saving or publishing.")
    try:
        validated = MODELS[section].model_validate(row.draft_content if content is None else content).model_dump(mode="json")
        data = rendered_content(db, section, validated)
        snapshot = MODELS[section].model_validate(data).model_dump(mode="json")
    except ValidationError as error:
        raise HTTPException(422, error.errors(include_context=False, include_input=False, include_url=False)) from error
    if section == "header":
        ids = {item["category_id"] for item in snapshot["navigation"] if item["category_id"]}
        valid = set(db.scalars(select(TreatmentCategory.id).where(
            TreatmentCategory.parent_id.is_(None), TreatmentCategory.id.in_(ids),
            TreatmentCategory.is_active.is_(True), TreatmentCategory.slug.not_in(RESERVED_NAVIGATION_ROOTS)
        ).with_for_update())) if ids else set()
        previous = rendered_content(db, section, row.draft_content)
        existing = {item.get("category_id") for item in previous["navigation"]}
        legacy = {item.get("category_slug") for item in previous["navigation"]}
        if ids - valid - existing or any(
            item["category_slug"] and not item["category_id"] and item["category_slug"] not in legacy
            for item in snapshot["navigation"]
        ):
            raise HTTPException(422, "Select an existing main treatment category.")
        for item in snapshot["navigation"]:
            if item["category_id"]:
                item["category_slug"] = None
    if logo := snapshot.get("logo"):
        asset = db.scalar(select(MediaAsset).where(MediaAsset.id == int(logo.rsplit("/", 1)[1])).with_for_update())
        if not asset or asset.scope != "global" or asset.location_id is not None or asset.status != "active" or asset.mime_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise HTTPException(422, "Logo must be an active global JPEG, PNG, or WebP image from the Media Library.")
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    row.version += 1
    if content is None:
        row.published_content = snapshot
        row.published_version = row.version
        row.published_at = now
    else:
        row.draft_content = snapshot
        row.saved_at = now
    db.commit()
    db.refresh(row)
    return row
