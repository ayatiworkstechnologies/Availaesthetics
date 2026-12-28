
from __future__ import annotations

from datetime import datetime
from typing import Literal
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


# ==========================================
# BASE CONFIGURATION
# ==========================================

class CmsSchema(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )


# ==========================================
# VALIDATION HELPERS
# ==========================================

def validate_image_path(
    value: str | None,
) -> str | None:
    if value is None:
        return None

    is_media_reference = (
        value.startswith("/api/media/")
        and value.removeprefix("/api/media/").isdigit()
        and not value.endswith("/0")
    )

    if (
        not value.startswith("/avail/")
        and not is_media_reference
    ) or (
        value.startswith("//")
        or ".." in value
        or "\\" in value
        or "?" in value
        or "#" in value
    ):
        raise ValueError(
            "Image must use a valid /avail/ or Media Library path."
        )

    return value


def validate_cta_url(
    value: str | None,
) -> str | None:
    if value is None:
        return None

    # Internal website route.
    if value.startswith("/"):
        if (
            value.startswith("//")
            or "\\" in value
            or any(
                segment in {".", ".."}
                for segment in value.split("/")
            )
        ):
            raise ValueError(
                "Invalid internal CTA URL."
            )

        return value

    # External booking / EMR link.
    try:
        parsed = urlsplit(value)

        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError(
                "External CTA URL must use HTTPS."
            )

        # Also validate the optional port.
        _ = parsed.port

    except ValueError as error:
        raise ValueError(
            "Invalid CTA URL."
        ) from error

    return value


# ==========================================
# HERO CONTENT
# ==========================================

class MembershipHeroContent(CmsSchema):
    heading: str = Field(
        min_length=1,
        max_length=200,
    )

    desktopImageSrc: str | None = None
    mobileImageSrc: str | None = None

    imageAlt: str = Field(
        min_length=1,
        max_length=250,
    )

    @field_validator(
        "desktopImageSrc",
        "mobileImageSrc",
    )
    @classmethod
    def check_images(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_image_path(value)


# ==========================================
# MEMBERSHIP PLAN
# ==========================================

class MembershipPlanContent(CmsSchema):
    id: str = Field(
        min_length=1,
        max_length=80,
        pattern=r"^[a-z0-9][a-z0-9-]*$",
    )

    name: str = Field(
        min_length=1,
        max_length=120,
    )

    subtitle: str = Field(
        min_length=1,
        max_length=250,
    )

    price: str = Field(
        min_length=1,
        max_length=40,
    )

    benefits: list[str] = Field(
        min_length=1,
        max_length=15,
    )

    ctaLabel: str = Field(
        min_length=1,
        max_length=80,
    )

    ctaHref: str | None = None

    @field_validator("benefits")
    @classmethod
    def check_benefits(
        cls,
        benefits: list[str],
    ) -> list[str]:
        if any(
            not benefit.strip()
            for benefit in benefits
        ):
            raise ValueError(
                "Membership benefits cannot be empty."
            )

        return benefits

    @field_validator("ctaHref")
    @classmethod
    def check_cta(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_cta_url(value)


# ==========================================
# MEMBERSHIP PLANS SECTION
# ==========================================

class MembershipPlansContent(CmsSchema):
    heading: str = Field(
        min_length=1,
        max_length=200,
    )

    featuredPlanId: str

    items: list[MembershipPlanContent] = Field(
        min_length=3,
        max_length=3,
    )

    @model_validator(mode="after")
    def validate_plans(
        self,
    ) -> MembershipPlansContent:
        ids = [
            plan.id
            for plan in self.items
        ]

        if len(ids) != len(set(ids)):
            raise ValueError(
                "Membership plan IDs must be unique."
            )

        if self.featuredPlanId not in ids:
            raise ValueError(
                "The featured plan must exist."
            )

        return self


# ==========================================
# HOW IT WORKS — INDIVIDUAL STEP
# ==========================================

class MembershipStepContent(CmsSchema):
    id: str = Field(
        min_length=1,
        max_length=80,
        pattern=r"^[a-z0-9][a-z0-9-]*$",
    )

    title: str = Field(
        min_length=1,
        max_length=200,
    )

    description: str = Field(
        min_length=1,
        max_length=1500,
    )


# ==========================================
# HOW IT WORKS SECTION
# ==========================================

class MembershipHowItWorksContent(CmsSchema):
    heading: str = Field(
        min_length=1,
        max_length=200,
    )

    desktopImageSrc: str | None = None
    mobileImageSrc: str | None = None

    steps: list[MembershipStepContent] = Field(
        min_length=4,
        max_length=4,
    )

    @field_validator(
        "desktopImageSrc",
        "mobileImageSrc",
    )
    @classmethod
    def check_images(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_image_path(value)

    @model_validator(mode="after")
    def check_step_ids(
        self,
    ) -> MembershipHowItWorksContent:
        ids = [
            step.id
            for step in self.steps
        ]

        if len(ids) != len(set(ids)):
            raise ValueError(
                "How It Works step IDs must be unique."
            )

        return self


# ==========================================
# FAQ ITEM
# ==========================================

class MembershipFaqItem(CmsSchema):
    id: str = Field(
        min_length=1,
        max_length=80,
        pattern=r"^[a-z0-9][a-z0-9-]*$",
    )

    question: str = Field(
        min_length=1,
        max_length=500,
    )

    # Drafts can contain unanswered FAQs.
    # Publishing will validate answers later.
    answer: str = Field(
        default="",
        max_length=3000,
    )


# ==========================================
# FAQ SECTION
# ==========================================

class MembershipFaqContent(CmsSchema):
    heading: str = Field(
        min_length=1,
        max_length=200,
    )

    items: list[MembershipFaqItem] = Field(
        min_length=1,
        max_length=20,
    )

    @model_validator(mode="after")
    def check_faq_ids(
        self,
    ) -> MembershipFaqContent:
        ids = [
            item.id
            for item in self.items
        ]

        if len(ids) != len(set(ids)):
            raise ValueError(
                "Membership FAQ IDs must be unique."
            )

        return self


# ==========================================
# SEO CONTENT
# ==========================================

class MembershipSeoContent(CmsSchema):
    title: str = Field(
        default="",
        max_length=200,
    )

    description: str = Field(
        default="",
        max_length=500,
    )

    socialImageSrc: str | None = None

    @field_validator("title", "description", mode="before")
    @classmethod
    def normalize_empty_seo_text(cls, value: object) -> object:
        return "" if value is None else value

    @field_validator("socialImageSrc")
    @classmethod
    def check_social_image(
        cls,
        value: str | None,
    ) -> str | None:
        return validate_image_path(value) if value and value.strip() else None


# ==========================================
# COMPLETE MEMBERSHIP PAGE CONTENT
# ==========================================

class MembershipPageContent(CmsSchema):
    hero: MembershipHeroContent

    plans: MembershipPlansContent

    howItWorks: MembershipHowItWorksContent

    faq: MembershipFaqContent

    seo: MembershipSeoContent = Field(default_factory=MembershipSeoContent)

    # Testimonials are NOT duplicated here.
    # They come from published Homepage CMS.


# ==========================================
# SAVE DRAFT REQUEST
# ==========================================

class MembershipPageDraftUpdate(CmsSchema):
    expected_draft_version: int = Field(
        ge=0,
    )

    content: MembershipPageContent


# ==========================================
# PUBLISH REQUEST
# ==========================================

class MembershipPagePublishRequest(CmsSchema):
    expected_draft_version: int = Field(
        ge=1,
    )


# ==========================================
# ADMIN API RESPONSE
# ==========================================

class MembershipPageAdminResponse(CmsSchema):
    scope: Literal["global"] = "global"

    draft_content: MembershipPageContent | None

    published_content: MembershipPageContent | None

    draft_version: int
    published_version: int

    updated_at: datetime | None = None
    published_at: datetime | None = None


# ==========================================
# PUBLIC API RESPONSE
# ==========================================

class MembershipPagePublicResponse(
    MembershipPageContent
):
    pass
