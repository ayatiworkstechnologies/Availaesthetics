from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class TreatmentCategoryInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=150)
    slug: str = Field(max_length=150, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    parent_id: int | None = Field(default=None, gt=0)
    description: str | None = Field(default=None, max_length=2000)
    display_order: int = Field(default=0, ge=0, le=10000)
    is_active: bool = True


class TreatmentCategoryResponse(TreatmentCategoryInput):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_by: int
    updated_by: int
    created_at: datetime
    updated_at: datetime


class TreatmentCategoryBranch(TreatmentCategoryResponse):
    children: list[TreatmentCategoryResponse]
