from __future__ import annotations

import json
import re
from datetime import datetime
from typing import Any, Literal
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
MEDIA_REFERENCE_PATTERN = re.compile(r"^/api/media/([1-9]\d*)$")
MAX_DOCUMENT_BYTES = 250_000
MAX_DOCUMENT_NODES = 2_000
MAX_DOCUMENT_DEPTH = 12


def validate_slug(value: str) -> str:
    if not SLUG_PATTERN.fullmatch(value):
        raise ValueError("Slug must contain lowercase letters, numbers, and single hyphens only.")
    return value


def validate_local_image_path(value: str) -> str:
    if (
        not value.startswith("/")
        or value.startswith("//")
        or "\\" in value
        or "?" in value
        or "#" in value
        or "%" in value
        or any(ord(character) < 32 for character in value)
        or any(segment in {".", ".."} for segment in value.split("/"))
    ):
        raise ValueError("Images must use a safe local path.")
    if not (value.startswith("/avail/") or MEDIA_REFERENCE_PATTERN.fullmatch(value)):
        raise ValueError("Images must use /avail/... or /api/media/{id}.")
    return value


def media_id_from_path(value: str | None) -> int | None:
    if value is None:
        return None
    match = MEDIA_REFERENCE_PATTERN.fullmatch(value)
    return int(match.group(1)) if match else None


def validate_link(value: str) -> str:
    parsed = urlparse(value)
    if parsed.scheme not in {"http", "https", "mailto", "tel"}:
        raise ValueError("Link protocol is not allowed.")
    if parsed.scheme in {"http", "https"} and (
        not parsed.hostname or parsed.username or parsed.password
    ):
        raise ValueError("Link must use a valid public HTTP(S) URL without credentials.")
    return value


def validate_canonical_url(value: str | None) -> str | None:
    if value is None:
        return None
    if value.startswith("/"):
        if value.startswith("//") or "\\" in value or any(
            segment in {".", ".."} for segment in value.split("/")
        ):
            raise ValueError("URL path is unsafe.")
        return value
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("URL must be a safe local path or absolute HTTPS URL.")
    return value


INLINE_TYPES = {"text", "hardBreak"}
BLOCK_TYPES = {
    "paragraph",
    "heading",
    "bulletList",
    "orderedList",
    "blockquote",
    "table",
    "image",
    "quickSummary",
    "keyTakeaways",
    "faq",
}


def _expect_keys(value: dict[str, Any], allowed: set[str], label: str) -> None:
    unknown = set(value) - allowed
    if unknown:
        raise ValueError(f"{label} contains unsupported fields: {', '.join(sorted(unknown))}.")


def _validate_marks(marks: Any) -> None:
    if not isinstance(marks, list) or len(marks) > 8:
        raise ValueError("Text marks must be a short list.")
    seen: set[str] = set()
    for mark in marks:
        if not isinstance(mark, dict):
            raise ValueError("Text marks must be objects.")
        _expect_keys(mark, {"type", "attrs"}, "Mark")
        mark_type = mark.get("type")
        if mark_type not in {"bold", "italic", "link"} or mark_type in seen:
            raise ValueError("Only unique bold, italic, and link marks are supported.")
        seen.add(mark_type)
        attrs = mark.get("attrs")
        if mark_type == "link":
            if not isinstance(attrs, dict):
                raise ValueError("Link marks require attributes.")
            _expect_keys(attrs, {"href"}, "Link")
            href = attrs.get("href")
            if not isinstance(href, str) or len(href) > 2000:
                raise ValueError("Link href is invalid.")
            validate_link(href)
        elif attrs is not None:
            raise ValueError(f"{mark_type} marks do not accept attributes.")


def _validate_node(node: Any, depth: int, counter: list[int], parent: str) -> None:
    if depth > MAX_DOCUMENT_DEPTH:
        raise ValueError("Article content exceeds the maximum nesting depth.")
    counter[0] += 1
    if counter[0] > MAX_DOCUMENT_NODES:
        raise ValueError("Article content contains too many nodes.")
    if not isinstance(node, dict):
        raise ValueError("Article nodes must be objects.")
    _expect_keys(node, {"type", "attrs", "content", "text", "marks"}, "Node")
    node_type = node.get("type")
    if not isinstance(node_type, str):
        raise ValueError("Every article node requires a type.")

    if node_type == "text":
        if parent not in {"paragraph", "heading"}:
            raise ValueError("Text nodes are only allowed in paragraphs and headings.")
        text = node.get("text")
        if not isinstance(text, str) or len(text) > 20_000:
            raise ValueError("Text node content is invalid or too long.")
        if any(ord(character) < 32 and character not in "\n\t" for character in text):
            raise ValueError("Text contains unsupported control characters.")
        if "attrs" in node or "content" in node:
            raise ValueError("Text nodes cannot contain attributes or child content.")
        if "marks" in node:
            _validate_marks(node["marks"])
        return

    if node_type == "hardBreak":
        if parent != "paragraph" or any(key in node for key in ("attrs", "content", "text", "marks")):
            raise ValueError("Hard breaks are only allowed in paragraphs and have no attributes.")
        return

    if "text" in node or "marks" in node:
        raise ValueError(f"{node_type} nodes cannot have text or marks directly.")
    attrs = node.get("attrs")
    content = node.get("content", [])
    if not isinstance(content, list):
        raise ValueError(f"{node_type} content must be a list.")

    allowed_children: set[str]
    if node_type == "doc":
        if parent != "root" or attrs is not None:
            raise ValueError("The document root is invalid.")
        allowed_children = BLOCK_TYPES
    elif node_type == "paragraph":
        if attrs is not None:
            raise ValueError("Paragraphs do not accept attributes.")
        allowed_children = INLINE_TYPES
    elif node_type == "heading":
        if not isinstance(attrs, dict):
            raise ValueError("Headings require a level attribute.")
        _expect_keys(attrs, {"level"}, "Heading")
        if attrs.get("level") not in {2, 3}:
            raise ValueError("Only H2 and H3 headings are supported.")
        allowed_children = {"text"}
    elif node_type in {"bulletList", "orderedList"}:
        if attrs is not None:
            raise ValueError("Lists do not accept attributes.")
        allowed_children = {"listItem"}
        if not content:
            raise ValueError("Lists cannot be empty.")
    elif node_type == "listItem":
        if parent not in {"bulletList", "orderedList"} or attrs is not None:
            raise ValueError("List items are only allowed inside lists.")
        allowed_children = {"paragraph", "bulletList", "orderedList"}
    elif node_type == "blockquote":
        if attrs is not None:
            raise ValueError("Blockquotes do not accept attributes.")
        allowed_children = {"paragraph"}
    elif node_type == "table":
        if attrs is not None:
            raise ValueError("Tables do not accept attributes.")
        allowed_children = {"tableRow"}
        if not content or len(content) > 100:
            raise ValueError("Tables require between 1 and 100 rows.")
    elif node_type == "tableRow":
        if parent != "table" or attrs is not None:
            raise ValueError("Table rows are only allowed in tables.")
        allowed_children = {"tableHeader", "tableCell"}
        if not content or len(content) > 20:
            raise ValueError("Table rows require between 1 and 20 cells.")
    elif node_type in {"tableHeader", "tableCell"}:
        if parent != "tableRow" or attrs is not None:
            raise ValueError("Table cells are only allowed in table rows.")
        allowed_children = {"paragraph"}
    elif node_type == "image":
        if not isinstance(attrs, dict):
            raise ValueError("Images require attributes.")
        _expect_keys(attrs, {"src", "alt", "title"}, "Image")
        src, alt = attrs.get("src"), attrs.get("alt")
        if not isinstance(src, str) or len(src) > 500:
            raise ValueError("Image source is invalid.")
        validate_local_image_path(src)
        if alt is not None and (not isinstance(alt, str) or len(alt) > 255):
            raise ValueError("Inline image alt text must be at most 255 characters.")
        if attrs.get("title") is not None and (
            not isinstance(attrs["title"], str) or len(attrs["title"]) > 255
        ):
            raise ValueError("Image title is invalid.")
        if content:
            raise ValueError("Image nodes cannot contain child content.")
        return
    elif node_type == "quickSummary":
        if attrs is not None:
            raise ValueError("Quick summaries do not accept attributes.")
        allowed_children = {"paragraph", "bulletList", "orderedList"}
    elif node_type == "keyTakeaways":
        if attrs is not None:
            raise ValueError("Key takeaways do not accept attributes.")
        allowed_children = {"bulletList", "orderedList"}
    elif node_type == "faq":
        if attrs is not None:
            raise ValueError("FAQ groups do not accept attributes.")
        allowed_children = {"faqItem"}
    elif node_type == "faqItem":
        if parent != "faq" or not isinstance(attrs, dict):
            raise ValueError("FAQ items require question attributes and an FAQ parent.")
        _expect_keys(attrs, {"question"}, "FAQ item")
        question = attrs.get("question")
        if not isinstance(question, str) or not question.strip() or len(question) > 500:
            raise ValueError("FAQ question is invalid.")
        allowed_children = {"paragraph", "bulletList", "orderedList"}
    else:
        raise ValueError(f"Unsupported article node type: {node_type}.")

    for child in content:
        child_type = child.get("type") if isinstance(child, dict) else None
        if child_type not in allowed_children:
            raise ValueError(f"{child_type or 'Unknown'} is not allowed inside {node_type}.")
        _validate_node(child, depth + 1, counter, node_type)


def validate_rich_text_document(value: dict[str, Any]) -> dict[str, Any]:
    try:
        encoded = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    except (TypeError, ValueError) as error:
        raise ValueError("Article content must be valid JSON.") from error
    if len(encoded) > MAX_DOCUMENT_BYTES:
        raise ValueError("Article content exceeds the 250 KB limit.")
    counter = [0]
    _validate_node(value, 0, counter, "root")
    if value.get("type") != "doc" or not value.get("content"):
        raise ValueError("Article content must be a non-empty Tiptap document.")
    return value


def iter_article_media_paths(document: dict[str, Any]):
    stack = [document]
    while stack:
        node = stack.pop()
        if node.get("type") == "image":
            yield node["attrs"]["src"]
        stack.extend(child for child in node.get("content", []) if isinstance(child, dict))


class BlogSchema(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class BlogSocialLink(BlogSchema):
    logo: str = Field(min_length=1, max_length=500)
    logo_alt: str = Field(default="", max_length=255)
    url: str = Field(min_length=1, max_length=2000)

    @field_validator("logo")
    @classmethod
    def logo_is_safe(cls, value: str) -> str:
        return validate_local_image_path(value)

    @field_validator("url")
    @classmethod
    def url_is_safe(cls, value: str) -> str:
        parsed = urlparse(value)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("Social links must use an absolute HTTPS URL without credentials.")
        return value


class BlogPostContent(BlogSchema):
    title: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=200)
    category_id: int = Field(gt=0)
    author_id: int = Field(gt=0)
    short_description: str = Field(default="", max_length=500)
    cover_image: str = Field(default="", max_length=500)
    cover_image_alt: str = Field(default="", max_length=255)
    article_content: dict[str, Any]
    is_featured: bool = False
    show_on_homepage: bool = False
    homepage_sort_order: int | None = Field(default=None, ge=0, le=10000)
    seo_title: str | None = Field(default=None, max_length=200)
    meta_description: str | None = Field(default=None, max_length=500)
    canonical_url: str | None = Field(default=None, max_length=2000)
    original_legacy_url: str | None = Field(default=None, max_length=2000)
    social_image: str | None = Field(default=None, max_length=500)
    social_links: list[BlogSocialLink] = Field(default_factory=list, max_length=10)
    comments_enabled: bool = False

    @field_validator("slug")
    @classmethod
    def slug_is_safe(cls, value: str) -> str:
        return validate_slug(value)

    @field_validator("cover_image", "social_image")
    @classmethod
    def image_is_safe(cls, value: str | None) -> str | None:
        return validate_local_image_path(value) if value else value

    @field_validator("canonical_url", "original_legacy_url")
    @classmethod
    def url_is_safe(cls, value: str | None) -> str | None:
        return validate_canonical_url(value)

    @field_validator("seo_title", "meta_description", "canonical_url", "original_legacy_url", "social_image", mode="before")
    @classmethod
    def blank_seo_text_is_unset(cls, value: Any) -> Any:
        return None if isinstance(value, str) and not value.strip() else value

    @field_validator("short_description", "cover_image", "cover_image_alt", mode="before")
    @classmethod
    def optional_copy(cls, value):
        return "" if value is None else value

    @field_validator("article_content")
    @classmethod
    def article_is_safe(cls, value: dict[str, Any]) -> dict[str, Any]:
        return validate_rich_text_document(value)

    @model_validator(mode="after")
    def homepage_order_is_coherent(self):
        if self.show_on_homepage and self.homepage_sort_order is None:
            raise ValueError("Homepage display order is required for homepage articles.")
        if not self.show_on_homepage and self.homepage_sort_order is not None:
            raise ValueError("Homepage display order is only valid for homepage articles.")
        return self


class BlogPostCreate(BlogSchema):
    content: BlogPostContent


class BlogPostDraftUpdate(BlogSchema):
    expected_draft_version: int = Field(ge=1)
    content: BlogPostContent


class BlogPostPublishRequest(BlogSchema):
    expected_draft_version: int = Field(ge=1)


class BlogPostDeleteRequest(BlogSchema):
    expected_draft_version: int = Field(ge=1)


class BlogPostAdminResponse(BaseModel):
    id: int
    draft_content: dict[str, Any]
    published_content: dict[str, Any] | None
    status: Literal["draft", "published", "unpublished", "archived"]
    draft_version: int
    published_version: int
    created_at: datetime
    updated_at: datetime
    first_published_at: datetime | None
    published_at: datetime | None
    published_slug: str | None
    can_delete: bool


class BlogPostAdminSummary(BaseModel):
    id: int
    title: str
    slug: str
    cover_image: str
    category_id: int
    author_id: int
    status: str
    is_featured: bool
    show_on_homepage: bool
    draft_version: int
    published_version: int
    updated_at: datetime
    published_at: datetime | None
    published_slug: str | None
    can_delete: bool


class BlogPostAdminListResponse(BaseModel):
    items: list[BlogPostAdminSummary]
    total: int
    page: int
    page_size: int
    total_pages: int
    counts: dict[str, int]


class PublicBlogCard(BaseModel):
    slug: str
    title: str
    short_description: str
    cover_image: str
    cover_image_alt: str
    is_featured: bool
    published_at: datetime
    category: dict[str, Any]
    author: dict[str, Any]
    approved_comment_count: int = 0


class PublicBlogListResponse(BaseModel):
    items: list[PublicBlogCard]
    total: int
    page: int
    page_size: int
    total_pages: int


class PublicBlogDetail(BaseModel):
    slug: str
    title: str
    short_description: str
    cover_image: str
    cover_image_alt: str
    article_content: dict[str, Any]
    is_featured: bool
    comments_enabled: bool
    social_links: list[BlogSocialLink] = Field(default_factory=list)
    seo: dict[str, Any]
    category: dict[str, Any]
    author: dict[str, Any]
    published_at: datetime
    updated_at: datetime
    approved_comment_count: int
    previous: dict[str, Any] | None
    next: dict[str, Any] | None
