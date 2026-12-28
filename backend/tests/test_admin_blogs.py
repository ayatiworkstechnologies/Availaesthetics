import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.admin_blogs import router
from app.core.auth import get_current_admin
from app.database import get_db
from app.models.admin_user import AdminUser
from app.models.blog_comment import BlogComment
from app.models.blog_post import BlogPost
from tests.blog_test_utils import make_engine, seed_core, valid_content


@pytest.fixture
def admin_api(monkeypatch):
    monkeypatch.setenv("ADMIN_ALLOWED_ORIGINS", "http://localhost:3000")
    engine = make_engine()
    with Session(engine, expire_on_commit=False) as db:
        super_admin, location_admin, category, author = seed_core(db)
        super_id, location_id = super_admin.id, location_admin.id
        category_id, author_id = category.id, author.id

    def override_db():
        with Session(engine, expire_on_commit=False) as db:
            yield db

    def current_super():
        with Session(engine) as db:
            return db.get(AdminUser, super_id)

    app = FastAPI()
    app.include_router(router, prefix="/api/v1")
    app.dependency_overrides[get_db] = override_db
    app.dependency_overrides[get_current_admin] = current_super
    with TestClient(app) as client:
        yield app, client, engine, location_id, category_id, author_id
    app.dependency_overrides.clear()
    engine.dispose()


def test_admin_auth_role_csrf_and_article_flow(admin_api):
    app, client, engine, location_id, category_id, author_id = admin_api
    url = "/api/v1/admin/blogs"
    payload = {"content": valid_content(category_id, author_id)}

    assert client.post(url, json=payload).status_code == 403
    created = client.post(url, headers={"Origin": "http://localhost:3000"}, json=payload)
    assert created.status_code == 201
    post_id = created.json()["id"]
    assert client.get(f"{url}/{post_id}/preview").status_code == 200

    def current_location():
        with Session(engine) as db:
            return db.get(AdminUser, location_id)

    app.dependency_overrides[get_current_admin] = current_location
    assert client.get(url).status_code == 403
    app.dependency_overrides.pop(get_current_admin)
    assert client.get(url).status_code == 401


def _create_article(client, category_id, author_id, slug="delete-me"):
    return client.post(
        "/api/v1/admin/blogs",
        headers={"Origin": "http://localhost:3000"},
        json={"content": valid_content(category_id, author_id, slug=slug)},
    )


def _delete_article(client, post_id, version=1, *, origin="http://localhost:3000"):
    return client.request(
        "DELETE",
        f"/api/v1/admin/blogs/{post_id}",
        headers={"Origin": origin},
        json={"expected_draft_version": version},
    )


def test_delete_never_published_draft_and_refresh_counts(admin_api):
    _app, client, engine, _location_id, category_id, author_id = admin_api
    created = _create_article(client, category_id, author_id)
    assert created.status_code == 201
    post_id = created.json()["id"]
    assert created.json()["can_delete"] is True

    deleted = _delete_article(client, post_id)
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/admin/blogs/{post_id}").status_code == 404
    listing = client.get("/api/v1/admin/blogs").json()
    assert listing["total"] == 0
    assert listing["counts"]["total"] == 0
    with Session(engine) as db:
        assert db.get(BlogPost, post_id) is None


def test_delete_never_published_archived_draft(admin_api):
    _app, client, _engine, _location_id, category_id, author_id = admin_api
    created = _create_article(client, category_id, author_id, slug="archived-delete")
    post_id = created.json()["id"]
    assert client.post(
        f"/api/v1/admin/blogs/{post_id}/archive",
        headers={"Origin": "http://localhost:3000"},
    ).status_code == 200
    detail = client.get(f"/api/v1/admin/blogs/{post_id}").json()
    assert detail["status"] == "archived"
    assert detail["can_delete"] is True
    assert _delete_article(client, post_id).status_code == 204


def test_delete_requires_unpublishing_and_retains_publication_history(admin_api):
    _app, client, _engine, _location_id, category_id, author_id = admin_api
    created = _create_article(client, category_id, author_id, slug="publication-history")
    post_id = created.json()["id"]
    published = client.post(
        f"/api/v1/admin/blogs/{post_id}/publish",
        headers={"Origin": "http://localhost:3000"},
        json={"expected_draft_version": 1},
    )
    assert published.status_code == 200
    assert published.json()["can_delete"] is False
    assert _delete_article(client, post_id).status_code == 409

    assert client.post(
        f"/api/v1/admin/blogs/{post_id}/unpublish",
        headers={"Origin": "http://localhost:3000"},
    ).status_code == 200
    assert _delete_article(client, post_id).status_code == 204
    assert _delete_article(client, post_id).status_code == 404
    assert client.get(f"/api/v1/admin/blogs/{post_id}").status_code == 404
    with Session(_engine) as db:
        assert db.get(BlogPost, post_id).published_content is not None


def test_delete_rejects_dependencies_version_conflicts_and_invalid_id(admin_api):
    _app, client, engine, _location_id, category_id, author_id = admin_api
    created = _create_article(client, category_id, author_id, slug="dependent-comment")
    post_id = created.json()["id"]
    with Session(engine) as db:
        db.add(
            BlogComment(
                blog_post_id=post_id,
                visitor_name="Visitor",
                visitor_email="visitor@example.invalid",
                comment="A pending comment.",
            )
        )
        db.commit()

    assert _delete_article(client, post_id, version=2).status_code == 409
    assert _delete_article(client, post_id).status_code == 204
    with Session(engine) as db:
        assert db.get(BlogPost, post_id).deleted_at is not None
        assert db.query(BlogComment).filter_by(blog_post_id=post_id).count() == 1
    assert _delete_article(client, 999999).status_code == 404


def test_delete_requires_super_admin_and_trusted_origin(admin_api):
    app, client, engine, location_id, category_id, author_id = admin_api
    created = _create_article(client, category_id, author_id, slug="protected-delete")
    post_id = created.json()["id"]
    assert _delete_article(client, post_id, origin="https://evil.example").status_code == 403

    def current_location():
        with Session(engine) as db:
            return db.get(AdminUser, location_id)

    app.dependency_overrides[get_current_admin] = current_location
    assert _delete_article(client, post_id).status_code == 403
    app.dependency_overrides.pop(get_current_admin)
    assert _delete_article(client, post_id).status_code == 401


def test_blog_draft_can_omit_optional_copy_and_publish_without_seo_or_alt(admin_api):
    _, client, _, _, category_id, author_id = admin_api
    headers = {"Origin": "http://localhost:3000"}
    value = valid_content(category_id, author_id, slug="optional-copy")
    cover = value.pop("cover_image")
    for field in ("short_description", "cover_image_alt", "seo_title", "meta_description", "social_image"):
        value.pop(field, None)
    value["canonical_url"] = ""
    response = client.post("/api/v1/admin/blogs", headers=headers, json={"content": value})
    assert response.status_code == 201, response.text
    url = f"/api/v1/admin/blogs/{response.json()['id']}"
    assert client.post(f"{url}/publish", headers=headers, json={"expected_draft_version": 1}).status_code == 422
    value["cover_image"] = cover
    assert client.put(f"{url}/draft", headers=headers, json={"expected_draft_version": 1, "content": value}).status_code == 200
    assert client.post(f"{url}/publish", headers=headers, json={"expected_draft_version": 2}).status_code == 200
