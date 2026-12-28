
from __future__ import annotations

import logging
from typing import BinaryIO
from uuid import uuid4

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.location import Location
from app.models.media_asset import MediaAsset

from app.schemas.media import (
    MediaAdminResponse,
    MediaListQuery,
    MediaListResponse,
    MediaUpdateRequest,
    MediaUploadMetadata,
)

from app.services.media_storage_service import (
    delete_media_file,
    resolve_media_path,
    save_media_file,
)
from app.services.media_usage_service import find_media_usage


logger = logging.getLogger(__name__)


def delete_unused_media(db: Session, media_id: int):
    media = db.scalar(select(MediaAsset).where(MediaAsset.id == media_id).with_for_update())
    if media is None:
        raise MediaNotFoundError("Media asset not found.")
    usages = find_media_usage(db, media_id, include_retained=True)
    if usages:
        references = ", ".join(sorted({f"{usage.module} ({usage.reference_type})" for usage in usages}))
        raise MediaConflictError(f"This asset is used in {references}. Remove or replace those references before deleting it.")
    path = resolve_media_path(media.storage_key)
    staged = path.with_name(f".delete-{uuid4().hex}-{path.name}")
    moved = False
    try:
        db.delete(media)
        db.flush()
        if path.exists():
            if not path.is_file():
                raise OSError("The stored path is not a file.")
            path.rename(staged)
            moved = True
        db.commit()
    except Exception:
        db.rollback()
        if moved:
            staged.rename(path)
        raise
    if moved:
        try:
            staged.unlink()
        except OSError:
            logger.exception("Failed to clean up quarantined media file %s", staged.name)


# ==========================================
# CUSTOM EXCEPTIONS
# ==========================================

class MediaServiceError(Exception):
    pass


class MediaNotFoundError(MediaServiceError):
    pass


class MediaConflictError(MediaServiceError):
    pass


class MediaLocationError(MediaServiceError):
    pass


# ==========================================
# VALIDATE MEDIA LOCATION
# ==========================================

def validate_media_location(
    db: Session,
    metadata: MediaUploadMetadata,
) -> None:

    if metadata.scope == "global":

        if metadata.location_id is not None:
            raise MediaLocationError(
                "Global media cannot belong "
                "to a clinic."
            )

        return

    if metadata.location_id is None:
        raise MediaLocationError(
            "Location media requires a location ID."
        )

    location = db.get(
        Location,
        metadata.location_id,
    )

    if location is None:
        raise MediaLocationError(
            "The selected location does not exist."
        )


# ==========================================
# CLEANUP FAILED UPLOAD
# ==========================================

def cleanup_failed_upload(
    storage_key: str,
) -> None:

    try:

        delete_media_file(storage_key)

    except Exception:

        logger.exception(
            "Failed to clean up media file: %s",
            storage_key,
        )


# ==========================================
# CREATE MEDIA
# ==========================================

def create_media(
    db: Session,
    file: BinaryIO,
    original_filename: str,
    declared_content_type: str | None,
    metadata: MediaUploadMetadata,
    admin_id: int,
) -> MediaAsset:

    # Validate database relationships before
    # writing the physical image file.

    validate_media_location(
        db,
        metadata,
    )

    # Validate and store the physical file.

    stored_media = save_media_file(
        file=file,
        original_filename=original_filename,
        declared_content_type=declared_content_type,
    )

    try:

        media = MediaAsset(
            title=metadata.title,
            original_filename=(
                stored_media.original_filename
            ),
            storage_key=stored_media.storage_key,
            mime_type=stored_media.mime_type,
            file_size=stored_media.file_size,
            width=stored_media.width,
            height=stored_media.height,
            alt_text=metadata.alt_text,
            caption=metadata.caption,
            scope=metadata.scope,
            location_id=metadata.location_id,
            uploaded_by=admin_id,
            status="active",
        )

        db.add(media)

        db.flush()

        db.refresh(media)

    except Exception:

        # No commit has been attempted.
        # Roll back and remove the uploaded file.

        try:
            db.rollback()
        finally:
            cleanup_failed_upload(
                stored_media.storage_key
            )

        raise

    try:

        db.commit()

    except Exception:

        # A commit failure can have an uncertain
        # outcome if the database connection fails.
        # Preserve the file for reconciliation
        # rather than risk breaking a saved record.

        logger.exception(
            "Media commit failed for storage key: %s",
            stored_media.storage_key,
        )

        db.rollback()

        raise

    return media


# ==========================================
# GET SINGLE MEDIA
# ==========================================

def get_media(
    db: Session,
    media_id: int,
) -> MediaAsset:

    media = db.get(
        MediaAsset,
        media_id,
    )

    if media is None:
        raise MediaNotFoundError(
            "Media asset not found."
        )

    return media


# ==========================================
# LIST MEDIA ASSETS
# ==========================================

def list_media(
    db: Session,
    query: MediaListQuery,
) -> MediaListResponse:

    conditions = []

    # ------------------------------------------
    # SEARCH
    # ------------------------------------------

    if query.search:

        search_value = query.search.strip()

        if search_value:

            conditions.append(
                or_(
                    MediaAsset.title.contains(
                        search_value,
                        autoescape=True,
                    ),
                    MediaAsset.original_filename.contains(
                        search_value,
                        autoescape=True,
                    ),
                )
            )

    # ------------------------------------------
    # SCOPE FILTER
    # ------------------------------------------

    if query.scope is not None:

        conditions.append(
            MediaAsset.scope == query.scope
        )

    # ------------------------------------------
    # LOCATION FILTER
    # ------------------------------------------

    if query.location_id is not None:

        conditions.append(
            MediaAsset.location_id
            == query.location_id
        )

    # ------------------------------------------
    # STATUS FILTER
    # ------------------------------------------

    if query.status is not None:

        conditions.append(
            MediaAsset.status == query.status
        )

    # ------------------------------------------
    # TOTAL RECORD COUNT
    # ------------------------------------------

    count_statement = (
        select(func.count(MediaAsset.id))
        .where(*conditions)
    )

    total = db.scalar(count_statement) or 0

    # ------------------------------------------
    # SORTING
    # ------------------------------------------

    if query.sort_order == "oldest":

        order_by = (
            MediaAsset.created_at.asc(),
            MediaAsset.id.asc(),
        )

    else:

        order_by = (
            MediaAsset.created_at.desc(),
            MediaAsset.id.desc(),
        )

    # ------------------------------------------
    # PAGINATION
    # ------------------------------------------

    offset = (
        (query.page - 1) * query.page_size
    )

    statement = (
        select(MediaAsset)
        .where(*conditions)
        .order_by(*order_by)
        .offset(offset)
        .limit(query.page_size)
    )

    media_items = db.scalars(
        statement
    ).all()

    total_pages = (
        total + query.page_size - 1
    ) // query.page_size

    # ------------------------------------------
    # RESPONSE
    # ------------------------------------------

    return MediaListResponse(
        items=[
            MediaAdminResponse.model_validate(item)
            for item in media_items
        ],
        total=total,
        page=query.page,
        page_size=query.page_size,
        total_pages=total_pages,
    )


# ==========================================
# UPDATE MEDIA METADATA
# ==========================================

def update_media_metadata(
    db: Session,
    media_id: int,
    payload: MediaUpdateRequest,
) -> MediaAsset:

    if payload.status == "archived":
        media = db.scalar(
            select(MediaAsset)
            .where(MediaAsset.id == media_id)
            .with_for_update()
        )
        if media is None:
            raise MediaNotFoundError("Media asset not found.")
    else:
        media = get_media(
            db,
            media_id,
        )

    if media.status != "active" and payload.status != "active":

        raise MediaConflictError(
            "Archived media cannot be edited."
        )

    update_data = payload.model_dump(
        exclude_unset=True,
    )

    allowed_fields = {
        "title",
        "alt_text",
        "caption",
        "status",
    }

    if payload.status == "archived":
        usages = find_media_usage(db, media_id)
        if usages:
            locations = ", ".join(
                sorted({f"{usage.module} ({usage.reference_type})" for usage in usages})
            )
            raise MediaConflictError(
                f"Media is still in use by: {locations}."
            )

    try:

        for field, value in update_data.items():

            if field in allowed_fields:

                setattr(
                    media,
                    field,
                    value,
                )

        db.flush()

        db.refresh(media)

        db.commit()

    except Exception:

        db.rollback()

        raise

    return media
