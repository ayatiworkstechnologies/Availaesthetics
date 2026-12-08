from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.blog import validate_slug


class BlogCategoryBase(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    slug: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    sort_order: int = Field(default=0, ge=0, le=10000)
    is_active: bool = True

    @field_validator("slug")
    @classmethod
    def slug_is_safe(cls, value: str) -> str:
        return validate_slug(value)


class BlogCategoryCreate(BlogCategoryBase):
    pass


class BlogCategoryUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=100)
    slug: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    sort_order: int | None = Field(default=None, ge=0, le=10000)
    is_active: bool | None = None

    @field_validator("slug")
    @classmethod
    def slug_is_safe(cls, value: str | None) -> str | None:
        return validate_slug(value) if value is not None else None


class BlogCategoryResponse(BlogCategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class BlogCategoryListResponse(BaseModel):
    items: list[BlogCategoryResponse]
    total: int = Field(ge=0)
