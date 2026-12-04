
from datetime import datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


# ==========================================
# MEDIA TYPES
# ==========================================

MediaScope = Literal["global", "location"]

MediaStatus = Literal["active", "archived"]

MediaMimeType = Literal[
    "image/jpeg",
    "image/png",
    "image/webp",
]


class MediaUsageResponse(BaseModel):
    module: str
    record_id: int
    field: str
    reference_type: Literal["draft", "published"]


# ==========================================
# MEDIA UPLOAD METADATA
# ==========================================

class MediaUploadMetadata(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    title: str = Field(
        min_length=1,
        max_length=255,
    )

    alt_text: str | None = Field(
        default=None,
        max_length=255,
    )

    caption: str | None = Field(
        default=None,
        max_length=2000,
    )

    scope: MediaScope = "global"

    location_id: int | None = Field(
        default=None,
        gt=0,
    )

    @model_validator(mode="after")
    def validate_media_scope(self):

        if (
            self.scope == "global"
            and self.location_id is not None
        ):
            raise ValueError(
                "Global media cannot have a location ID."
            )

        if (
            self.scope == "location"
            and self.location_id is None
        ):
            raise ValueError(
                "Location media requires a location ID."
            )

        return self


# ==========================================
# MEDIA METADATA UPDATE
# ==========================================

class MediaUpdateRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=255,
    )

    alt_text: str | None = Field(
        default=None,
        max_length=255,
    )

    caption: str | None = Field(
        default=None,
        max_length=2000,
    )

    status: MediaStatus | None = None

    @model_validator(mode="after")
    def validate_update(self):

        if not self.model_fields_set:
            raise ValueError(
                "At least one field is required."
            )

        if (
            "title" in self.model_fields_set
            and self.title is None
        ):
            raise ValueError(
                "Media title cannot be null."
            )

        return self


# ==========================================
# MEDIA ADMIN RESPONSE
# ==========================================

class MediaAdminResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: int

    title: str

    original_filename: str

    mime_type: MediaMimeType

    file_size: int

    width: int

    height: int

    alt_text: str | None

    caption: str | None

    scope: MediaScope

    location_id: int | None

    uploaded_by: int

    status: MediaStatus

    created_at: datetime

    updated_at: datetime

    usage: list[MediaUsageResponse] = Field(default_factory=list)


# ==========================================
# MEDIA LIST QUERY
# ==========================================

class MediaListQuery(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    page: int = Field(
        default=1,
        ge=1,
    )

    page_size: int = Field(
        default=20,
        ge=1,
        le=100,
    )

    search: str | None = Field(
        default=None,
        max_length=255,
    )

    scope: MediaScope | None = None

    location_id: int | None = Field(
        default=None,
        gt=0,
    )

    status: MediaStatus | None = "active"

    sort_order: Literal[
        "newest",
        "oldest",
    ] = "newest"

    @model_validator(mode="after")
    def validate_filters(self):

        if (
            self.scope == "global"
            and self.location_id is not None
        ):
            raise ValueError(
                "Global media cannot be filtered "
                "by location ID."
            )

        return self


# ==========================================
# PAGINATED MEDIA RESPONSE
# ==========================================

class MediaListResponse(BaseModel):

    items: list[MediaAdminResponse]

    total: int = Field(ge=0)

    page: int = Field(ge=1)

    page_size: int = Field(
        ge=1,
        le=100,
    )

    total_pages: int = Field(ge=0)


# ==========================================
# MEDIA ACTION RESPONSE
# ==========================================

class MediaActionResponse(BaseModel):

    message: str

    media: MediaAdminResponse
