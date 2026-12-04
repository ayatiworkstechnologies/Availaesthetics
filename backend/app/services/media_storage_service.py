
from __future__ import annotations

import os
import re
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import BinaryIO
from uuid import uuid4

from dotenv import load_dotenv
from PIL import Image, ImageOps, UnidentifiedImageError


load_dotenv()


# ==========================================
# STORAGE CONFIGURATION
# ==========================================

BACKEND_DIR = Path(__file__).resolve().parents[2]

SUPPORTED_FORMATS = {
    "JPEG": ("image/jpeg", ".jpg"),
    "PNG": ("image/png", ".png"),
    "WEBP": ("image/webp", ".webp"),
}

STORAGE_KEY_PATTERN = re.compile(
    r"[a-f0-9]{32}\.(jpg|png|webp)"
)


# ==========================================
# CUSTOM EXCEPTIONS
# ==========================================

class MediaStorageError(Exception):
    pass


class MediaValidationError(MediaStorageError):
    pass


# ==========================================
# STORED MEDIA RESULT
# ==========================================

@dataclass(frozen=True)
class StoredMedia:

    original_filename: str

    storage_key: str

    mime_type: str

    file_size: int

    width: int

    height: int


# ==========================================
# STORAGE DIRECTORY
# ==========================================

def get_storage_directory() -> Path:

    configured_path = os.getenv(
        "MEDIA_STORAGE_DIR",
        "storage/media",
    )

    storage_directory = Path(
        configured_path
    ).expanduser()

    if not storage_directory.is_absolute():
        storage_directory = (
            BACKEND_DIR / storage_directory
        )

    storage_directory = storage_directory.resolve()

    storage_directory.mkdir(
        parents=True,
        exist_ok=True,
    )

    return storage_directory


# ==========================================
# UPLOAD LIMITS
# ==========================================

def get_max_upload_bytes() -> int:

    max_upload_mb = int(
        os.getenv("MEDIA_MAX_UPLOAD_MB", "10")
    )

    if max_upload_mb <= 0:
        raise MediaStorageError(
            "Invalid media upload configuration."
        )

    return max_upload_mb * 1024 * 1024


def validate_image_dimensions(
    width: int,
    height: int,
) -> None:

    max_width = int(
        os.getenv("MEDIA_MAX_IMAGE_WIDTH", "8192")
    )

    max_height = int(
        os.getenv("MEDIA_MAX_IMAGE_HEIGHT", "8192")
    )

    max_pixels = int(
        os.getenv(
            "MEDIA_MAX_IMAGE_PIXELS",
            "20000000",
        )
    )

    if min(max_width, max_height, max_pixels) <= 0:
        raise MediaStorageError(
            "Invalid image dimension configuration."
        )

    if width <= 0 or height <= 0:
        raise MediaValidationError(
            "Invalid image dimensions."
        )

    if width > max_width or height > max_height:
        raise MediaValidationError(
            "Image dimensions exceed the allowed limit."
        )

    if width * height > max_pixels:
        raise MediaValidationError(
            "Image contains too many pixels."
        )


# ==========================================
# ORIGINAL FILENAME VALIDATION
# ==========================================

def validate_original_filename(
    filename: str,
) -> str:

    filename = filename.strip()

    if not filename or len(filename) > 255:
        raise MediaValidationError(
            "Invalid media filename."
        )

    if (
        "/" in filename
        or "\\" in filename
        or filename in {".", ".."}
        or any(ord(char) < 32 for char in filename)
        or "\x7f" in filename
    ):
        raise MediaValidationError(
            "Invalid characters in media filename."
        )

    return filename


# ==========================================
# SECURE STORAGE PATH
# ==========================================

def resolve_media_path(
    storage_key: str,
) -> Path:

    if not STORAGE_KEY_PATTERN.fullmatch(
        storage_key
    ):
        raise MediaValidationError(
            "Invalid media storage key."
        )

    storage_directory = get_storage_directory()

    media_path = storage_directory / storage_key

    if (
        media_path.is_symlink()
        or media_path.resolve().parent
        != storage_directory
    ):
        raise MediaValidationError(
            "Invalid media storage path."
        )

    return media_path


# ==========================================
# READ AND VALIDATE UPLOAD SIZE
# ==========================================

def read_upload(
    file: BinaryIO,
) -> bytes:

    max_bytes = get_max_upload_bytes()

    file.seek(0)

    content = file.read(max_bytes + 1)

    if not content:
        raise MediaValidationError(
            "The uploaded file is empty."
        )

    if len(content) > max_bytes:
        raise MediaValidationError(
            "The uploaded file exceeds "
            "the maximum allowed size."
        )

    return content


# ==========================================
# VALIDATE AND NORMALIZE IMAGE
# ==========================================

def prepare_image(
    content: bytes,
    declared_content_type: str | None = None,
) -> tuple[Image.Image, str]:

    try:

        # Inspect the image before full decoding.
        with Image.open(
            BytesIO(content),
            formats=list(SUPPORTED_FORMATS),
        ) as image:

            image_format = image.format

            if image_format not in SUPPORTED_FORMATS:
                raise MediaValidationError(
                    "Unsupported image format."
                )

            validate_image_dimensions(
                image.width,
                image.height,
            )

            if getattr(image, "n_frames", 1) != 1:
                raise MediaValidationError(
                    "Animated images are not supported."
                )

            expected_mime_type = (
                SUPPORTED_FORMATS[image_format][0]
            )

            if declared_content_type:

                declared_mime = (
                    declared_content_type
                    .split(";", 1)[0]
                    .strip()
                    .lower()
                )

                if declared_mime not in {
                    expected_mime_type,
                    "application/octet-stream",
                }:
                    raise MediaValidationError(
                        "File content does not match "
                        "the declared MIME type."
                    )

            image.verify()

        # Reopen after verification and decode.
        with Image.open(
            BytesIO(content),
            formats=list(SUPPORTED_FORMATS),
        ) as image:

            image.load()

            oriented_image = ImageOps.exif_transpose(
                image
            )

            validate_image_dimensions(
                oriented_image.width,
                oriented_image.height,
            )

            has_transparency = (
                "A" in oriented_image.getbands()
                or "transparency" in oriented_image.info
            )

            if image_format == "JPEG":
                normalized_image = (
                    oriented_image.convert("RGB")
                )

            elif has_transparency:
                normalized_image = (
                    oriented_image.convert("RGBA")
                )

            else:
                normalized_image = (
                    oriented_image.convert("RGB")
                )

            # Do not retain unnecessary embedded
            # metadata, such as EXIF GPS information.
            normalized_image.info.clear()

            return normalized_image, image_format

    except MediaValidationError:
        raise

    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        ValueError,
        SyntaxError,
    ) as error:

        raise MediaValidationError(
            "Invalid, corrupted or unsupported image."
        ) from error


# ==========================================
# SAVE MEDIA FILE
# ==========================================

def save_media_file(
    file: BinaryIO,
    original_filename: str,
    declared_content_type: str | None = None,
) -> StoredMedia:

    filename = validate_original_filename(
        original_filename
    )

    content = read_upload(file)

    image, image_format = prepare_image(
        content,
        declared_content_type,
    )

    mime_type, extension = (
        SUPPORTED_FORMATS[image_format]
    )

    storage_key = (
        f"{uuid4().hex}{extension}"
    )

    media_path = resolve_media_path(storage_key)

    file_created = False

    try:

        save_options = {}

        if image_format == "JPEG":
            save_options = {
                "quality": 90,
                "optimize": True,
            }

        elif image_format == "WEBP":
            save_options = {
                "lossless": True,
            }

        with media_path.open("xb") as destination:

            file_created = True

            image.save(
                destination,
                format=image_format,
                **save_options,
            )

        file_size = media_path.stat().st_size

        if (
            file_size <= 0
            or file_size > get_max_upload_bytes()
        ):
            raise MediaValidationError(
                "Processed image exceeds "
                "the permitted storage size."
            )

        return StoredMedia(
            original_filename=filename,
            storage_key=storage_key,
            mime_type=mime_type,
            file_size=file_size,
            width=image.width,
            height=image.height,
        )

    except Exception:

        # Remove incomplete files when saving fails.
        if file_created:
            media_path.unlink(missing_ok=True)

        raise

    finally:
        image.close()


# ==========================================
# DELETE STORED FILE
# ==========================================

def delete_media_file(
    storage_key: str,
) -> None:

    media_path = resolve_media_path(
        storage_key
    )

    media_path.unlink(missing_ok=True)
