from datetime import datetime
from typing import Literal
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.blog import validate_local_image_path


class BlogSocialLink(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    platform: Literal["facebook", "x", "pinterest", "linkedin", "telegram"]
    url: str = Field(min_length=1, max_length=2000)

    @field_validator("url")
    @classmethod
    def url_is_safe(cls, value: str) -> str:
        parsed = urlparse(value)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("Social links must use an absolute HTTPS URL without credentials.")
        return value


class BlogPageSettingsContent(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    page_heading: str = Field(min_length=1, max_length=150)
    desktop_hero_image: str = Field(min_length=1, max_length=500)
    mobile_hero_image: str = Field(min_length=1, max_length=500)
    hero_image_alt: str = Field(min_length=1, max_length=255)
    seo_title: str = Field(min_length=1, max_length=200)
    meta_description: str = Field(min_length=1, max_length=500)
    social_image: str | None = Field(default=None, max_length=500)
    social_links: list[BlogSocialLink] = Field(default_factory=list, max_length=5)

    @field_validator("desktop_hero_image", "mobile_hero_image", "social_image")
    @classmethod
    def image_is_safe(cls, value: str | None) -> str | None:
        return validate_local_image_path(value) if value else value

    @model_validator(mode="after")
    def social_platforms_are_unique(self):
        platforms = [link.platform for link in self.social_links]
        if len(platforms) != len(set(platforms)):
            raise ValueError("Each social platform can only be configured once.")
        return self


class BlogPageSettingsDraftUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_draft_version: int = Field(ge=0)
    content: BlogPageSettingsContent


class BlogPageSettingsPublishRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_draft_version: int = Field(ge=1)


class BlogPageSettingsAdminResponse(BaseModel):
    scope: str = "global"
    draft_content: BlogPageSettingsContent | None
    published_content: BlogPageSettingsContent | None
    draft_version: int
    published_version: int
    updated_at: datetime | None
    published_at: datetime | None


class BlogPageSettingsPublicResponse(BlogPageSettingsContent):
    pass
