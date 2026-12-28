
from __future__ import annotations

import logging
from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    Response,
    UploadFile,
)
from fastapi.responses import FileResponse
from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db

from app.core.permissions import require_super_admin
from app.core.csrf import verify_admin_request_origin

from app.models.admin_user import AdminUser

from app.schemas.media import (
    MediaActionResponse,
    MediaAdminResponse,
    MediaListQuery,
    MediaListResponse,
    MediaUpdateRequest,
    MediaUploadMetadata,
)

from app.services.media_service import (
    MediaConflictError,
    MediaLocationError,
    MediaNotFoundError,
    create_media,
    delete_unused_media,
    get_media,
    list_media,
    update_media_metadata,
)

from app.services.media_storage_service import (
    MediaStorageError,
    MediaValidationError,
    resolve_media_path,
)
from app.services.media_usage_service import find_media_usage


logger = logging.getLogger(__name__)


# ==========================================
# ADMIN MEDIA ROUTER
# ==========================================

router = APIRouter(
    prefix="/admin/media",
    tags=["Admin - Media Library"],
    dependencies=[
        Depends(require_super_admin),
    ],
)


@router.delete("/{media_id}", status_code=204)
def delete_admin_media(media_id: int, request: Request, db: Session = Depends(get_db)):
    verify_admin_request_origin(request)
    try:
        delete_unused_media(db, media_id)
    except MediaNotFoundError as error:
        raise HTTPException(404, str(error)) from error
    except MediaConflictError as error:
        raise HTTPException(409, str(error)) from error
    except (SQLAlchemyError, MediaStorageError, OSError) as error:
        logger.exception("Media deletion failed.")
        raise HTTPException(500, "Unable to delete this media asset safely.") from error
    return Response(status_code=204)


# ==========================================
# VALIDATION ERROR HELPER
# ==========================================

def validation_error_response(
    error: ValidationError,
) -> HTTPException:

    return HTTPException(
        status_code=422,
        detail=error.errors(
            include_context=False,
            include_input=False,
            include_url=False,
        ),
    )


# ==========================================
# GET MEDIA LIBRARY
# ==========================================

@router.get(
    "",
    response_model=MediaListResponse,
)
def get_admin_media_list(
    page: int = Query(
        default=1,
        ge=1,
    ),
    page_size: int = Query(
        default=20,
        ge=1,
        le=100,
    ),
    search: str | None = Query(
        default=None,
        max_length=255,
    ),
    scope: Literal[
        "global",
        "location",
    ] | None = Query(default=None),
    location_id: int | None = Query(
        default=None,
        gt=0,
    ),
    status: Literal[
        "active",
        "archived",
        "all",
    ] = Query(default="active"),
    sort_order: Literal[
        "newest",
        "oldest",
    ] = Query(default="newest"),
    db: Session = Depends(get_db),
):

    try:

        query = MediaListQuery(
            page=page,
            page_size=page_size,
            search=search,
            scope=scope,
            location_id=location_id,
            status=(
                None if status == "all"
                else status
            ),
            sort_order=sort_order,
        )

    except ValidationError as error:

        raise validation_error_response(
            error
        ) from error

    return list_media(
        db,
        query,
    )


# ==========================================
# UPLOAD MEDIA
# ==========================================

@router.post(
    "/upload",
    response_model=MediaActionResponse,
    status_code=201,
)
def upload_admin_media(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(
        ...,
        min_length=1,
        max_length=255,
    ),
    alt_text: str | None = Form(
        default=None,
        max_length=255,
    ),
    caption: str | None = Form(
        default=None,
        max_length=2000,
    ),
    scope: Literal[
        "global",
        "location",
    ] = Form(default="global"),
    location_id: int | None = Form(
        default=None,
        gt=0,
    ),
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(
        require_super_admin
    ),
):

    # Protect cookie-authenticated mutations.
    verify_admin_request_origin(request)

    try:

        metadata = MediaUploadMetadata(
            title=title,
            alt_text=alt_text,
            caption=caption,
            scope=scope,
            location_id=location_id,
        )

        media = create_media(
            db=db,
            file=file.file,
            original_filename=file.filename or "",
            declared_content_type=file.content_type,
            metadata=metadata,
            admin_id=admin.id,
        )

        return MediaActionResponse(
            message="Media uploaded successfully.",
            media=MediaAdminResponse.model_validate(
                media
            ),
        )

    except ValidationError as error:

        raise validation_error_response(
            error
        ) from error

    except (
        MediaValidationError,
        MediaLocationError,
    ) as error:

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except (
        MediaStorageError,
        SQLAlchemyError,
        OSError,
    ) as error:

        logger.exception(
            "Media upload failed."
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to upload media.",
        ) from error


# ==========================================
# GET SINGLE MEDIA RECORD
# ==========================================

@router.get(
    "/{media_id}",
    response_model=MediaAdminResponse,
)
def get_admin_media(
    media_id: int,
    db: Session = Depends(get_db),
):

    try:

        media = get_media(
            db,
            media_id,
        )

        response = MediaAdminResponse.model_validate(media).model_dump()
        response["usage"] = [
            {
                "module": usage.module,
                "record_id": usage.record_id,
                "field": usage.field,
                "reference_type": usage.reference_type,
            }
            for usage in find_media_usage(db, media_id)
        ]
        return response

    except MediaNotFoundError as error:

        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error


# ==========================================
# UPDATE MEDIA METADATA
# ==========================================

@router.patch(
    "/{media_id}",
    response_model=MediaActionResponse,
)
def update_admin_media(
    media_id: int,
    request: Request,
    payload: MediaUpdateRequest,
    db: Session = Depends(get_db),
):

    verify_admin_request_origin(request)

    try:

        media = update_media_metadata(
            db,
            media_id,
            payload,
        )

        return MediaActionResponse(
            message="Media metadata updated successfully.",
            media=MediaAdminResponse.model_validate(
                media
            ),
        )

    except MediaNotFoundError as error:

        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    except MediaConflictError as error:

        raise HTTPException(
            status_code=409,
            detail=str(error),
        ) from error

    except SQLAlchemyError as error:

        logger.exception(
            "Media metadata update failed."
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to update media.",
        ) from error


# ==========================================
# AUTHENTICATED MEDIA PREVIEW
# ==========================================

@router.get(
    "/{media_id}/preview",
    response_class=FileResponse,
)
def preview_admin_media(
    media_id: int,
    db: Session = Depends(get_db),
):

    try:

        media = get_media(
            db,
            media_id,
        )

    except MediaNotFoundError as error:

        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    try:

        media_path = resolve_media_path(
            media.storage_key
        )

    except MediaStorageError as error:

        logger.exception(
            "Invalid stored media path."
        )

        raise HTTPException(
            status_code=404,
            detail="Media file not available.",
        ) from error

    if not media_path.is_file():

        raise HTTPException(
            status_code=404,
            detail="Media file not available.",
        )

    return FileResponse(
        path=media_path,
        media_type=media.mime_type,
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "inline",
        },
    )
