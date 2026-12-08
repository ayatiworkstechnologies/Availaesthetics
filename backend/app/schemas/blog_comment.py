import html
import re
from datetime import datetime
from typing import Literal
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator


CONTROL_PATTERN = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
EMAIL_PATTERN = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)


def sanitize_comment_text(value: str) -> str:
    value = CONTROL_PATTERN.sub("", value).strip()
    return html.escape(value, quote=False)


class BlogCommentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    visitor_name: str = Field(min_length=1, max_length=100)
    visitor_email: str = Field(min_length=3, max_length=254)
    website_url: str | None = Field(default=None, max_length=500)
    comment: str = Field(min_length=2, max_length=5000)

    @field_validator("visitor_name", "comment")
    @classmethod
    def sanitize_text(cls, value: str) -> str:
        return sanitize_comment_text(value)

    @field_validator("visitor_email")
    @classmethod
    def valid_email(cls, value: str) -> str:
        normalized = value.lower()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("A valid email address is required.")
        return normalized

    @field_validator("website_url")
    @classmethod
    def safe_website(cls, value: str | None) -> str | None:
        if value is None:
            return None
        parsed = urlparse(value)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("Website must be a valid HTTP(S) URL without credentials.")
        return value


class BlogCommentPublicResponse(BaseModel):
    id: int
    visitor_name: str
    website_url: str | None
    comment: str
    created_at: datetime


class BlogCommentAdminResponse(BlogCommentPublicResponse):
    blog_post_id: int
    visitor_email: str
    moderation_status: Literal["pending", "approved", "rejected", "spam"]
    reviewed_by_admin_id: int | None
    reviewed_at: datetime | None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BlogCommentListResponse(BaseModel):
    items: list[BlogCommentAdminResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PublicBlogCommentListResponse(BaseModel):
    items: list[BlogCommentPublicResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BlogCommentActionResponse(BaseModel):
    message: str
    comment: BlogCommentAdminResponse


class BlogCommentSubmissionResponse(BaseModel):
    message: str
    moderation_status: Literal["pending"] = "pending"
    privacy_notice: str = (
        "Do not share medical information or other sensitive personal details in comments."
    )
