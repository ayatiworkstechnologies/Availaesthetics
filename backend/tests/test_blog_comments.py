import pytest
from sqlalchemy.orm import Session

from app.schemas.blog import BlogPostContent
from app.schemas.blog_comment import BlogCommentCreate, BlogCommentPublicResponse
from app.services.blog_comment_service import (
    BlogCommentRateLimitError,
    list_public_comments,
    moderate_comment,
    recent_public_comments,
    submit_comment,
)
from app.services.blog_service import create_blog, publish_blog
from app.services.blog_service import BlogConflictError
from tests.blog_test_utils import make_engine, seed_core, valid_content


def test_comment_pending_moderation_rate_limit_and_email_privacy():
    engine = make_engine()
    with Session(engine, expire_on_commit=False) as db:
        admin, _location, category, author = seed_core(db)
        content = BlogPostContent.model_validate(
            valid_content(category.id, author.id, comments_enabled=True)
        )
        post = create_blog(db, content, admin.id)
        publish_blog(db, post.id, 1, admin.id)
        payload = BlogCommentCreate(
            visitor_name="<b>Visitor</b>",
            visitor_email="VISITOR@EXAMPLE.COM",
            comment="<script>alert(1)</script> A useful comment.",
        )
        first = submit_comment(db, "safe-article", payload)
        assert first.moderation_status == "pending"
        assert "<script>" not in first.comment
        assert list_public_comments(db, "safe-article", 1, 20)[1] == 0
        approved = moderate_comment(db, first.id, "approved", admin.id)
        items, total = list_public_comments(db, "safe-article", 1, 20)
        assert total == 1
        public = BlogCommentPublicResponse(
            id=approved.id,
            visitor_name=approved.visitor_name,
            website_url=approved.website_url,
            comment=approved.comment,
            created_at=approved.created_at,
        ).model_dump()
        assert "visitor_email" not in public
        assert recent_public_comments(db)[0]["article"]["slug"] == "safe-article"
        submit_comment(db, "safe-article", payload)
        submit_comment(db, "safe-article", payload)
        with pytest.raises(BlogCommentRateLimitError):
            submit_comment(db, "safe-article", payload)
    engine.dispose()


def test_comments_are_disabled_by_default_and_all_moderation_states_are_supported():
    engine = make_engine()
    with Session(engine, expire_on_commit=False) as db:
        admin, _location, category, author = seed_core(db)
        post = create_blog(
            db,
            BlogPostContent.model_validate(valid_content(category.id, author.id)),
            admin.id,
        )
        publish_blog(db, post.id, 1, admin.id)
        payload = BlogCommentCreate(
            visitor_name="Visitor",
            visitor_email="visitor@example.com",
            comment="A test comment",
        )
        with pytest.raises(BlogConflictError):
            submit_comment(db, "safe-article", payload)

        enabled = BlogPostContent.model_validate(
            valid_content(
                category.id,
                author.id,
                slug="comments-enabled",
                comments_enabled=True,
            )
        )
        second = create_blog(db, enabled, admin.id)
        publish_blog(db, second.id, 1, admin.id)
        comment = submit_comment(db, "comments-enabled", payload)
        assert moderate_comment(db, comment.id, "rejected", admin.id).moderation_status == "rejected"
        assert moderate_comment(db, comment.id, "spam", admin.id).moderation_status == "spam"
    engine.dispose()
