from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.treatment_category import TreatmentCategory
from app.models.admin_user import AdminUser
from app.models.treatment import Treatment
from app.models.website_chrome import WebsiteChrome
from app.schemas.treatment_category import TreatmentCategoryInput


class CategoryError(ValueError):
    def __init__(self, message: str, status: int = 409):
        super().__init__(message)
        self.status = status


def get_category(db: Session, category_id: int) -> TreatmentCategory:
    category = db.get(TreatmentCategory, category_id)
    if category is None:
        raise CategoryError("Treatment category not found.", 404)
    return category


def delete_category(db: Session, category_id: int):
    row = db.scalar(select(TreatmentCategory).where(TreatmentCategory.id == category_id).with_for_update())
    if row is None:
        raise CategoryError("Treatment category not found.", 404)
    children = db.scalar(select(func.count(TreatmentCategory.id)).where(TreatmentCategory.parent_id == category_id))
    if children:
        raise CategoryError(f"This category contains {children} subcategory record(s). Move or remove them first.")
    treatments = db.scalar(select(func.count(Treatment.id)).where(or_(
        Treatment.subcategory_id == category_id, Treatment.published_subcategory_id == category_id,
    )))
    if treatments:
        raise CategoryError(f"This category is linked to {treatments} treatment record(s), including retained publications. Reassign eligible treatments before deleting the category.")
    header = db.scalar(select(WebsiteChrome).where(WebsiteChrome.section == "header"))
    if header and any(
        item.get("category_id") == category_id or (
            not item.get("category_id") and
            (item.get("category_slug") == row.slug or item["id"] in {"aesthetics", "wellness"} and item["id"] == row.slug)
        )
        for snapshot in (header.draft_content, header.published_content) for item in snapshot.get("navigation", [])
    ):
        raise CategoryError("This category is used in Header Management. Remove it from the draft and publish that change before deleting the category.")
    try:
        db.delete(row)
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise CategoryError("This category is still referenced and cannot be deleted.") from error


def list_categories(db: Session, search: str = "", active: bool | None = None, main_id: int | None = None):
    query = select(TreatmentCategory).order_by(
        TreatmentCategory.display_order, TreatmentCategory.name_key, TreatmentCategory.id
    )
    if search.strip():
        term = search.strip().casefold()
        query = query.where(or_(
            TreatmentCategory.name_key.contains(term, autoescape=True),
            TreatmentCategory.slug.contains(term, autoescape=True),
        ))
    if active is not None:
        query = query.where(TreatmentCategory.is_active == active)
    if main_id is not None:
        query = query.where(or_(TreatmentCategory.id == main_id, TreatmentCategory.parent_id == main_id))
    return list(db.scalars(query))


def save_category(db: Session, actor: int, payload: TreatmentCategoryInput | None = None,
                  category_id: int | None = None, active: bool | None = None):
    # Serialize hierarchy mutations so simultaneous moves cannot create a cycle.
    if db.get_bind().dialect.name != "sqlite":
        db.execute(select(AdminUser.id).where(AdminUser.role == "super_admin").order_by(AdminUser.id).limit(1).with_for_update())
    rows = list(db.scalars(select(TreatmentCategory).with_for_update()))
    by_id = {row.id: row for row in rows}
    category = by_id.get(category_id) if category_id is not None else TreatmentCategory(created_by=actor)
    if category is None:
        raise CategoryError("Treatment category not found.", 404)
    values = payload.model_dump() if payload is not None else {"is_active": active}
    parent_id = values.get("parent_id", category.parent_id)
    enabled = values["is_active"]
    if parent_id is not None:
        if category_id == parent_id:
            raise CategoryError("A category cannot be its own parent.")
        parent = by_id.get(parent_id)
        if parent is None or parent.parent_id is not None:
            raise CategoryError("Choose an existing main category as the parent.")
        if enabled and not parent.is_active:
            raise CategoryError("Activate the main category before activating its subcategory.")
        if category_id is not None and any(row.parent_id == category_id for row in rows):
            raise CategoryError("A main category with subcategories cannot become a subcategory.")

    if payload is not None:
        values["name_key"] = payload.name.casefold()
        values["parent_key"] = parent_id or 0
        others = [row for row in rows if row.id != category_id]
        if any(row.parent_id == parent_id and row.name_key == values["name_key"] for row in others):
            raise CategoryError("This name is already used at this level.")
        if any(row.slug == payload.slug for row in others):
            raise CategoryError("This slug is already in use.")

    for key, value in values.items():
        setattr(category, key, value)
    category.updated_by = actor
    db.add(category)
    if category_id is not None and not enabled:
        for child in rows:
            if child.parent_id != category_id or not child.is_active:
                continue
            child.is_active = False
            child.updated_by = actor
            child.updated_at = func.now()
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise CategoryError("A category with this name or slug already exists.") from error
    db.refresh(category)
    return category
