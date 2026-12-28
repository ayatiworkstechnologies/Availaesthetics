from copy import deepcopy
from pathlib import Path
from runpy import run_path

from app.api.website_chrome import admin_router, public_router
from app.core.auth import get_current_admin
from app.models.website_chrome import WebsiteChrome
from app.services.media_usage_service import is_media_published
from tests.test_treatments import ORIGIN, api  # noqa: F401

ADMIN = "/admin/website-chrome"
PUBLIC = "/public/website-chrome"


def test_website_chrome_workflow(api):
    app, client, db, admin, location_admin, root, _, media = api
    app.include_router(admin_router)
    app.include_router(public_router)
    migration = Path(__file__).parents[1] / "migrations/versions/b53e194c2d07_add_website_chrome.py"
    defaults = run_path(str(migration))["DEFAULTS"]
    for section, content in defaults.items():
        db.add(WebsiteChrome(section=section, draft_content=content, published_content=content, version=1, published_version=1))
    db.commit()

    app.dependency_overrides[get_current_admin] = lambda: location_admin
    assert client.get(f"{ADMIN}/header").status_code == 403
    assert client.put(f"{ADMIN}/footer/draft", headers=ORIGIN, json={"expected_version": 1, "content": defaults["footer"]}).status_code == 403
    assert client.post(f"{ADMIN}/social/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 403
    assert client.get(PUBLIC).json() == defaults

    app.dependency_overrides[get_current_admin] = lambda: admin
    header = deepcopy(defaults["header"])
    header["logo"] = f"/api/media/{media.id}"
    header["cta_href"] = "/about-us"
    header["navigation"][0].update(label="Treatments", order=4, visible=False)
    header["navigation"].append({"id": "custom-link", "label": "Our Blog", "href": "/blog", "order": 0})
    header["navigation"].append({"id": "new-category", "label": "New Category", "category_id": root.id, "order": 8})
    header.update(email="frontdesk@example.com", email_visible=True, phone="+1 (555) 555-0100", phone_visible=True)
    footer = deepcopy(defaults["footer"])
    footer["logo"] = header["logo"]
    footer["columns"][0]["label"] = "Clinics"
    footer["logo_href"] = "/about-us"
    footer["columns"][-1] = {"id": "custom", "label": "Resources", "order": 3, "links": [header["navigation"][-2]]}
    social = {"links": [
        {"platform": "facebook", "href": "https://example.com/clinic", "visible": True},
        {"platform": "instagram", "href": None, "visible": False},
        {"platform": "youtube", "href": "https://example.com/videos", "order": 2},
        {"platform": "linkedin", "href": "https://example.com/team", "order": 3},
    ]}
    assert client.put(f"{ADMIN}/header/draft", json={"expected_version": 1, "content": header}).status_code == 403

    for section, content in (("header", header), ("footer", footer), ("social", social)):
        url = f"{ADMIN}/{section}"
        saved = client.put(f"{url}/draft", headers=ORIGIN, json={"expected_version": 1, "content": content})
        assert saved.status_code == 200, saved.text
        snapshot = client.get(url).json()
        assert snapshot["saved_at"] and snapshot["version"] == 2
        assert client.get(PUBLIC).json()[section] == defaults[section]
        assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 409
        if section == "header":
            assert not is_media_published(db, media.id)
        published = client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 2})
        assert published.status_code == 200 and published.json()["published_at"]
        assert client.get(PUBLIC).json()[section] == snapshot["draft_content"]
    assert is_media_published(db, media.id)
    over_limit = deepcopy(footer)
    over_limit["columns"][0]["visible"] = False
    over_limit["columns"].append({"id": "excess", "label": "Excess", "order": 4, "links": []})
    invalid = client.put(f"{ADMIN}/footer/draft", headers=ORIGIN, json={"expected_version": 3, "content": over_limit})
    assert invalid.status_code == 422, invalid.text
    assert len(client.get(PUBLIC).json()["footer"]["columns"]) == 4
    assert client.get(PUBLIC).json()["footer"]["logo_href"] == "/about-us"

    invalid_headers = [
        {**header, "logo_href": "javascript:alert(1)"},
        {**header, "logo_href": "//example.com/"},
        {**header, "cta_href": "javascript:alert(1)"},
        {**header, "navigation": [*header["navigation"], {"id": "duplicate-category", "label": "Duplicate", "category_id": root.id, "order": 9}]},
        {**header, "logo": f"/api/media/{media.id + 1}"},
        {**header, "email": "fake-address"},
        {**header, "phone": "INVALID"},
    ]
    for invalid in invalid_headers:
        response = client.put(f"{ADMIN}/header/draft", headers=ORIGIN, json={"expected_version": 3, "content": invalid})
        assert response.status_code == 422, response.text
    url = f"{ADMIN}/header/draft"
    removed = {**header, "navigation": header["navigation"][:-1]}
    assert client.put(url, headers=ORIGIN, json={"expected_version": 3, "content": removed}).status_code == 200
    assert client.get(PUBLIC).json()["header"]["navigation"][-1]["category_id"] == root.id
    assert client.put(url, headers=ORIGIN, json={"expected_version": 4, "content": header}).status_code == 200
    social_url = f"{ADMIN}/social/draft"
    for invalid in (
        [*social["links"], {"platform": "x", "href": "https://example.com/x"}],
        [social["links"][0], social["links"][0]],
        [{"platform": "x", "href": "http://example.com/x"}],
    ):
        assert client.put(social_url, headers=ORIGIN, json={"expected_version": 3, "content": {"links": invalid}}).status_code == 422
