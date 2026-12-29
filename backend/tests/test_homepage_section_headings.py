import unittest

from pydantic import ValidationError

from app.api.admin_homepage_categories import router as admin_categories
from app.api.public_homepage_categories import router as public_categories
from app.models.homepage_categories import HomepageCategories
from tests.test_admin_blogs import admin_api

from app.schemas.homepage_categories import HomepageCategoriesContent
from app.schemas.homepage_signature import HomepageSignatureContent


class HomepageSectionHeadingSchemaTests(unittest.TestCase):
    content_types = (
        (HomepageCategoriesContent, "Explore by Category"),
        (HomepageSignatureContent, "Signature Aesthetics"),
    )

    def test_legacy_content_uses_default_heading(self):
        for content_type, default_heading in self.content_types:
            with self.subTest(content_type=content_type.__name__):
                content = content_type.model_validate({"cards": []})

                self.assertEqual(content.heading, default_heading)

    def test_custom_heading_is_preserved_and_trimmed(self):
        for content_type, _ in self.content_types:
            with self.subTest(content_type=content_type.__name__):
                content = content_type.model_validate(
                    {"heading": "  Custom Section  ", "cards": []}
                )

                self.assertEqual(content.heading, "Custom Section")

    def test_image_alt_is_optional_in_legacy_snapshots(self):
        for content_type, _ in self.content_types:
            for alt in ({}, {"imageAlt": None}, {"imageAlt": ""}, {"imageAlt": "  "}):
                with self.subTest(content_type=content_type.__name__, alt=alt):
                    content = content_type.model_validate({
                        "cards": [{"id": "body", "title": "Body", "imageSrc": "/avail/body.png", **alt}],
                    })
                    self.assertEqual(content.cards[0].imageAlt, "")

    def test_invalid_heading_is_rejected(self):
        for content_type, _ in self.content_types:
            for heading in ("", "   ", "x" * 201):
                with self.subTest(
                    content_type=content_type.__name__,
                    heading=heading,
                ):
                    with self.assertRaises(ValidationError):
                        content_type.model_validate(
                            {"heading": heading, "cards": []}
                        )


def test_categories_save_and_publish_without_image_alt(admin_api):
    app, client, engine, *_ = admin_api
    HomepageCategories.__table__.create(engine)
    app.include_router(admin_categories, prefix="/api/v1")
    app.include_router(public_categories, prefix="/api/v1")
    admin = "/api/v1/admin/homepage/categories"
    public = "/api/v1/public/homepage/categories"
    origin = {"Origin": "http://localhost:3000"}
    card = {"id": "body", "title": "Body", "imageSrc": "/avail/body.png", "imageAlt": None}

    draft = client.put(f"{admin}/draft", headers=origin, json={
        "expected_draft_version": 0, "content": {"cards": [card]},
    })
    assert draft.status_code == 200, draft.text
    assert draft.json()["draft_content"]["cards"][0]["imageAlt"] == ""
    assert client.get(public).status_code == 404

    published = client.post(f"{admin}/publish", headers=origin, json={"expected_draft_version": 1})
    assert published.status_code == 200, published.text
    assert client.get(public).json()["cards"] == [{**card, "imageAlt": "", "href": None}]


if __name__ == "__main__":
    unittest.main()
