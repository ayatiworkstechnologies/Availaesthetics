from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Iterable

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.about_page import AboutPage
from app.models.homepage_categories import HomepageCategories
from app.models.homepage_hero import HomepageHero
from app.models.homepage_signature import HomepageSignature
from app.models.homepage_why_avail import HomepageWhyAvail
from app.models.homepage_locations_settings import HomepageLocationsSettings
from app.models.homepage_testimonials import HomepageTestimonials
from app.models.homepage_faq import HomepageFaq
from app.models.location_publication_event import LocationPublicationEvent
from app.models.membership_page import MembershipPage
from app.models.blog_author import BlogAuthor
from app.models.blog_page_settings import BlogPageSettings
from app.models.blog_post import BlogPost
from app.models.treatment import Treatment
from app.models.website_chrome import WebsiteChrome
from app.services.treatment_service import media_references as treatment_media_references, visible_treatments


MEDIA_REFERENCE_PATTERN = re.compile(r"^/api/media/([1-9]\d*)$")


@dataclass(frozen=True)
class MediaUsage:
    module: str
    record_id: int
    field: str
    reference_type: str
    publicly_visible: bool = True


def media_reference_path(media_id: int) -> str:
    return f"/api/media/{media_id}"


def parse_media_reference(value: Any) -> int | None:
    if not isinstance(value, str):
        return None
    match = MEDIA_REFERENCE_PATTERN.fullmatch(value)
    return int(match.group(1)) if match else None


def _value(content: dict[str, Any], *path: str) -> Any:
    current: Any = content
    for key in path:
        if not isinstance(current, dict):
            return None
        current = current.get(key)
    return current


def _items(content: dict[str, Any], key: str) -> Iterable[tuple[int, dict[str, Any]]]:
    values = content.get(key)
    if not isinstance(values, list):
        return ()
    return ((index, item) for index, item in enumerate(values) if isinstance(item, dict))


def _references(module: str, content: dict[str, Any]) -> Iterable[tuple[str, Any]]:
    if module == "website.chrome":
        yield "logo", content.get("logo")
    elif module == "homepage.hero":
        yield "imageSrc", content.get("imageSrc")
        yield "mobileImageSrc", content.get("mobileImageSrc")
    elif module == "homepage.categories":
        for index, item in _items(content, "cards"):
            yield f"cards[{index}].imageSrc", item.get("imageSrc")
    elif module == "homepage.signature":
        for index, item in _items(content, "cards"):
            yield f"cards[{index}].imageSrc", item.get("imageSrc")
    elif module == "homepage.why_avail":
        yield "imageSrc", content.get("imageSrc")
        yield "logoSrc", content.get("logoSrc")
    elif module == "about":
        yield "hero.imageSrc", _value(content, "hero", "imageSrc")
        yield "story.imageSrc", _value(content, "story", "imageSrc")
        yield "mission.imageSrc", _value(content, "mission", "imageSrc")
        yield "seo.socialImageSrc", _value(content, "seo", "socialImageSrc")
    elif module == "membership":
        yield "hero.desktopImageSrc", _value(content, "hero", "desktopImageSrc")
        yield "hero.mobileImageSrc", _value(content, "hero", "mobileImageSrc")
        yield "howItWorks.desktopImageSrc", _value(content, "howItWorks", "desktopImageSrc")
        yield "howItWorks.mobileImageSrc", _value(content, "howItWorks", "mobileImageSrc")
        yield "seo.socialImageSrc", _value(content, "seo", "socialImageSrc")
    elif module == "blogs.settings":
        yield "desktop_hero_image", content.get("desktop_hero_image")
        yield "mobile_hero_image", content.get("mobile_hero_image")
        yield "social_image", content.get("social_image")


def _blog_post_references(content: dict[str, Any]) -> Iterable[tuple[str, Any]]:
    yield "cover_image", content.get("cover_image")
    yield "social_image", content.get("social_image")
    yield "author.profile_image", _value(content, "author", "profile_image")
    social_links = content.get("social_links")
    if isinstance(social_links, list):
        for index, link in enumerate(social_links):
            if isinstance(link, dict):
                yield f"social_links[{index}].logo", link.get("logo")

    article = content.get("article_content")
    if not isinstance(article, dict):
        return
    stack: list[tuple[str, dict[str, Any]]] = [("article_content", article)]
    while stack:
        path, node = stack.pop()
        if node.get("type") == "image":
            attrs = node.get("attrs")
            if isinstance(attrs, dict):
                yield f"{path}.attrs.src", attrs.get("src")
        children = node.get("content")
        if isinstance(children, list):
            for index, child in enumerate(children):
                if isinstance(child, dict):
                    stack.append((f"{path}.content[{index}]", child))


MODEL_MODULES = (
    (HomepageHero, "homepage.hero"),
    (HomepageCategories, "homepage.categories"),
    (HomepageSignature, "homepage.signature"),
    (HomepageWhyAvail, "homepage.why_avail"),
    (AboutPage, "about"),
    (MembershipPage, "membership"),
    (BlogPageSettings, "blogs.settings"),
    (WebsiteChrome, "website.chrome"),
)


def _stored_paths(value, path=""):
    if isinstance(value, dict):
        for key, child in value.items():
            yield from _stored_paths(child, f"{path}.{key}" if path else key)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from _stored_paths(child, f"{path}[{index}]")
    elif parse_media_reference(value) is not None:
        yield path, value


def find_media_usage(db: Session, media_id: int, *, include_retained: bool = False) -> list[MediaUsage]:
    usages: list[MediaUsage] = []
    modules = MODEL_MODULES + (
        (HomepageLocationsSettings, "homepage.locations"), (HomepageTestimonials, "homepage.testimonials"),
        (HomepageFaq, "homepage.faq"),
    ) if include_retained else MODEL_MODULES
    for model, module in modules:
        for record in db.scalars(select(model)).all():
            for reference_type in ("draft", "published"):
                content = getattr(record, f"{reference_type}_content", None)
                if not isinstance(content, dict):
                    continue
                for field, value in (_stored_paths(content) if include_retained else _references(module, content)):
                    if parse_media_reference(value) == media_id:
                        usages.append(MediaUsage(module, record.id, field, reference_type))

    for author in db.scalars(select(BlogAuthor)).all():
        if author.profile_image_id == media_id:
            usages.append(MediaUsage("blogs.author", author.id, "profile_image_id", "draft"))

    for post in db.scalars(select(BlogPost)).all():
        for reference_type in ("draft", "published"):
            if reference_type == "published" and post.status != "published" and not include_retained:
                continue
            content = getattr(post, f"{reference_type}_content", None)
            if not isinstance(content, dict):
                continue
            for field, value in _blog_post_references(content):
                if parse_media_reference(value) == media_id:
                    usages.append(MediaUsage("blogs.post", post.id, field, reference_type))
    visible_ids = set(db.scalars(visible_treatments().with_only_columns(Treatment.id)))
    for treatment in db.scalars(select(Treatment)):
        for content, reference_type in (
            (treatment.draft_content, "draft"),
            (treatment.published_content, "published"),
        ):
            if content is not None:
                usages.extend(
                    MediaUsage("treatments.master", treatment.id, field, reference_type, treatment.id in visible_ids)
                    for field, reference in treatment_media_references(content)
                    if reference == media_id
                )
    if include_retained:
        for event in db.scalars(select(LocationPublicationEvent)):
            usages.extend(
                MediaUsage("locations.history", event.id, field, "retained", False)
                for field, value in _stored_paths(event.snapshot_data) if parse_media_reference(value) == media_id
            )
    return usages


def is_media_published(db: Session, media_id: int) -> bool:
    return any(
        usage.reference_type == "published" and usage.publicly_visible
        for usage in find_media_usage(db, media_id)
    )

