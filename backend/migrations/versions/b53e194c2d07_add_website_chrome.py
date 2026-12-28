"""Add Main Website header, footer and shared social snapshots."""

import sqlalchemy as sa
from alembic import op

revision = "b53e194c2d07"
down_revision = "a329bd841a06"
branch_labels = None
depends_on = None


def links(entries):
    return [
        {"id": key, "label": label, "href": href, "visible": True, "order": index}
        for index, (key, label, href) in enumerate(entries)
    ]


DEFAULTS = {
    "header": {
        "logo": None, "logo_alt": "Avail Aesthetics MD", "logo_href": "/", "top_visible": True,
        "top_heading": "LOCATIONS:", "social_visible": True, "cta_visible": True, "cta_label": "Book Now",
        "navigation": links([
            ("aesthetics", "AESTHETICS", None), ("wellness", "WELLNESS", None), ("concerns", "CONCERNS", None),
            ("about", "ABOUT", "/about-us"), ("membership", "MEMBERSHIP", "/membership"),
            ("blogs", "BLOGS", "/blog"), ("locations", "LOCATIONS", None),
        ]),
    },
    "footer": {
        "logo": None, "logo_alt": "Avail Aesthetics MD",
        "description": "Physician developed concierge aesthetics and wellness with long-term health and vitality.",
        "copyright_visible": True, "copyright": "Copyright © {year} Avail Aesthetics MD – All rights reserved.",
        "credit_visible": True, "credit_label": "AYATIWORKS", "credit_href": "https://ayatiworks.com/",
        "columns": [
            {"id": "locations", "label": "LOCATIONS", "visible": True, "order": 0, "links": []},
            {"id": "company", "label": "COMPANY", "visible": True, "order": 1, "links": links([
                ("about", "About Us", None), ("contact", "Contact Us", None), ("staff", "Staff Login", "/admin/login"),
            ])},
            {"id": "find", "label": "FIND", "visible": True, "order": 2, "links": links([
                ("aesthetics", "Aesthetics", "/#explore-categories"), ("wellness", "Wellness", None),
                ("concerns", "Concerns", None), ("membership", "Membership", None),
                ("insights", "Aesthetic Insights", None), ("blogs", "Blogs", "/blog"),
            ])},
            {"id": "other", "label": "OTHER INFORMATION", "visible": True, "order": 3, "links": links([
                ("experience", "Help Us Enhance Your Experience", None),
                ("covid", "View our COVID-19 safety measures", None), ("privacy", "Privacy Policy", None),
                ("shipping", "Shipping Policy", None),
            ])},
        ],
    },
    "social": {"links": [
        {"platform": "facebook", "href": None, "visible": True},
        {"platform": "instagram", "href": None, "visible": True},
    ]},
}


def upgrade():
    table = op.create_table(
        "website_chrome",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("section", sa.String(16), nullable=False, unique=True),
        sa.Column("draft_content", sa.JSON(), nullable=False),
        sa.Column("published_content", sa.JSON(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("published_version", sa.Integer(), nullable=False),
        sa.Column("saved_at", sa.DateTime(), nullable=True),
        sa.Column("published_at", sa.DateTime(), nullable=True),
    )
    op.bulk_insert(table, [
        {"section": section, "draft_content": content, "published_content": content, "version": 1, "published_version": 1}
        for section, content in DEFAULTS.items()
    ])


def downgrade():
    op.drop_table("website_chrome")
