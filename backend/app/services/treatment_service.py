from datetime import datetime, timezone

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, aliased

from app.models.media_asset import MediaAsset
from app.models.treatment import Treatment
from app.models.treatment_category import TreatmentCategory
from app.schemas.treatment import TreatmentContent


class TreatmentError(ValueError):
    def __init__(self, message: str, status: int = 409):
        super().__init__(message)
        self.status = status


IMAGE_FIELDS = {
    "hero": ("desktop_image_id", "mobile_image_id"),
    "overview": ("image_id",),
    "accordion": ("background_image_id",),
    "details": ("image_id",),
}

REQUIRED_FIELDS = {
    "hero": ("heading", "description", "desktop_image_id"),
    "overview": ("heading", "content", "image_id"),
    "accordion": ("background_image_id", "items"),
    "details": ("heading", "content", "image_id"),
    "getting_started": ("heading", "steps"),
    "faq": ("heading", "items"),
    "final_cta": ("heading", "description"),
}


def media_references(content: dict):
    for section, fields in IMAGE_FIELDS.items():
        for field in fields:
            media_id = content.get("sections", {}).get(section, {}).get(field)
            if media_id is not None:
                yield f"sections.{section}.{field}", media_id
    social_image = content.get("seo", {}).get("social_image_id")
    if social_image is not None:
        yield "seo.social_image_id", social_image


def _validate_media(db: Session, content: dict):
    ids = {media_id for _, media_id in media_references(content)}
    if not ids:
        return
    assets = db.scalars(select(MediaAsset).where(MediaAsset.id.in_(ids)).order_by(MediaAsset.id).with_for_update())
    valid = {asset.id for asset in assets if asset.scope == "global" and asset.status == "active"
             and asset.location_id is None and asset.mime_type in {"image/jpeg", "image/png", "image/webp"}}
    if missing := sorted(ids - valid):
        raise TreatmentError(f"Media must be active global JPEG, PNG, or WebP images. Invalid IDs: {missing}.", 422)


def _validate_category(db: Session, subcategory_id: int, *, publishing: bool):
    child = aliased(TreatmentCategory)
    root = aliased(TreatmentCategory)
    branch = db.execute(
        select(child, root).join(root, child.parent_id == root.id)
        .where(child.id == subcategory_id, root.parent_id.is_(None)).with_for_update()
    ).first()
    if branch is None:
        raise TreatmentError("Select a valid treatment subcategory.", 422)
    child_category, main_category = branch
    if publishing and not main_category.is_active:
        raise TreatmentError("Select an active main category before publishing.", 422)
    if publishing and not child_category.is_active:
        raise TreatmentError("Select an active subcategory before publishing.", 422)


def _has_text(document: dict | None) -> bool:
    if not document:
        return False
    return bool(document.get("text", "").strip()) or any(_has_text(node) for node in document.get("content", []))


def publication_content(content: TreatmentContent) -> dict:
    snapshot = content.model_dump(mode="json")
    sections = {key: value for key, value in snapshot["sections"].items() if value["enabled"]}
    if not sections:
        raise TreatmentError("Enable at least one section before publishing.", 422)
    issues = []

    def validate_cta(item: dict, prefix: str, label_key: str, destination_key: str):
        label = item[label_key]
        visible = item["show_cta"] if item["show_cta"] is not None else bool(label)
        if not visible:
            return
        if not label:
            issues.append(f"{prefix}.{label_key}")
        destination = item[destination_key]
        if not destination or not (destination.startswith("/") or destination.lower().startswith("https://")):
            issues.append(f"{prefix} navigation link (HTTPS URL or internal path)")

    for key, section in sections.items():
        for field in REQUIRED_FIELDS[key]:
            value = section.get(field)
            if not (_has_text(value) if isinstance(value, dict) else value):
                issues.append(f"{key}.{field}")
        if key == "getting_started":
            steps = [
                {"title": f"Step {index + 1}", "description": step, "display_order": index}
                if isinstance(step, str) else step
                for index, step in enumerate(section["steps"])
            ]
            for index, step in enumerate(steps, 1):
                if not step["title"] or not step["description"]:
                    issues.append(f"getting_started step {index}")
            section["steps"] = sorted(steps, key=lambda step: step["display_order"])
        if key in {"hero", "overview", "details", "final_cta"}:
            label_key = "button_label" if key == "final_cta" else "cta_label"
            destination_key = "button_destination" if key == "final_cta" else "cta_destination"
            validate_cta(section, key, label_key, destination_key)
        if key == "accordion" and len(section["items"]) != 4:
            issues.append("accordion requires exactly four panels")
        if key in {"accordion", "faq"}:
            section["items"].sort(key=lambda item: item["display_order"])
            for index, item in enumerate(section["items"], 1):
                valid = (item["title"] and _has_text(item["content"])) if key == "accordion" else (item["question"] and item["answer"])
                if not valid:
                    issues.append(f"{key} item {index}")
                if key == "accordion":
                    validate_cta(item, f"accordion item {index}", "cta_label", "cta_destination")
    if issues:
        raise TreatmentError("Complete the enabled section fields: " + ", ".join(issues) + ".", 422)
    snapshot["sections"] = sections
    snapshot["section_order"] = list(sections)
    return snapshot


def get_treatment(db: Session, treatment_id: int, *, lock: bool = False) -> Treatment:
    query = select(Treatment).where(Treatment.id == treatment_id, Treatment.deleted_at.is_(None))
    row = db.scalar(query.with_for_update() if lock else query)
    if row is None:
        raise TreatmentError("Treatment not found.", 404)
    return row


def _commit(db: Session, row: Treatment):
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise TreatmentError("A treatment with this slug already exists.") from error
    db.refresh(row)
    return row


def save_draft(db: Session, content: TreatmentContent, actor: int, treatment_id: int | None = None,
               expected_version: int | None = None):
    row = Treatment(created_by=actor) if treatment_id is None else get_treatment(db, treatment_id, lock=True)
    if treatment_id is not None:
        _check_version(row, expected_version)
        if row.status == "archived":
            raise TreatmentError("Restore the treatment before editing.")
        if row.published_version is not None and row.slug != content.slug:
            raise TreatmentError("The slug is locked after the first publication.")
        row.version += 1
    _validate_category(db, content.subcategory_id, publishing=False)
    snapshot = content.model_dump(mode="json")
    _validate_media(db, snapshot)
    row.slug = content.slug
    row.subcategory_id = content.subcategory_id
    row.draft_content = snapshot
    row.updated_by = actor
    db.add(row)
    return _commit(db, row)



def delete_treatment(db: Session, treatment_id: int, expected_version: int, actor: int):
    row = get_treatment(db, treatment_id, lock=True)
    _check_version(row, expected_version)
    if row.status == "published":
        raise TreatmentError("Unpublish this treatment before deleting it.")
    try:
        if row.published_version is not None or row.published_content is not None:
            row.deleted_at = datetime.now(timezone.utc).replace(tzinfo=None)
            row.status = "archived"
            row.updated_by = actor
            row.version += 1
        else:
            db.delete(row)
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise TreatmentError("This treatment is still referenced and cannot be deleted.") from error


def _check_version(row: Treatment, expected: int | None):
    if row.version != expected:
        raise TreatmentError("This treatment has changed. Reload it before trying again.")


def transition(db: Session, treatment_id: int, action: str, expected: int, actor: int):
    row = get_treatment(db, treatment_id, lock=True)
    _check_version(row, expected)
    if action == "publish":
        if row.status == "archived":
            raise TreatmentError("Restore the treatment before publishing.")
        content = TreatmentContent.model_validate(row.draft_content)
        _validate_category(db, content.subcategory_id, publishing=True)
        snapshot = publication_content(content)
        _validate_media(db, snapshot)
        row.published_content = snapshot
        row.published_subcategory_id = content.subcategory_id
        row.published_by = actor
        row.published_at = datetime.now(timezone.utc).replace(tzinfo=None)
        row.published_version = row.version
        row.status = "published"
    elif action == "unpublish" and row.status == "published":
        row.status = "unpublished"
    elif action == "archive" and row.status != "archived":
        row.status = "archived"
    elif action == "restore" and row.status == "archived":
        row.status = "unpublished" if row.published_version is not None else "draft"
    else:
        raise TreatmentError("This action is unavailable for the current treatment status.")
    row.version += 1
    row.updated_by = actor
    return _commit(db, row)


RESERVED_NAVIGATION_ROOTS = {"admin", "api", "avail", "_next", "blog", "about-us", "membership", "concerns", "locations", "dev"}


def _visible_treatment_query(child, root):
    return (
        select(Treatment).join(child, Treatment.published_subcategory_id == child.id)
        .join(root, child.parent_id == root.id)
        .where(Treatment.deleted_at.is_(None), Treatment.status == "published", Treatment.published_content.is_not(None),
               Treatment.published_content["is_active"].as_boolean().is_(True),
               child.is_active.is_(True), root.is_active.is_(True), root.parent_id.is_(None))
    )


def visible_treatments(main_slug: str | None = None, subcategory_slug: str | None = None):
    child = aliased(TreatmentCategory)
    root = aliased(TreatmentCategory)
    query = _visible_treatment_query(child, root)
    if main_slug is not None and subcategory_slug is not None:
        query = query.where(root.slug == main_slug, child.slug == subcategory_slug)
    return query


def catalogue_navigation(db: Session):
    child = aliased(TreatmentCategory)
    root = aliased(TreatmentCategory)
    name = Treatment.published_content["name"].as_string()
    rows = db.execute(
        _visible_treatment_query(child, root)
        .with_only_columns(root.id, root.slug, root.name, child.slug, child.name, Treatment.slug, name)
        .where(root.slug.not_in(RESERVED_NAVIGATION_ROOTS))
        .order_by(root.display_order, root.name_key, root.id, child.display_order, child.name_key, child.id,
                  Treatment.published_content["display_order"].as_integer(), func.lower(name), Treatment.id)
    )
    categories = {}
    for main_id, main_slug, main_name, child_slug, child_name, treatment_slug, treatment_name in rows:
        subcategories = categories.setdefault(main_slug, {"id": main_id, "label": main_name, "subcategories": {}})["subcategories"]
        items = subcategories.setdefault(child_slug, {"label": child_name, "treatments": []})["treatments"]
        items.append({"label": treatment_name, "href": f"/{main_slug}/{child_slug}/{treatment_slug}"})
    return [
        {"id": category["id"], "slug": slug, "label": category["label"], "subcategories": [
            {"slug": sub_slug, **subcategory} for sub_slug, subcategory in category["subcategories"].items()
        ]}
        for slug, category in categories.items()
    ]


def _paginate(db: Session, query, order, page: int, page_size: int):
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    items = db.scalars(query.order_by(*order, Treatment.id).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}


def list_admin(db: Session, search: str, main_id: int | None, subcategory_id: int | None,
               status: str | None, page: int, page_size: int, sort: str = "display_order"):
    query = select(Treatment).where(Treatment.deleted_at.is_(None))
    if search.strip():
        name = Treatment.draft_content["name"].as_string()
        term = search.strip().lower()
        query = query.where(or_(func.lower(name).contains(term, autoescape=True), Treatment.slug.contains(term, autoescape=True)))
    if main_id is not None:
        query = query.join(TreatmentCategory, Treatment.subcategory_id == TreatmentCategory.id).where(TreatmentCategory.parent_id == main_id)
    if subcategory_id is not None:
        query = query.where(Treatment.subcategory_id == subcategory_id)
    if status is not None:
        query = query.where(Treatment.status == status)
    order = {
        "display_order": Treatment.draft_content["display_order"].as_integer(),
        "name": func.lower(Treatment.draft_content["name"].as_string()),
        "updated": Treatment.updated_at.desc(),
    }
    return _paginate(db, query, (order[sort], Treatment.slug), page, page_size)


def with_rendered_image_alt(db: Session, content: dict) -> dict:
    sections = dict(content.get("sections", {}))
    missing = {
        key: section["image_id"]
        for key in ("overview", "details")
        if (section := sections.get(key))
        and section.get("enabled")
        and section.get("image_id")
        and not (section.get("image_alt") or "").strip()
    }
    if not missing:
        return content
    alternatives = dict(db.execute(
        select(MediaAsset.id, MediaAsset.alt_text).where(MediaAsset.id.in_(set(missing.values())))
    ).all())
    for key, media_id in missing.items():
        sections[key] = {**sections[key], "image_alt": (alternatives.get(media_id) or "").strip()}
    return {**content, "sections": sections}


def public_detail(db: Session, row: Treatment):
    snapshot = row.published_content
    media_ids = {media_id for _, media_id in media_references(snapshot)}
    allowed = set(db.scalars(select(MediaAsset.id).where(
        MediaAsset.id.in_(media_ids), MediaAsset.status == "active",
        MediaAsset.scope == "global", MediaAsset.location_id.is_(None),
        MediaAsset.mime_type.in_({"image/jpeg", "image/png", "image/webp"}),
    ))) if media_ids else set()
    sections = {key: dict(value) for key, value in snapshot["sections"].items() if value["enabled"]}
    seo = dict(snapshot["seo"])
    content = {**snapshot, "sections": sections, "seo": seo}
    for path, media_id in media_references(content):
        if media_id not in allowed:
            parent, field = path.rsplit(".", 1)
            (seo if parent == "seo" else sections[parent.split(".")[1]])[field] = None
    return {"short_description": "", **with_rendered_image_alt(db, content), "published_at": row.published_at}


def list_public(db: Session, page: int, page_size: int):
    result = _paginate(db, visible_treatments(), (Treatment.published_content["display_order"].as_integer(), Treatment.slug), page, page_size)
    result["items"] = [
        {
            **{key: row.published_content[key] for key in ("name", "slug", "subcategory_id", "display_order")},
            "short_description": row.published_content.get("short_description", ""),
        }
        for row in result["items"]
    ]
    return result
