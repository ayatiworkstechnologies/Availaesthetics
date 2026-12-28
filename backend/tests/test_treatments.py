import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.api.treatments import admin_router, public_router
from app.core.auth import get_current_admin
from app.database import Base, get_db
from app.models.media_asset import MediaAsset
from app.models.treatment_category import TreatmentCategory
from app.schemas.media import MediaUpdateRequest
from app.services.media_service import MediaConflictError, update_media_metadata
from app.services.media_usage_service import find_media_usage, is_media_published
from tests.blog_test_utils import seed_core

ADMIN = "/admin/treatments"
PUBLIC = "/public/treatments"
ORIGIN = {"Origin": "http://localhost:3000"}


@pytest.fixture
def api(monkeypatch):
    monkeypatch.setenv("ADMIN_ALLOWED_ORIGINS", ORIGIN["Origin"])
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    app = FastAPI()
    app.include_router(admin_router)
    app.include_router(public_router)

    def session():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = session
    with Session(engine, expire_on_commit=False) as db, TestClient(app) as client:
        admin, location_admin, *_ = seed_core(db)
        root = TreatmentCategory(name="Main", name_key="main", slug="main", created_by=admin.id, updated_by=admin.id)
        db.add(root)
        db.flush()
        child = TreatmentCategory(name="Child", name_key="child", slug="child", parent_id=root.id,
                                  parent_key=root.id, created_by=admin.id, updated_by=admin.id)
        media = MediaAsset(title="Test image", original_filename="test.png", storage_key="sample.png",
                           mime_type="image/png", file_size=1, width=1, height=1, uploaded_by=admin.id)
        db.add_all([child, media])
        db.commit()
        yield app, client, db, admin, location_admin, root, child, media
    engine.dispose()


def content(child_id, **changes):
    return {
        "name": "Sample", "slug": "sample", "subcategory_id": child_id, "short_description": "Test summary",
        "sections": {
            "hero": {"heading": "Saved while disabled"},
            "final_cta": {"enabled": True, "heading": "Learn more", "description": "Find out more.",
                          "button_label": "Contact", "button_destination": "/contact"},
        },
        **changes,
    }


def test_permissions_and_validation(api):
    app, client, _, admin, location_admin, root, child, _ = api
    assert client.get(ADMIN).status_code == 401
    app.dependency_overrides[get_current_admin] = lambda: location_admin
    assert client.post(ADMIN, headers=ORIGIN, json={"content": content(child.id)}).status_code == 403
    app.dependency_overrides[get_current_admin] = lambda: admin
    assert client.post(ADMIN, json={"content": content(child.id)}).status_code == 403
    assert client.post(ADMIN, headers=ORIGIN, json={"content": content(root.id)}).status_code == 422
    assert client.post(ADMIN, headers=ORIGIN, json={"content": content(child.id, seo={"social_image_id": 999})}).status_code == 422
    for destination in ("javascript:alert(1)", "//other.example", "/%2fother.example", "/%5cother.example"):
        unsafe = content(child.id)
        unsafe["sections"]["final_cta"]["button_destination"] = destination
        assert client.post(ADMIN, headers=ORIGIN, json={"content": unsafe}).status_code == 422
    assert client.post(ADMIN, headers=ORIGIN, json={"content": content(child.id)}).status_code == 201
    assert client.post(ADMIN, headers=ORIGIN, json={"content": content(child.id)}).status_code == 409


def test_publication_isolation_filters_and_lifecycle(api):
    app, client, db, admin, _, root, child, media = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    initial = content(child.id, seo={"social_image_id": media.id})
    created = client.post(ADMIN, headers=ORIGIN, json={"content": initial}).json()
    url = f"{ADMIN}/{created['id']}"
    assert client.get(f"{PUBLIC}/sample").status_code == 404
    assert {usage.reference_type for usage in find_media_usage(db, media.id)} == {"draft"}
    assert not is_media_published(db, media.id)
    assert client.get(ADMIN, params={"search": "AMP", "main_id": root.id, "subcategory_id": child.id,
                                    "status": "draft", "page_size": 1}).json()["total"] == 1
    assert client.get(ADMIN, params={"page": 2, "page_size": 1}).json()["items"] == []
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 200
    public = client.get(f"{PUBLIC}/sample").json()
    assert public["section_order"] == ["final_cta"]
    assert "hero" not in public["sections"]
    assert is_media_published(db, media.id)
    assert client.get(PUBLIC).json()["total"] == 1

    assert client.put(f"{url}/draft", headers=ORIGIN, json={"expected_version": 1, "content": initial}).status_code == 409
    initial["name"] = "Edited draft"
    initial["sections"]["hero"]["enabled"] = True
    updated = client.put(f"{url}/draft", headers=ORIGIN, json={"expected_version": 2, "content": initial})
    assert updated.status_code == 200
    assert client.get(f"{url}/preview").json()["content"]["sections"]["hero"]["heading"] == "Saved while disabled"
    assert client.get(f"{PUBLIC}/sample").json()["name"] == "Sample"
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 3}).status_code == 422
    root.is_active = False
    db.commit()
    assert client.get(f"{PUBLIC}/sample").status_code == 404
    assert not is_media_published(db, media.id)
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 3}).status_code == 422
    root.is_active = True
    db.commit()

    for action, version, status in [("unpublish", 3, "unpublished"), ("archive", 4, "archived"), ("restore", 5, "unpublished")]:
        result = client.post(f"{url}/{action}", headers=ORIGIN, json={"expected_version": version})
        assert result.json()["status"] == status
        assert client.get(f"{PUBLIC}/sample").status_code == 404
    assert find_media_usage(db, media.id)
    assert not is_media_published(db, media.id)
    with pytest.raises(MediaConflictError, match="treatments.master"):
        update_media_metadata(db, media.id, MediaUpdateRequest(status="archived"))


def test_category_public_route_reads_only_the_current_publication(api):
    app, client, db, admin, _, root, child, media = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    draft = content(child.id, seo={"meta_title": "Published SEO", "canonical_url": "/main/child/sample", "social_image_id": media.id})
    created = client.post(ADMIN, headers=ORIGIN, json={"content": draft})
    assert created.status_code == 201
    url = f"{ADMIN}/{created.json()['id']}"
    public = f"{PUBLIC}/main/child/sample"
    navigation = f"{PUBLIC}/catalogue/navigation"
    assert client.get(navigation).json() == []
    assert client.get(public).status_code == 404
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 200
    response = client.get(public)
    assert response.status_code == 200
    assert list(response.json()["sections"]) == ["final_cta"]
    assert response.json()["seo"]["canonical_url"] == "/main/child/sample"
    assert response.json()["seo"]["social_image_id"] == media.id
    assert client.get(navigation).json() == [{
        "id": root.id, "slug": "main", "label": "Main", "subcategories": [{
            "slug": "child", "label": "Child", "treatments": [{"label": "Sample", "href": "/main/child/sample"}],
        }],
    }]
    assert "draft_content" not in response.json()
    assert client.get(f"{PUBLIC}/other/child/sample").status_code == 404
    assert client.get(f"{PUBLIC}/main/other/sample").status_code == 404

    draft["seo"]["meta_title"] = "Updated SEO"
    draft["name"] = "Updated treatment"
    assert client.put(url, headers=ORIGIN, json={"expected_version": 2, "content": draft}).status_code == 200
    assert client.get(public).json()["seo"]["meta_title"] == "Published SEO"
    assert client.get(navigation).json()[0]["subcategories"][0]["treatments"][0]["label"] == "Sample"
    assert client.get(f"{url}/preview").json()["content"]["seo"]["meta_title"] == "Updated SEO"
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 3}).status_code == 200
    assert client.get(public).json()["seo"]["meta_title"] == "Updated SEO"
    assert client.get(navigation).json()[0]["subcategories"][0]["treatments"][0]["label"] == "Updated treatment"

    root.is_active = False
    db.commit()
    assert client.get(public).status_code == 404
    assert client.get(navigation).json() == []
    root.is_active = True
    db.commit()
    for action, version, status in [("unpublish", 4, 404), ("publish", 5, 200), ("archive", 6, 404)]:
        assert client.post(f"{url}/{action}", headers=ORIGIN, json={"expected_version": version}).status_code == 200
        assert client.get(public).status_code == status
        assert bool(client.get(navigation).json()) == (status == 200)


def test_catalogue_navigation_uses_published_display_order(api):
    app, client, _, admin, _, _, child, _ = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    navigation = f"{PUBLIC}/catalogue/navigation"
    for slug, order, active in (("first-created", 30, True), ("second-created", 10, True), ("inactive", 0, False)):
        created = client.post(ADMIN, headers=ORIGIN, json={
            "content": content(child.id, name=slug, slug=slug, display_order=order, is_active=active),
        })
        assert created.status_code == 201
        url = f"{ADMIN}/{created.json()['id']}"
        assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 200
    items = client.get(navigation).json()[0]["subcategories"][0]["treatments"]
    assert [item["label"] for item in items] == ["second-created", "first-created"]


def test_save_and_publish_without_short_description(api):
    app, client, _, admin, _, _, child, _ = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    draft = content(child.id)
    del draft["short_description"]

    created = client.post(ADMIN, headers=ORIGIN, json={"content": draft})
    assert created.status_code == 201, created.text
    url = f"{ADMIN}/{created.json()['id']}"
    saved = client.put(url, headers=ORIGIN, json={"expected_version": 1, "content": draft})
    assert saved.status_code == 200, saved.text
    published = client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 2})
    assert published.status_code == 200, published.text
    assert client.get(f"{PUBLIC}/sample").json()["short_description"] == ""
    assert client.get(PUBLIC).json()["items"][0]["short_description"] == ""


def test_editorial_image_alt_is_optional_and_falls_back_to_media(api):
    app, client, db, admin, _, _, child, media = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    media.alt_text = "A treatment room with an examination chair"
    db.commit()
    rich = {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Test content"}]}]}
    overview = {"enabled": True, "heading": "Overview", "content": rich, "image_id": media.id}
    details = {**overview, "heading": "Details", "image_alt": "Custom description"}
    draft = content(child.id, sections={"overview": overview, "details": details})

    created = client.post(ADMIN, headers=ORIGIN, json={"content": draft})
    assert created.status_code == 201, created.text
    url = f"{ADMIN}/{created.json()['id']}"
    assert client.get(url).json()["draft_content"]["sections"]["overview"]["image_alt"] is None

    preview = client.get(f"{url}/preview").json()["content"]["sections"]
    assert preview["overview"]["image_alt"] == media.alt_text
    assert preview["details"]["image_alt"] == "Custom description"

    published = client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1})
    assert published.status_code == 200, published.text
    public = client.get(f"{PUBLIC}/sample").json()["sections"]
    assert public["overview"]["image_alt"] == media.alt_text
    assert public["details"]["image_alt"] == "Custom description"
    media.alt_text = None
    db.commit()
    assert client.get(f"{PUBLIC}/sample").json()["sections"]["overview"]["image_alt"] == ""


def test_empty_sections_and_inactive_snapshot(api):
    app, client, _, admin, _, _, child, _ = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    draft = content(child.id, sections={}, is_active=False)
    created = client.post(ADMIN, headers=ORIGIN, json={"content": draft}).json()
    url = f"{ADMIN}/{created['id']}"
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 422
    draft = content(child.id, is_active=False)
    assert client.put(url, headers=ORIGIN, json={"expected_version": 1, "content": draft}).status_code == 200
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 2}).status_code == 200
    assert client.get(f"{PUBLIC}/sample").status_code == 404
    assert client.get(PUBLIC).json()["total"] == 0


def test_admin_sorting_applies_before_pagination(api):
    app, client, _, admin, _, _, child, _ = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    for name, slug, order in [("Zulu", "zulu", 0), ("Alpha", "alpha", 10)]:
        draft = content(child.id, name=name, slug=slug, display_order=order)
        assert client.post(ADMIN, headers=ORIGIN, json={"content": draft}).status_code == 201
    for sort, first in [("name", "Alpha"), ("display_order", "Zulu")]:
        result = client.get(ADMIN, params={"sort": sort, "page_size": 1}).json()
        assert result["total"] == 2
        assert result["items"][0]["draft_content"]["name"] == first
    assert client.get(ADMIN, params={"sort": "unsupported"}).status_code == 422


def test_treatment_refinement_preserves_panels_steps_and_legacy_form_data(api):
    app, client, _, admin, _, _, child, media = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    rich = {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Test content"}]}]}
    panels = [{"title": f"Panel {index}", "expanded_heading": f"Heading {index}",
               "content": rich, "display_order": 4 - index, "show_cta": None, "cta_label": None, "cta_destination": None}
              for index in range(5)]
    steps = ["Legacy description", {"title": "Custom step", "description": "Step description", "display_order": 1}]
    draft = content(child.id, sections={
        "accordion": {"enabled": True, "background_image_id": media.id, "items": panels},
        "getting_started": {"enabled": True, "heading": "Getting started", "steps": steps, "form_heading": "Legacy form"},
    })
    response = client.post(ADMIN, headers=ORIGIN, json={"content": draft})
    assert response.status_code == 201, response.text
    url = f"{ADMIN}/{response.json()['id']}"
    preview = client.get(f"{url}/preview").json()["content"]["sections"]
    assert preview["accordion"]["items"] == panels
    assert preview["getting_started"]["steps"] == steps
    assert preview["getting_started"]["form_heading"] == "Legacy form"

    published = client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1})
    assert published.status_code == 422
    assert "exactly four" in published.json()["detail"]
    assert client.get(f"{url}/preview").json()["content"]["sections"]["accordion"]["items"] == panels
    chosen = panels[:4]
    chosen[0] = {**chosen[0], "show_cta": True, "cta_label": "Ask about this treatment", "cta_destination": "/contact"}
    draft["sections"]["accordion"]["items"] = chosen
    assert client.put(url, headers=ORIGIN, json={"expected_version": 1, "content": draft}).status_code == 200
    published = client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 2})
    assert published.status_code == 200, published.text
    sections = client.get(f"{PUBLIC}/sample").json()["sections"]
    assert sections["accordion"]["background_image_id"] == media.id
    assert [item["title"] for item in sections["accordion"]["items"]] == [f"Panel {index}" for index in range(3, -1, -1)]
    assert sections["accordion"]["items"][-1]["cta_label"] == "Ask about this treatment"
    assert sections["accordion"]["items"][-1]["cta_destination"] == "/contact"
    assert sections["getting_started"]["steps"][0]["description"] == "Legacy description"
    assert sections["getting_started"]["steps"][1]["title"] == "Custom step"

    draft["sections"]["accordion"]["enabled"] = False
    updated = client.put(url, headers=ORIGIN, json={"expected_version": 3, "content": draft})
    assert updated.status_code == 200, updated.text
    assert updated.json()["draft_content"]["sections"]["accordion"]["items"] == chosen
    assert "accordion" in client.get(f"{PUBLIC}/sample").json()["sections"]
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 4}).status_code == 200
    assert "accordion" not in client.get(f"{PUBLIC}/sample").json()["sections"]


def test_optional_cta_requires_label_and_link_only_when_shown(api):
    app, client, _, admin, _, _, child, _ = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    draft = content(child.id, sections={"final_cta": {
        "enabled": True, "heading": "Learn more", "description": "Find out more.", "show_cta": True,
    }})
    response = client.post(ADMIN, headers=ORIGIN, json={"content": draft})
    assert response.status_code == 201, response.text
    url = f"{ADMIN}/{response.json()['id']}"
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 422
    draft["sections"]["final_cta"]["button_label"] = "Ask a question"
    assert client.put(url, headers=ORIGIN, json={"expected_version": 1, "content": draft}).status_code == 200
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 2}).status_code == 422
    draft["sections"]["final_cta"]["button_destination"] = "https://example.com/contact"
    assert client.put(url, headers=ORIGIN, json={"expected_version": 2, "content": draft}).status_code == 200
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 3}).status_code == 200
    published = client.get(f"{PUBLIC}/sample").json()["sections"]["final_cta"]
    assert published["button_label"] == "Ask a question"
    assert published["button_destination"] == "https://example.com/contact"
    draft["sections"]["final_cta"]["show_cta"] = False
    assert client.put(url, headers=ORIGIN, json={"expected_version": 4, "content": draft}).status_code == 200
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 5}).status_code == 200
    assert client.get(f"{PUBLIC}/sample").json()["sections"]["final_cta"]["button_label"] == "Ask a question"
    assert client.get(f"{url}/preview").json()["content"]["sections"]["final_cta"]["button_destination"] == "https://example.com/contact"


def test_each_cta_retains_an_independent_navigation_link(api):
    app, client, _, admin, _, _, child, media = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    rich = {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Test content"}]}]}
    editorial = {"enabled": True, "heading": "Information", "content": rich, "image_id": media.id}
    sections = {
        "hero": {"enabled": True, "heading": "Hero", "description": "Introduction", "desktop_image_id": media.id,
                 "mobile_image_id": media.id, "cta_label": "Hero", "cta_destination": "/hero"},
        "overview": {**editorial, "cta_label": "Overview", "cta_destination": "/overview"},
        "details": {**editorial, "cta_label": "Details", "cta_destination": "https://example.com/details"},
        "accordion": {"enabled": True, "background_image_id": media.id, "items": [
            {"title": f"Panel {i}", "content": rich, "display_order": i,
             "cta_label": f"Panel {i}", "cta_destination": f"/panel-{i}"} for i in range(4)
        ]},
        "final_cta": {"enabled": True, "heading": "Final", "description": "Contact us.",
                      "button_label": "Final", "button_destination": "/final"},
    }
    response = client.post(ADMIN, headers=ORIGIN, json={"content": content(child.id, sections=sections)})
    assert response.status_code == 201, response.text
    url = f"{ADMIN}/{response.json()['id']}"
    public = f"{PUBLIC}/main/child/sample"
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 200
    for saved in (client.get(f"{url}/preview").json()["content"]["sections"], client.get(public).json()["sections"]):
        for key in ("hero", "overview", "details"):
            assert saved[key]["cta_destination"] == sections[key]["cta_destination"]
        assert saved["final_cta"]["button_destination"] == "/final"
        assert [panel["cta_destination"] for panel in saved["accordion"]["items"]] == [f"/panel-{i}" for i in range(4)]

    sections["hero"]["cta_destination"] = "/updated/info?source=treatment#overview"
    updated = client.put(url, headers=ORIGIN, json={"expected_version": 2, "content": content(child.id, sections=sections)})
    assert updated.status_code == 200, updated.text
    assert client.get(public).json()["sections"]["hero"]["cta_destination"] == "/hero"
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 3}).status_code == 200
    assert client.get(public).json()["sections"]["hero"]["cta_destination"] == sections["hero"]["cta_destination"]
    sections["accordion"]["items"][0]["cta_destination"] = "//unsafe.example"
    assert client.put(url, headers=ORIGIN,
                      json={"expected_version": 4, "content": content(child.id, sections=sections)}).status_code == 422
