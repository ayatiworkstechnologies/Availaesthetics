from datetime import datetime
import re
from typing import Annotated, Any, Literal
from urllib.parse import unquote, urlsplit

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from app.schemas.blog import iter_article_media_paths, validate_canonical_url, validate_rich_text_document, validate_slug


def safe_destination(value: str) -> str:
    if any(char.isspace() for char in value) or re.search(r"%(?![0-9a-fA-F]{2})", value):
        raise ValueError("Use an HTTPS URL or an internal path starting with /.")
    decoded = value
    for _ in range(4):
        if "\\" in decoded or any(ord(char) < 32 or ord(char) == 127 for char in decoded):
            raise ValueError("CTA destination contains unsafe characters.")
        if decoded.startswith("#") and len(decoded) > 1:
            return value
        if not decoded.startswith("/"):
            if not decoded.lower().startswith("https://"):
                raise ValueError("Use an HTTPS URL or an internal path starting with /.")
            parsed = urlsplit(decoded)
            if any(char.isspace() for char in parsed.netloc) or parsed.port == 0:
                raise ValueError("Enter a valid HTTPS URL.")
        validate_canonical_url(decoded)
        next_value = unquote(decoded)
        if next_value == decoded:
            return value
        decoded = next_value
    raise ValueError("CTA destination contains excessive encoding.")


def safe_document(value: dict[str, Any]) -> dict[str, Any]:
    validate_rich_text_document(value)
    if any(True for _ in iter_article_media_paths(value)):
        raise ValueError("Use the section image field instead of inline images.")
    return value


Title = Annotated[str, Field(max_length=200)]
Copy = Annotated[str, Field(max_length=4000)]
MediaID = Annotated[int, Field(gt=0, le=2147483647)]
Order = Annotated[int, Field(ge=0, le=10000)]
Destination = Annotated[str, Field(max_length=2000), AfterValidator(safe_destination)]
RichText = Annotated[dict[str, Any], AfterValidator(safe_document)]
Status = Literal["draft", "published", "unpublished", "archived"]


class Schema(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Section(Schema):
    enabled: bool = False


class Hero(Section):
    show_cta: bool | None = None
    heading: Title | None = None
    description: Copy | None = None
    desktop_image_id: MediaID | None = None
    mobile_image_id: MediaID | None = None
    cta_label: Title | None = None
    cta_destination: Destination | None = None


class Editorial(Section):
    show_cta: bool | None = None
    cta_label: Title | None = None
    cta_destination: Destination | None = None
    heading: Title | None = None
    content: RichText | None = None
    image_id: MediaID | None = None
    image_alt: Annotated[str, Field(max_length=255)] | None = None


class AccordionItem(Schema):
    show_cta: bool | None = None
    cta_label: Title | None = None
    cta_destination: Destination | None = None
    title: Title = ""
    expanded_heading: Title | None = None
    content: RichText | None = None
    display_order: Order = 0


class Accordion(Section):
    background_image_id: MediaID | None = None
    items: list[AccordionItem] = Field(default_factory=list, max_length=20)


class GettingStartedStep(Schema):
    title: Title = ""
    description: Copy = ""
    display_order: Order = 0


class GettingStarted(Section):
    heading: Title | None = None
    content: Copy | None = None
    steps: list[GettingStartedStep | Title] = Field(default_factory=list, max_length=10)
    form_heading: Title | None = None
    form_text: Copy | None = None
    cta_label: Title | None = None


class FAQItem(Schema):
    question: Title = ""
    answer: Copy = ""
    display_order: Order = 0


class FAQ(Section):
    heading: Title | None = None
    items: list[FAQItem] = Field(default_factory=list, max_length=30)


class FinalCTA(Section):
    show_cta: bool | None = None
    heading: Title | None = None
    description: Copy | None = None
    button_label: Title | None = None
    button_destination: Destination | None = None


class Sections(Schema):
    hero: Hero = Field(default_factory=Hero)
    overview: Editorial = Field(default_factory=Editorial)
    accordion: Accordion = Field(default_factory=Accordion)
    details: Editorial = Field(default_factory=Editorial)
    getting_started: GettingStarted = Field(default_factory=GettingStarted)
    faq: FAQ = Field(default_factory=FAQ)
    final_cta: FinalCTA = Field(default_factory=FinalCTA)


class SEO(Schema):
    meta_title: Title | None = None
    meta_description: Annotated[str, Field(max_length=500)] | None = None
    canonical_url: Annotated[Destination, AfterValidator(validate_canonical_url)] | None = None
    social_title: Title | None = None
    social_description: Annotated[str, Field(max_length=500)] | None = None
    social_image_id: MediaID | None = None
    allow_indexing: bool = True


class TreatmentContent(Schema):
    name: Annotated[str, Field(min_length=1, max_length=150)]
    slug: Annotated[str, Field(max_length=150), AfterValidator(validate_slug)]
    subcategory_id: Annotated[int, Field(gt=0)]
    short_description: Annotated[str, Field(max_length=500)] = ""
    display_order: Order = 0
    is_active: bool = True
    sections: Sections = Field(default_factory=Sections)
    seo: SEO = Field(default_factory=SEO)


class CreateTreatment(Schema):
    content: TreatmentContent


class VersionRequest(Schema):
    expected_version: int = Field(ge=1)


class UpdateTreatment(CreateTreatment, VersionRequest):
    pass


class TreatmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: Status
    version: int
    published_version: int | None
    draft_content: TreatmentContent
    published_content: dict[str, Any] | None
    created_by: int
    updated_by: int
    published_by: int | None
    created_at: datetime
    updated_at: datetime
    published_at: datetime | None


class TreatmentList(BaseModel):
    items: list[TreatmentResponse]
    total: int
    page: int
    page_size: int
