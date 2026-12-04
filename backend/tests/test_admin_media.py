
from io import BytesIO

import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from PIL import Image

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db

from app.core.auth import get_current_admin

from app.models.admin_user import AdminUser
from app.models.location import Location
from app.models.media_asset import MediaAsset

from app.api.admin_media import router


MEDIA_URL = "/api/v1/admin/media"

TRUSTED_HEADERS = {
    "Origin": "http://localhost:3000"
}


# ==========================================
# TEST FIXTURE
# ==========================================

@pytest.fixture
def media_environment(tmp_path, monkeypatch):

    monkeypatch.setenv(
        "MEDIA_STORAGE_DIR",
        str(tmp_path),
    )

    monkeypatch.setenv(
        "ADMIN_ALLOWED_ORIGINS",
        "http://localhost:3000",
    )

    monkeypatch.setenv(
        "MEDIA_MAX_UPLOAD_MB",
        "10",
    )

    engine = create_engine(
        "sqlite://",
        connect_args={
            "check_same_thread": False,
        },
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(
        connection,
        connection_record,
    ):
        cursor = connection.cursor()
        cursor.execute(
            "PRAGMA foreign_keys=ON"
        )
        cursor.close()

    Base.metadata.create_all(
        engine,
        tables=[
            AdminUser.__table__,
            Location.__table__,
            MediaAsset.__table__,
        ],
    )

    # Create isolated test users and clinic.

    with Session(
        engine,
        expire_on_commit=False,
    ) as db:

        super_admin = AdminUser(
            full_name="Test Super Admin",
            email="super@example.invalid",
            password_hash="test-only",
            role="super_admin",
            is_active=True,
        )

        location_admin = AdminUser(
            full_name="Test Location Admin",
            email="location@example.invalid",
            password_hash="test-only",
            role="location_admin",
            is_active=True,
        )

        location = Location(
            name="Test Cypress",
            slug="test-cypress",
            is_active=True,
            publication_status="draft",
        )

        db.add_all([
            super_admin,
            location_admin,
            location,
        ])

        db.commit()

        super_admin_id = super_admin.id
        location_admin_id = location_admin.id
        location_id = location.id

    def override_get_db():

        with Session(
            engine,
            expire_on_commit=False,
        ) as db:

            yield db

    def override_current_admin():

        with Session(engine) as db:

            return db.get(
                AdminUser,
                super_admin_id,
            )

    test_app = FastAPI()

    test_app.include_router(
        router,
        prefix="/api/v1",
    )

    test_app.dependency_overrides[
        get_db
    ] = override_get_db

    test_app.dependency_overrides[
        get_current_admin
    ] = override_current_admin

    try:

        with TestClient(test_app) as client:

            yield {
                "app": test_app,
                "client": client,
                "engine": engine,
                "location_id": location_id,
                "location_admin_id": location_admin_id,
            }

    finally:

        test_app.dependency_overrides.clear()

        engine.dispose()


# ==========================================
# GENERATE TEST IMAGE
# ==========================================

def create_image_bytes():

    buffer = BytesIO()

    with Image.new(
        "RGB",
        (800, 600),
        color="#0B253B",
    ) as image:

        image.save(buffer, format="PNG")

    return buffer.getvalue()


def upload_image(
    client,
    title="Test Banner",
    scope="global",
    location_id=None,
):

    data = {
        "title": title,
        "scope": scope,
    }

    if location_id is not None:

        data["location_id"] = str(
            location_id
        )

    return client.post(
        f"{MEDIA_URL}/upload",
        headers=TRUSTED_HEADERS,
        data=data,
        files={
            "file": (
                "banner.png",
                create_image_bytes(),
                "image/png",
            ),
        },
    )


# ==========================================
# AUTHENTICATION REQUIRED
# ==========================================

def test_unauthenticated_access(
    media_environment,
):

    app = media_environment["app"]

    app.dependency_overrides.pop(
        get_current_admin
    )

    response = media_environment[
        "client"
    ].get(MEDIA_URL)

    assert response.status_code == 401


# ==========================================
# LOCATION ADMIN RESTRICTION
# ==========================================

def test_location_admin_denied(
    media_environment,
):

    def override_location_admin():

        with Session(
            media_environment["engine"]
        ) as db:

            return db.get(
                AdminUser,
                media_environment[
                    "location_admin_id"
                ],
            )

    media_environment[
        "app"
    ].dependency_overrides[
        get_current_admin
    ] = override_location_admin

    response = media_environment[
        "client"
    ].get(MEDIA_URL)

    assert response.status_code == 403


# ==========================================
# CSRF PROTECTION
# ==========================================

def test_untrusted_origin_rejected(
    media_environment,
):

    client = media_environment["client"]

    response = client.post(
        f"{MEDIA_URL}/upload",
        headers={
            "Origin": "https://untrusted.invalid"
        },
        data={
            "title": "Invalid Origin",
            "scope": "global",
        },
        files={
            "file": (
                "banner.png",
                create_image_bytes(),
                "image/png",
            ),
        },
    )

    assert response.status_code == 403


# ==========================================
# GLOBAL MEDIA UPLOAD
# ==========================================

def test_global_media_upload(
    media_environment,
):

    response = upload_image(
        media_environment["client"]
    )

    assert response.status_code == 201

    media = response.json()["media"]

    assert media["scope"] == "global"
    assert media["location_id"] is None
    assert media["width"] == 800
    assert media["height"] == 600

    assert "storage_key" not in media


# ==========================================
# LOCATION MEDIA UPLOAD
# ==========================================

def test_location_media_upload(
    media_environment,
):

    response = upload_image(
        client=media_environment["client"],
        title="Cypress Banner",
        scope="location",
        location_id=media_environment[
            "location_id"
        ],
    )

    assert response.status_code == 201

    media = response.json()["media"]

    assert media["scope"] == "location"

    assert media["location_id"] == (
        media_environment["location_id"]
    )


# ==========================================
# INVALID LOCATION
# ==========================================

def test_nonexistent_location_rejected(
    media_environment,
):

    response = upload_image(
        client=media_environment["client"],
        scope="location",
        location_id=999999,
    )

    assert response.status_code == 422


def test_missing_location_rejected(
    media_environment,
):

    response = upload_image(
        client=media_environment["client"],
        scope="location",
    )

    assert response.status_code == 422


# ==========================================
# MEDIA SEARCH AND PAGINATION
# ==========================================

def test_media_search(
    media_environment,
):

    client = media_environment["client"]

    assert upload_image(
        client,
        title="Homepage Banner",
    ).status_code == 201

    assert upload_image(
        client,
        title="Membership Banner",
    ).status_code == 201

    response = client.get(
        MEDIA_URL,
        params={
            "search": "Membership",
            "page": 1,
            "page_size": 10,
        },
    )

    assert response.status_code == 200

    result = response.json()

    assert result["total"] == 1

    assert result["items"][0]["title"] == (
        "Membership Banner"
    )


# ==========================================
# MEDIA METADATA UPDATE
# ==========================================

def test_media_metadata_update(
    media_environment,
):

    client = media_environment["client"]

    uploaded = upload_image(client)

    assert uploaded.status_code == 201

    media_id = uploaded.json()["media"]["id"]

    response = client.patch(
        f"{MEDIA_URL}/{media_id}",
        headers=TRUSTED_HEADERS,
        json={
            "title": "Updated Banner",
            "alt_text": "Homepage banner image",
        },
    )

    assert response.status_code == 200

    assert response.json()["media"]["title"] == (
        "Updated Banner"
    )


# ==========================================
# MEDIA PREVIEW
# ==========================================

def test_media_preview(
    media_environment,
):

    client = media_environment["client"]

    uploaded = upload_image(client)

    assert uploaded.status_code == 201

    media_id = uploaded.json()["media"]["id"]

    response = client.get(
        f"{MEDIA_URL}/{media_id}/preview"
    )

    assert response.status_code == 200

    assert response.headers[
        "content-type"
    ].startswith("image/png")

    assert response.headers[
        "cache-control"
    ] == "private, no-store"

    assert len(response.content) > 0


# ==========================================
# NONEXISTENT MEDIA
# ==========================================

def test_media_not_found(
    media_environment,
):

    response = media_environment[
        "client"
    ].get(
        f"{MEDIA_URL}/999999"
    )

    assert response.status_code == 404


# ==========================================
# PREVENT SCOPE MODIFICATION
# ==========================================

def test_media_scope_update_rejected(
    media_environment,
):

    client = media_environment["client"]

    uploaded = upload_image(client)

    assert uploaded.status_code == 201

    media_id = uploaded.json()["media"]["id"]

    response = client.patch(
        f"{MEDIA_URL}/{media_id}",
        headers=TRUSTED_HEADERS,
        json={
            "scope": "location",
        },
    )

    assert response.status_code == 422


# ==========================================
# INVALID FILE UPLOAD
# ==========================================

def test_invalid_file_upload(
    media_environment,
):

    client = media_environment["client"]

    response = client.post(
        f"{MEDIA_URL}/upload",
        headers=TRUSTED_HEADERS,
        data={
            "title": "Invalid File",
        },
        files={
            "file": (
                "fake.png",
                b"Not an image",
                "image/png",
            ),
        },
    )

    assert response.status_code == 422
