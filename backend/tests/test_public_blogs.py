from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.public_blogs import router
from app.database import get_db
from app.schemas.blog import BlogPostContent
from app.schemas.blog_comment import BlogCommentCreate
from app.services.blog_comment_service import moderate_comment, submit_comment
from app.services.blog_service import create_blog, publish_blog
from tests.blog_test_utils import make_engine, seed_core, valid_content


def test_public_listing_detail_static_routes_and_comment_privacy():
    engine = make_engine()
    with Session(engine, expire_on_commit=False) as db:
        admin, _location, category, author = seed_core(db)
        post = create_blog(
            db,
            BlogPostContent.model_validate(
                valid_content(
                    category.id,
                    author.id,
                    comments_enabled=True,
                    show_on_homepage=True,
                    homepage_sort_order=1,
                )
            ),
            admin.id,
        )
        publish_blog(db, post.id, 1, admin.id)
        comment = submit_comment(
            db,
            "safe-article",
            BlogCommentCreate(
                visitor_name="Visitor",
                visitor_email="private@example.com",
                comment="Approved public comment",
            ),
        )
        moderate_comment(db, comment.id, "approved", admin.id)

    def override_db():
        with Session(engine, expire_on_commit=False) as db:
            yield db

    app = FastAPI()
    app.include_router(router, prefix="/api/v1")
    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as client:
        listing = client.get("/api/v1/public/blogs")
        assert listing.status_code == 200
        assert listing.json()["total"] == 1
        assert client.get("/api/v1/public/blogs/categories").status_code == 200
        assert client.get("/api/v1/public/blogs/archives").status_code == 200
        featured = client.get("/api/v1/public/blogs/featured")
        assert featured.status_code == 200
        assert len(featured.json()["items"]) == 1
        assert featured.json()["items"][0]["slug"] == "safe-article"
        assert featured.json()["items"][0]["is_featured"] is False
        assert "draft_content" not in featured.text
        detail = client.get("/api/v1/public/blogs/safe-article")
        assert detail.status_code == 200
        assert "draft_content" not in detail.json()
        comments = client.get("/api/v1/public/blogs/safe-article/comments")
        assert comments.status_code == 200
        assert "visitor_email" not in comments.text
    engine.dispose()
