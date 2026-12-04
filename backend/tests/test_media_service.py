
from io import BytesIO

import pytest
from PIL import Image

from app.services.media_storage_service import (
    MediaValidationError,
    save_media_file,
    resolve_media_path,
    delete_media_file,
)


# ==========================================
# TEST CONFIGURATION
# ==========================================

@pytest.fixture(autouse=True)
def configure_test_storage(tmp_path, monkeypatch):

    monkeypatch.setenv(
        "MEDIA_STORAGE_DIR",
        str(tmp_path),
    )

    monkeypatch.setenv(
        "MEDIA_MAX_UPLOAD_MB",
        "10",
    )

    monkeypatch.setenv(
        "MEDIA_MAX_IMAGE_WIDTH",
        "8192",
    )

    monkeypatch.setenv(
        "MEDIA_MAX_IMAGE_HEIGHT",
        "8192",
    )

    monkeypatch.setenv(
        "MEDIA_MAX_IMAGE_PIXELS",
        "20000000",
    )


# ==========================================
# GENERATE TEST IMAGE
# ==========================================

def create_test_image(
    image_format="PNG",
    size=(1200, 800),
):

    buffer = BytesIO()

    with Image.new(
        "RGB",
        size,
        color="#0B253B",
    ) as image:

        image.save(
            buffer,
            format=image_format,
        )

    buffer.seek(0)

    return buffer


# ==========================================
# VALID IMAGE UPLOAD
# ==========================================

@pytest.mark.parametrize(
    "image_format,filename,mime_type",
    [
        ("PNG", "banner.png", "image/png"),
        ("JPEG", "banner.jpg", "image/jpeg"),
        ("WEBP", "banner.webp", "image/webp"),
    ],
)
def test_valid_image_upload(
    image_format,
    filename,
    mime_type,
):

    result = save_media_file(
        file=create_test_image(image_format),
        original_filename=filename,
        declared_content_type=mime_type,
    )

    assert result.width == 1200
    assert result.height == 800
    assert result.mime_type == mime_type
    assert result.file_size > 0

    assert resolve_media_path(
        result.storage_key
    ).is_file()


# ==========================================
# INVALID IMAGE
# ==========================================

def test_invalid_image_rejected():

    with pytest.raises(MediaValidationError):

        save_media_file(
            file=BytesIO(b"Invalid image"),
            original_filename="invalid.png",
            declared_content_type="image/png",
        )


# ==========================================
# EMPTY FILE
# ==========================================

def test_empty_file_rejected():

    with pytest.raises(MediaValidationError):

        save_media_file(
            file=BytesIO(b""),
            original_filename="empty.png",
            declared_content_type="image/png",
        )


# ==========================================
# OVERSIZED FILE
# ==========================================

def test_oversized_file_rejected(monkeypatch):

    monkeypatch.setenv(
        "MEDIA_MAX_UPLOAD_MB",
        "1",
    )

    oversized_content = BytesIO(
        b"x" * (1024 * 1024 + 1)
    )

    with pytest.raises(MediaValidationError):

        save_media_file(
            file=oversized_content,
            original_filename="large.png",
            declared_content_type="image/png",
        )


# ==========================================
# INVALID IMAGE DIMENSIONS
# ==========================================

def test_large_image_dimensions_rejected(
    monkeypatch,
):

    monkeypatch.setenv(
        "MEDIA_MAX_IMAGE_WIDTH",
        "100",
    )

    with pytest.raises(MediaValidationError):

        save_media_file(
            file=create_test_image(
                size=(200, 200)
            ),
            original_filename="large.png",
            declared_content_type="image/png",
        )


# ==========================================
# MIME TYPE VALIDATION
# ==========================================

def test_mime_type_mismatch_rejected():

    with pytest.raises(MediaValidationError):

        save_media_file(
            file=create_test_image("PNG"),
            original_filename="image.jpg",
            declared_content_type="image/jpeg",
        )


# ==========================================
# DIRECTORY TRAVERSAL PROTECTION
# ==========================================

def test_invalid_storage_path_rejected():

    with pytest.raises(MediaValidationError):

        resolve_media_path(
            "../../test.png"
        )


def test_invalid_filename_rejected():

    with pytest.raises(MediaValidationError):

        save_media_file(
            file=create_test_image(),
            original_filename="../../test.png",
            declared_content_type="image/png",
        )


# ==========================================
# UNIQUE STORAGE KEYS
# ==========================================

def test_unique_storage_keys():

    first = save_media_file(
        file=create_test_image(),
        original_filename="banner.png",
        declared_content_type="image/png",
    )

    second = save_media_file(
        file=create_test_image(),
        original_filename="banner.png",
        declared_content_type="image/png",
    )

    assert (
        first.storage_key
        != second.storage_key
    )


# ==========================================
# INTERNAL CLEANUP
# ==========================================

def test_media_file_cleanup():

    result = save_media_file(
        file=create_test_image(),
        original_filename="cleanup.png",
        declared_content_type="image/png",
    )

    path = resolve_media_path(
        result.storage_key
    )

    assert path.exists()

    delete_media_file(
        result.storage_key
    )

    assert not path.exists()
