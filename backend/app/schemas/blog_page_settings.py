from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.blog import validate_local_image_path


class BlogPageSettingsContent(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    @model_validator(mode="before")
    @classmethod
    def discard_legacy_social_links(cls, value: Any):
        if isinstance(value, dict) and "social_links" in value:
            value = {key: item for key, item in value.items() if key != "social_links"}
        return value

    page_heading: str = Field(min_length=1, max_length=150)
    desktop_hero_image: str = Field(min_length=1, max_length=500)
    mobile_hero_image: str = Field(min_length=1, max_length=500)
    hero_image_alt: str = Field(min_length=1, max_length=255)
    seo_title: str | None = Field(default=None, max_length=200)
    meta_description: str | None = Field(default=None, max_length=500)
    social_image: str | None = Field(default=None, max_length=500)

    @field_validator("seo_title", "meta_description", mode="before")
    @classmethod
    def blank_seo_text_is_unset(cls, value: Any) -> Any:
        return None if isinstance(value, str) and not value.strip() else value

    @field_validator("desktop_hero_image", "mobile_hero_image", "social_image")
    @classmethod
    def image_is_safe(cls, value: str | None) -> str | None:
        return validate_local_image_path(value) if value else value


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
