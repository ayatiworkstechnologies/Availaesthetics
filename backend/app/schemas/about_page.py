
from datetime import datetime
from typing import Literal
from urllib.parse import urlparse

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


# =====================================
# SHARED CMS BASE
# =====================================

class AboutCmsBase(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
        validate_assignment=True,
    )


# =====================================
# LOCAL IMAGE PATH VALIDATOR
# =====================================

def validate_image_path(
    value: str | None,
) -> str | None:
    """
    Accept only local website image paths.

    Example:
        /avail/about/about-hero.jpg

    Do not accept:
        https://example.com/image.jpg
        //example.com/image.jpg
        javascript:...
    """

    if value is None:
        return None

    if not value:
        return None

    if (
        not value.startswith("/")
        or value.startswith("//")
        or "\\" in value
        or "?" in value
        or "#" in value
        or "%" in value
        or any(ord(char) < 32 for char in value)
        or any(
            segment in {".", ".."}
            for segment in value.split("/")
        )
    ):
        raise ValueError(
            "Image must use a safe local path "
            "beginning with /."
        )

    return value


# =====================================
# 1. HERO BANNER
# =====================================

class AboutHeroContent(AboutCmsBase):
    heading: str = Field(
        min_length=1,
        max_length=150,
    )

    imageSrc: str | None = Field(
        default=None,
        max_length=500,
    )

    imageAlt: str = Field(
        default="",
        max_length=250,
    )

    @field_validator("imageSrc")
    @classmethod
    def validate_hero_image(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_image_path(value)


# =====================================
# 2. OUR STORY
# =====================================

class AboutStoryContent(AboutCmsBase):
    heading: str = Field(
        min_length=1,
        max_length=150,
    )

    subtitle: str = Field(
        min_length=1,
        max_length=400,
    )

    # Client-approved three paragraphs.
    paragraphs: list[str] = Field(
        min_length=3,
        max_length=3,
    )

    imageSrc: str | None = Field(
        default=None,
        max_length=500,
    )

    imageAlt: str = Field(
        default="",
        max_length=250,
    )

    @field_validator("paragraphs")
    @classmethod
    def validate_story_paragraphs(
        cls,
        values: list[str],
    ) -> list[str]:
        for index, paragraph in enumerate(values):
            if not paragraph.strip():
                raise ValueError(
                    f"Story paragraph {index + 1} "
                    "cannot be empty."
                )

            if len(paragraph) > 3000:
                raise ValueError(
                    f"Story paragraph {index + 1} "
                    "cannot exceed 3000 characters."
                )

        return values

    @field_validator("imageSrc")
    @classmethod
    def validate_story_image(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_image_path(value)


# =====================================
# 3. OUR MISSION
# =====================================

class AboutMissionContent(AboutCmsBase):
    heading: str = Field(
        min_length=1,
        max_length=150,
    )

    paragraphs: list[str] = Field(
        min_length=2,
        max_length=2,
    )

    imageSrc: str | None = Field(
        default=None,
        max_length=500,
    )

    imageAlt: str = Field(
        default="",
        max_length=250,
    )

    @field_validator("paragraphs")
    @classmethod
    def validate_mission_paragraphs(
        cls,
        values: list[str],
    ) -> list[str]:
        for index, paragraph in enumerate(values):
            if not paragraph.strip():
                raise ValueError(
                    f"Mission paragraph {index + 1} "
                    "cannot be empty."
                )

            if len(paragraph) > 3000:
                raise ValueError(
                    f"Mission paragraph {index + 1} "
                    "cannot exceed 3000 characters."
                )

        return values

    @field_validator("imageSrc")
    @classmethod
    def validate_mission_image(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_image_path(value)


# =====================================
# 4. LOCATION AND GOOGLE MAP
# =====================================

class AboutLocationContent(AboutCmsBase):
    name: str = Field(
        min_length=1,
        max_length=150,
    )

    address: str = Field(
        min_length=1,
        max_length=1000,
    )

    mapEmbedUrl: str = Field(
        min_length=1,
        max_length=2000,
    )

    description: str = Field(
        min_length=1,
        max_length=2000,
    )

    @field_validator("mapEmbedUrl")
    @classmethod
    def validate_map_embed_url(
        cls,
        value: str,
    ) -> str:
        parsed = urlparse(value)

        if (
            parsed.scheme != "https"
            or parsed.hostname != "www.google.com"
            or parsed.port is not None
            or parsed.username is not None
            or parsed.password is not None
            or parsed.path.rstrip("/") != "/maps/embed"
            or not parsed.query
            or parsed.fragment
        ):
            raise ValueError(
                "Map URL must be a valid HTTPS Google Maps "
                "embed URL from www.google.com/maps/embed."
            )

        return value


# =====================================
# 5. SEO SETTINGS
# =====================================

class AboutSeoContent(AboutCmsBase):
    title: str = Field(
        min_length=1,
        max_length=200,
    )

    description: str = Field(
        min_length=1,
        max_length=500,
    )

    socialImageSrc: str | None = Field(
        default=None,
        max_length=500,
    )

    @field_validator("socialImageSrc")
    @classmethod
    def validate_social_image(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_image_path(value)


# =====================================
# 6. COMPLETE ABOUT US CONTENT
# =====================================

class AboutPageContent(AboutCmsBase):
    hero: AboutHeroContent

    story: AboutStoryContent

    mission: AboutMissionContent

    location: AboutLocationContent

    seo: AboutSeoContent

    @model_validator(mode="after")
    def validate_image_alt_text(self):
        """
        Require meaningful alt text
        whenever an image is configured.
        """

        image_sections = [
            ("Hero", self.hero),
            ("Story", self.story),
            ("Mission", self.mission),
        ]

        for name, section in image_sections:
            if (
                section.imageSrc
                and not section.imageAlt.strip()
            ):
                raise ValueError(
                    f"{name} image alt text is required."
                )

        return self


# =====================================
# 7. SAVE DRAFT REQUEST
# =====================================

class AboutPageDraftUpdate(AboutCmsBase):
    expected_draft_version: int = Field(
        ge=0,
    )

    content: AboutPageContent


# =====================================
# 8. PUBLISH REQUEST
# =====================================

class AboutPagePublishRequest(AboutCmsBase):
    expected_draft_version: int = Field(
        ge=1,
    )


# =====================================
# 9. SUPER ADMIN RESPONSE
# =====================================

class AboutPageAdminResponse(AboutCmsBase):
    scope: Literal["global"] = "global"

    draft_content: AboutPageContent | None = None

    published_content: AboutPageContent | None = None

    draft_version: int = 0

    published_version: int = 0

    updated_at: datetime | None = None

    published_at: datetime | None = None


# =====================================
# 10. PUBLIC ABOUT US RESPONSE
# =====================================

class AboutPagePublicResponse(AboutPageContent):
    """
    Return published About Us content only.

    Never expose:
    - Draft content
    - Administrator identifiers
    - Internal CMS version metadata

    Location address and map data come from
    the immutable published About Us snapshot.
    """

    pass
