from copy import deepcopy

from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.blog_page_settings import BlogPageSettings
from app.schemas.blog import media_id_from_path
from app.schemas.blog_page_settings import (
    BlogPageSettingsAdminResponse,
    BlogPageSettingsContent,
    BlogPageSettingsDraftUpdate,
)
from app.services.blog_service import BlogConflictError, BlogValidationError, utc_now, validate_global_media


def _response(record: BlogPageSettings | None) -> BlogPageSettingsAdminResponse:
    return BlogPageSettingsAdminResponse(
        scope="global",
        draft_content=(
            BlogPageSettingsContent.model_validate(record.draft_content)
            if record and record.draft_content
            else None
        ),
        published_content=(
            BlogPageSettingsContent.model_validate(record.published_content)
            if record and record.published_content
            else None
        ),
        draft_version=record.draft_version if record else 0,
        published_version=record.published_version if record else 0,
        updated_at=record.updated_at if record else None,
        published_at=record.published_at if record else None,
    )


def _media_ids(content: BlogPageSettingsContent) -> set[int]:
    return {
        media_id
        for path in (content.desktop_hero_image, content.mobile_hero_image, content.social_image)
        if (media_id := media_id_from_path(path)) is not None
    }


def get_settings_admin(db: Session) -> BlogPageSettingsAdminResponse:
    return _response(db.scalar(select(BlogPageSettings).where(BlogPageSettings.scope == "global")))


def save_settings_draft(
    db: Session, payload: BlogPageSettingsDraftUpdate, admin_id: int
) -> BlogPageSettingsAdminResponse:
    record = db.scalar(
        select(BlogPageSettings)
        .where(BlogPageSettings.scope == "global")
        .with_for_update()
    )
    current_version = record.draft_version if record else 0
    if current_version != payload.expected_draft_version:
        raise BlogConflictError("Draft version conflict. Refresh before saving.")
    validate_global_media(db, _media_ids(payload.content))
    if record is None:
        record = BlogPageSettings(scope="global", draft_version=0, published_version=0)
        db.add(record)
    record.draft_content = payload.content.model_dump(mode="json")
    record.draft_version += 1
    record.updated_by_admin_id = admin_id
    try:
        db.commit()
        db.refresh(record)
        return _response(record)
    except Exception:
        db.rollback()
        raise


def publish_settings(db: Session, expected_version: int, admin_id: int):
    record = db.scalar(
        select(BlogPageSettings)
        .where(BlogPageSettings.scope == "global")
        .with_for_update()
    )
    if record is None or not record.draft_content:
        raise BlogValidationError(["Save Blogs page settings before publishing."])
    if record.draft_version != expected_version:
        raise BlogConflictError("Draft version conflict. Refresh before publishing.")
    if record.published_version == record.draft_version:
        raise BlogConflictError("This draft version is already published.")
    try:
        content = BlogPageSettingsContent.model_validate(record.draft_content)
    except ValidationError as error:
        raise BlogValidationError([item["msg"] for item in error.errors()]) from error
    validate_global_media(db, _media_ids(content))
    record.published_content = deepcopy(content.model_dump(mode="json"))
    record.published_version = record.draft_version
    record.published_by_admin_id = admin_id
    record.published_at = utc_now()
    try:
        db.commit()
        db.refresh(record)
        return _response(record)
    except Exception:
        db.rollback()
        raise


def get_public_settings(db: Session) -> BlogPageSettingsContent | None:
    content = db.scalar(
        select(BlogPageSettings.published_content).where(BlogPageSettings.scope == "global")
    )
    return BlogPageSettingsContent.model_validate(content) if content else None
