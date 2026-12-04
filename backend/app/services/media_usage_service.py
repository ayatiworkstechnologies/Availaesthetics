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
from app.models.membership_page import MembershipPage


MEDIA_REFERENCE_PATTERN = re.compile(r"^/api/media/([1-9]\d*)$")


@dataclass(frozen=True)
class MediaUsage:
    module: str
    record_id: int
    field: str
    reference_type: str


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
    if module == "homepage.hero":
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


MODEL_MODULES = (
    (HomepageHero, "homepage.hero"),
    (HomepageCategories, "homepage.categories"),
    (HomepageSignature, "homepage.signature"),
    (HomepageWhyAvail, "homepage.why_avail"),
    (AboutPage, "about"),
    (MembershipPage, "membership"),
)


def find_media_usage(db: Session, media_id: int) -> list[MediaUsage]:
    usages: list[MediaUsage] = []
    for model, module in MODEL_MODULES:
        for record in db.scalars(select(model)).all():
            for reference_type in ("draft", "published"):
                content = getattr(record, f"{reference_type}_content", None)
                if not isinstance(content, dict):
                    continue
                for field, value in _references(module, content):
                    if parse_media_reference(value) == media_id:
                        usages.append(MediaUsage(module, record.id, field, reference_type))
    return usages


def is_media_published(db: Session, media_id: int) -> bool:
    return any(usage.reference_type == "published" for usage in find_media_usage(db, media_id))

