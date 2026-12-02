import pytest
from pydantic import ValidationError
from types import SimpleNamespace

from app.api.admin_about_page import build_admin_response
from app.api.public_about_page import get_public_about_page
from app.schemas.about_page import AboutLocationContent
from app.services.about_page_service import (
    DEFAULT_LOCATION_ADDRESS,
    DEFAULT_LOCATION_MAP_EMBED_URL,
    DEFAULT_LOCATION_NAME,
    normalize_about_page_content,
)


def test_about_location_accepts_google_maps_embed_url():
    location = AboutLocationContent(
        name=DEFAULT_LOCATION_NAME,
        address=DEFAULT_LOCATION_ADDRESS,
        mapEmbedUrl=DEFAULT_LOCATION_MAP_EMBED_URL,
        description="Approved location description.",
    )

    assert location.mapEmbedUrl == DEFAULT_LOCATION_MAP_EMBED_URL


@pytest.mark.parametrize(
    "url",
    [
        "http://www.google.com/maps/embed?pb=test",
        "https://evil.example/maps/embed?pb=test",
        "https://www.google.com/maps/search?pb=test",
        "https://www.google.com/maps/embed",
        "https://www.google.com/maps/embed?pb=test#fragment",
        "javascript:alert(1)",
    ],
)
def test_about_location_rejects_unapproved_map_urls(url: str):
    with pytest.raises(ValidationError):
        AboutLocationContent(
            name=DEFAULT_LOCATION_NAME,
            address=DEFAULT_LOCATION_ADDRESS,
            mapEmbedUrl=url,
            description="Approved location description.",
        )


def test_legacy_location_snapshot_is_normalized_without_mutation():
    legacy = {
        "hero": {"heading": "About Us"},
        "location": {
            "featuredLocationId": 7,
            "description": "Keep this legacy description.",
        },
    }

    normalized = normalize_about_page_content(legacy)

    assert legacy["location"]["featuredLocationId"] == 7
    assert normalized is not None
    assert normalized["location"] == {
        "name": DEFAULT_LOCATION_NAME,
        "address": DEFAULT_LOCATION_ADDRESS,
        "mapEmbedUrl": DEFAULT_LOCATION_MAP_EMBED_URL,
        "description": "Keep this legacy description.",
    }
    assert normalize_about_page_content(normalized) == normalized


def complete_legacy_content() -> dict:
    return {
        "hero": {
            "heading": "About Us",
            "imageSrc": "/avail/about/about-hero.jpg",
            "imageAlt": "Clinic reception",
        },
        "story": {
            "heading": "Our Story",
            "subtitle": "Our approved story",
            "paragraphs": ["One", "Two", "Three"],
            "imageSrc": "/avail/about/our-story.jpg",
            "imageAlt": "Consultation",
        },
        "mission": {
            "heading": "Our Mission",
            "paragraphs": ["One", "Two"],
            "imageSrc": "/avail/about/our-mission.png",
            "imageAlt": "Physician",
        },
        "location": {
            "featuredLocationId": 7,
            "description": "Keep the published description.",
        },
        "seo": {
            "title": "About Us",
            "description": "About Avail Aesthetics MD.",
            "socialImageSrc": "/avail/about/about-hero.jpg",
        },
    }


def test_admin_response_normalizes_legacy_snapshots_without_versions_changing():
    legacy = complete_legacy_content()
    record = SimpleNamespace(
        draft_content=legacy,
        published_content=legacy,
        draft_version=4,
        published_version=3,
        updated_at=None,
        published_at=None,
    )

    response = build_admin_response(record)

    assert response.draft_version == 4
    assert response.published_version == 3
    assert response.draft_content is not None
    assert response.draft_content.location.name == DEFAULT_LOCATION_NAME
    assert legacy["location"]["featuredLocationId"] == 7


def test_public_endpoint_returns_normalized_published_snapshot(monkeypatch):
    record = SimpleNamespace(
        published_content=complete_legacy_content(),
    )
    monkeypatch.setattr(
        "app.api.public_about_page.get_about_page",
        lambda db: record,
    )

    response = get_public_about_page(db=SimpleNamespace())

    assert response.location.address == DEFAULT_LOCATION_ADDRESS
    assert response.location.description == "Keep the published description."
