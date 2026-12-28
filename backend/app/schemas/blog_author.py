from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.blog import validate_slug


class BlogAuthorBase(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=150)
    slug: str = Field(min_length=1, max_length=150)
    designation: str | None = Field(default=None, max_length=200)
    biography: str | None = Field(default=None, max_length=5000)
    profile_image_id: int | None = Field(default=None, gt=0)
    profile_image_alt: str | None = Field(default=None, max_length=255)
    is_active: bool = True

    @field_validator("slug")
    @classmethod
    def slug_is_safe(cls, value: str) -> str:
        return validate_slug(value)



class BlogAuthorCreate(BlogAuthorBase):
    pass


class BlogAuthorUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=150)
    slug: str | None = Field(default=None, min_length=1, max_length=150)
    designation: str | None = Field(default=None, max_length=200)
    biography: str | None = Field(default=None, max_length=5000)
    profile_image_id: int | None = Field(default=None, gt=0)
    profile_image_alt: str | None = Field(default=None, max_length=255)
    is_active: bool | None = None

    @field_validator("slug")
    @classmethod
    def slug_is_safe(cls, value: str | None) -> str | None:
        return validate_slug(value) if value is not None else None


class BlogAuthorResponse(BlogAuthorBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    profile_image: str | None = None
    created_at: datetime
    updated_at: datetime


class BlogAuthorListResponse(BaseModel):
    items: list[BlogAuthorResponse]
    total: int = Field(ge=0)
