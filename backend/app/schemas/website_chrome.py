from datetime import datetime
import re
from typing import Annotated, Literal

from pydantic import AfterValidator, Field, field_validator, model_validator

from app.schemas.treatment import Schema, safe_destination

Section = Literal["header", "footer", "social"]
Label = Annotated[str, Field(min_length=1, max_length=100)]
Order = Annotated[int, Field(ge=0, le=10000)]
Destination = Annotated[str, Field(max_length=2000), AfterValidator(safe_destination)]
Logo = Annotated[str, Field(pattern=r"^/api/media/[1-9]\d{0,9}$")]
HEADER_ITEMS = frozenset({"aesthetics", "wellness", "concerns", "about", "membership", "blogs", "locations"})
DROPDOWNS = frozenset({"aesthetics", "wellness", "locations"})
Key = Annotated[str, Field(pattern=r"^[a-z0-9-]{1,80}$")]
CategorySlug = Annotated[str, Field(max_length=150, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]


class NavigationLink(Schema):
    id: Key
    label: Label
    href: Destination | None = None
    visible: bool = True
    order: Order


class HeaderLink(NavigationLink):
    category_slug: CategorySlug | None = None
    category_id: Annotated[int, Field(gt=0)] | None = None


def validate_ids(ids: list[str], required: frozenset[str] = frozenset()):
    if len(ids) != len(set(ids)):
        raise ValueError("Item identifiers must be unique.")
    if not required.issubset(ids):
        raise ValueError("System items cannot be removed.")


class HeaderSettings(Schema):
    logo: Logo | None = None
    logo_alt: Annotated[str, Field(max_length=255)] = "Avail Aesthetics MD"
    logo_href: Destination = "/"
    top_visible: bool = True
    top_heading: Label = "LOCATIONS:"
    locations_visible: bool = True
    email: Annotated[str, Field(max_length=254)] | None = None
    email_visible: bool = False
    phone: Annotated[str, Field(max_length=40)] | None = None
    phone_visible: bool = False
    social_visible: bool = True
    cta_visible: bool = True
    cta_label: Label = "Book Now"
    cta_href: Destination | None = None
    navigation: list[HeaderLink] = Field(max_length=20)

    @field_validator("email")
    @classmethod
    def check_email(cls, value):
        if value and not re.fullmatch(r"[\w.+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+", value, re.ASCII):
            raise ValueError("Enter a valid email address.")
        return value or None

    @field_validator("phone")
    @classmethod
    def check_phone(cls, value):
        if value and (not re.fullmatch(r"\+?[0-9(). -]+", value) or not 7 <= len(re.sub(r"[^0-9]", "", value)) <= 15):
            raise ValueError("Enter a phone number with 7 to 15 digits.")
        return value or None

    @model_validator(mode="after")
    def protect_navigation(self):
        validate_ids([item.id for item in self.navigation])
        refs = [item.category_id for item in self.navigation if item.category_id is not None]
        if len(refs) != len(set(refs)):
            raise ValueError("Each treatment category can be added only once.")
        categories = {item.id for item in self.navigation if item.id in {"aesthetics", "wellness"}}
        for item in self.navigation:
            if item.category_slug:
                if item.id in HEADER_ITEMS or item.category_slug in categories or item.category_slug == "locations":
                    raise ValueError("Each treatment category can be assigned to only one menu item.")
                categories.add(item.category_slug)
            if (item.id in DROPDOWNS or item.category_slug or item.category_id) and item.href is not None:
                raise ValueError(f"{item.label} uses its system-managed dropdown.")
            if item.id not in HEADER_ITEMS and not item.category_slug and not item.category_id and item.visible and not item.href:
                raise ValueError(f"Enter a link for {item.label} or hide the item.")
        return self


class FooterColumn(Schema):
    id: Key
    label: Label
    visible: bool = True
    order: Order
    links: list[NavigationLink] = Field(max_length=30)

    @model_validator(mode="after")
    def protect_locations(self):
        validate_ids([link.id for link in self.links])
        if self.id == "locations" and self.links:
            raise ValueError("Location links come from Location Management.")
        return self


class FooterSettings(Schema):
    logo: Logo | None = None
    logo_alt: Annotated[str, Field(max_length=255)] = "Avail Aesthetics MD"
    logo_href: Destination | None = None
    description: Annotated[str, Field(max_length=1000)]
    columns: list[FooterColumn] = Field(max_length=4)
    copyright_visible: bool = True
    copyright: Annotated[str, Field(max_length=300)]
    credit_visible: bool = True
    credit_label: Label
    credit_href: Destination | None = None
    social_visible: bool = True

    @model_validator(mode="after")
    def protect_columns(self):
        validate_ids([column.id for column in self.columns])
        return self


class SocialLink(Schema):
    platform: Literal["facebook", "instagram", "linkedin", "youtube", "tiktok", "x", "pinterest"]
    href: Destination | None = None
    visible: bool = True
    order: Order = 0

    @field_validator("href")
    @classmethod
    def require_https(cls, href):
        if href and not href.lower().startswith("https://"):
            raise ValueError("Social profiles require an absolute HTTPS URL.")
        return href


class SocialSettings(Schema):
    links: list[SocialLink] = Field(max_length=4)

    @model_validator(mode="after")
    def protect_platforms(self):
        validate_ids([link.platform for link in self.links])
        return self


class VersionRequest(Schema):
    expected_version: int = Field(ge=1)


class DraftRequest(VersionRequest):
    content: dict


class AdminSnapshot(Schema):
    version: int
    published_version: int
    draft_content: dict
    published_content: dict
    saved_at: datetime | None
    published_at: datetime | None
