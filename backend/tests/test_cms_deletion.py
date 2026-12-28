from app.api.admin_blog_authors import router as authors
from app.api.admin_blog_categories import router as blog_categories
from app.api.admin_media import router as media_router
from app.api.admin_treatment_categories import router as treatment_categories
from app.core.auth import get_current_admin
from app.models.treatment import Treatment
from app.models.treatment_category import TreatmentCategory
from tests.test_admin_blogs import admin_api, _create_article, _delete_article  # noqa: F401
from tests.test_treatments import api, content, ORIGIN  # noqa: F401


def test_blog_dependency_counts_and_delete_unused_records(admin_api):
    app, client, _, _, category_id, author_id = admin_api
    app.include_router(authors)
    app.include_router(blog_categories)
    post = _create_article(client, category_id, author_id).json()
    urls = [f"/admin/blog-authors/{author_id}", f"/admin/blog-categories/{category_id}"]
    for url in urls:
        blocked = client.delete(url, headers=ORIGIN)
        assert blocked.status_code == 409
        assert "1 blog article" in blocked.json()["detail"]
    assert _delete_article(client, post["id"]).status_code == 204
    for url in urls:
        assert client.delete(url, headers=ORIGIN).status_code == 204
        assert client.delete(url, headers=ORIGIN).status_code == 404


def test_media_and_treatment_deletion(api, tmp_path, monkeypatch):
    app, client, db, admin, location_admin, root, child, media = api
    app.include_router(media_router)
    app.include_router(treatment_categories)
    monkeypatch.setenv("MEDIA_STORAGE_DIR", str(tmp_path))
    media.storage_key = "a" * 32 + ".png"
    file = tmp_path / media.storage_key
    file.write_bytes(b"test image")
    db.commit()
    app.dependency_overrides[get_current_admin] = lambda: admin
    category_url = f"/admin/treatment-categories/{child.id}"
    media_url = f"/admin/media/{media.id}"

    assert client.delete(f"/admin/treatment-categories/{root.id}", headers=ORIGIN).status_code == 409
    created = client.post("/admin/treatments", headers=ORIGIN, json={"content": content(child.id, seo={"social_image_id": media.id})})
    assert created.status_code == 201
    url = f"/admin/treatments/{created.json()['id']}"
    assert client.delete(category_url, headers=ORIGIN).status_code == 409
    blocked = client.delete(media_url, headers=ORIGIN)
    assert blocked.status_code == 409
    assert "treatments.master" in blocked.json()["detail"] and file.exists()

    app.dependency_overrides[get_current_admin] = lambda: location_admin
    assert client.delete(media_url, headers=ORIGIN).status_code == 403
    app.dependency_overrides[get_current_admin] = lambda: admin
    assert client.delete(media_url).status_code == 403
    assert client.request("DELETE", url, headers=ORIGIN, json={"expected_version": 2}).status_code == 409
    assert client.request("DELETE", url, headers=ORIGIN, json={"expected_version": 1}).status_code == 204
    assert client.request("DELETE", url, headers=ORIGIN, json={"expected_version": 1}).status_code == 404
    assert client.delete(media_url, headers=ORIGIN).status_code == 204
    assert not file.exists()
    assert client.delete(category_url, headers=ORIGIN).status_code == 204
    assert db.get(TreatmentCategory, root.id) is not None


def test_retired_published_treatment_keeps_snapshot_and_stays_out_of_navigation(api):
    app, client, db, admin, _, _, child, _ = api
    app.dependency_overrides[get_current_admin] = lambda: admin
    post = client.post("/admin/treatments", headers=ORIGIN, json={"content": content(child.id)}).json()
    url = f"/admin/treatments/{post['id']}"
    assert client.post(f"{url}/publish", headers=ORIGIN, json={"expected_version": 1}).status_code == 200
    navigation = "/public/treatments/catalogue/navigation"
    assert client.get(navigation).json()
    assert client.request("DELETE", url, headers=ORIGIN, json={"expected_version": 2}).status_code == 409
    assert client.post(f"{url}/unpublish", headers=ORIGIN, json={"expected_version": 2}).status_code == 200
    assert client.request("DELETE", url, headers=ORIGIN, json={"expected_version": 3}).status_code == 204
    assert client.get(navigation).json() == []
    assert client.get("/public/treatments/main/child/sample").status_code == 404
    assert client.get("/admin/treatments").json()["total"] == 0
    assert db.get(Treatment, post["id"]).published_content is not None
