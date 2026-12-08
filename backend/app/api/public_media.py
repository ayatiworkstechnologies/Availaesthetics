from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.media_asset import MediaAsset
from app.services.media_storage_service import MediaStorageError, resolve_media_path
from app.services.media_usage_service import is_media_published


router = APIRouter(prefix="/api/v1/media", tags=["Public Media"])


@router.get("/{media_id}", response_class=FileResponse)
def get_public_media(media_id: int, db: Session = Depends(get_db)):
    media = db.get(MediaAsset, media_id)
    if media is None or media.status != "active" or not is_media_published(db, media_id):
        raise HTTPException(status_code=404, detail="Media not found.")
    try:
        path = resolve_media_path(media.storage_key)
    except MediaStorageError as error:
        raise HTTPException(status_code=404, detail="Media not found.") from error
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Media not found.")
    return FileResponse(
        path=path,
        media_type=media.mime_type,
        headers={
            "Cache-Control": "public, max-age=300, must-revalidate",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "inline",
        },
    )

