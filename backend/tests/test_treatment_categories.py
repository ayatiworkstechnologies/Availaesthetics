from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.admin_treatment_categories import router
from app.core.auth import get_current_admin
from app.database import get_db
from app.models.treatment_category import TreatmentCategory
from tests.blog_test_utils import make_engine, seed_core


def test_category_permissions_and_lifecycle(monkeypatch):
    origin = {"Origin": "http://localhost:3000"}
    monkeypatch.setenv("ADMIN_ALLOWED_ORIGINS", origin["Origin"])
    engine = make_engine()
    TreatmentCategory.__table__.create(engine)
    app = FastAPI()
    app.include_router(router)

    def session():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = session
    url = "/admin/treatment-categories"
    root = {"name": "Aesthetics", "slug": "aesthetics", "display_order": 10}
    with Session(engine, expire_on_commit=False) as db, TestClient(app) as client:
        super_admin, location_admin, *_ = seed_core(db)
        assert client.get(url).status_code == 401
        app.dependency_overrides[get_current_admin] = lambda: location_admin
        assert client.get(url).status_code == 403
        assert client.post(url, json=root, headers=origin).status_code == 403
        app.dependency_overrides[get_current_admin] = lambda: super_admin
        assert client.post(url, json=root).status_code == 403
        response = client.post(url, json=root, headers=origin)
        assert response.status_code == 201, response.text
        root_id = response.json()["id"]
        assert response.json()["created_by"] == super_admin.id
        assert client.post(url, json={**root, "slug": "other", "name": "aESTHETICS"}, headers=origin).status_code == 409
        assert client.post(url, json={**root, "name": "Wellness"}, headers=origin).status_code == 409
        child = {"name": "Laser Treatments", "slug": "laser", "parent_id": root_id}
        response = client.post(url, json=child, headers=origin)
        assert response.status_code == 201
        child_id = response.json()["id"]
        assert client.post(url, json={"name": "Too deep", "slug": "deep", "parent_id": child_id}, headers=origin).status_code == 409
        assert client.put(f"{url}/{root_id}", json={**root, "parent_id": child_id}, headers=origin).status_code == 409
        assert client.put(f"{url}/{root_id}", json={**root, "parent_id": root_id}, headers=origin).status_code == 409
        assert client.put(f"{url}/{child_id}", json={**child, "display_order": 2}, headers=origin).json()["display_order"] == 2
        assert client.get(url, params={"search": "LASER", "main_id": root_id, "active": True}).json()[0]["id"] == child_id
        assert client.get(f"{url}/tree").json()[0]["children"][0]["id"] == child_id
        assert client.post(f"{url}/{root_id}/deactivate", headers=origin).status_code == 200
        assert client.get(f"{url}/{child_id}").json()["is_active"] is False
        assert client.get(f"{url}/tree?active_only=true").json() == []
        assert client.post(f"{url}/{child_id}/activate", headers=origin).status_code == 409
        assert client.post(f"{url}/{root_id}/activate", headers=origin).status_code == 200
        assert client.get(f"{url}/{child_id}").json()["is_active"] is False
        assert client.post(f"{url}/{child_id}/activate", headers=origin).status_code == 200
    engine.dispose()
