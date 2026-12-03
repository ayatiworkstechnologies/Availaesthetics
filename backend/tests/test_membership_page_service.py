
import pytest

from app.schemas.membership_page import (
    MembershipPageContent,
    MembershipPageDraftUpdate,
    MembershipPagePublishRequest,
)

from app.services.membership_page_service import (
    MembershipConflictError,
    MembershipPublishValidationError,
    get_membership_admin,
    get_membership_published,
    save_membership_draft,
    publish_membership_draft,
    validate_membership_for_publication,
)


# ==========================================
# FAKE DATABASE SESSION
# ==========================================

class FakeResult:
    def __init__(self, page):
        self.page = page

    def scalar_one_or_none(self):
        return self.page


class FakeSession:
    """
    Lightweight service-test database.

    Tests the CMS workflow without modifying
    the real MariaDB database.
    """

    def __init__(self):
        self.page = None
        self.commits = 0
        self.rollbacks = 0

    def execute(self, statement):
        return FakeResult(self.page)

    def add(self, page):
        self.page = page

    def commit(self):
        self.commits += 1

    def refresh(self, page):
        pass

    def rollback(self):
        self.rollbacks += 1


@pytest.fixture
def db():
    return FakeSession()


# ==========================================
# VALID TEST CONTENT
# ==========================================

def make_valid_content():
    return MembershipPageContent.model_validate(
        {
            "hero": {
                "heading": "Membership Benefits",
                "desktopImageSrc": (
                    "/avail/membership/membership-hero.jpg"
                ),
                "mobileImageSrc": (
                    "/avail/membership/membership-hero-mobile.jpg"
                ),
                "imageAlt": "Membership hero image",
            },

            "plans": {
                "heading": "Membership Plans",
                "featuredPlanId": "longevity",
                "items": [
                    {
                        "id": "grand-opening",
                        "name": "Grand Opening",
                        "subtitle": "Getting Started",
                        "price": "$249",
                        "benefits": [
                            "Personalized consultation",
                        ],
                        "ctaLabel": "Get Started",
                        "ctaHref": (
                            "https://example.com/enroll/grand-opening"
                        ),
                    },
                    {
                        "id": "longevity",
                        "name": "Longevity",
                        "subtitle": "Ongoing Care",
                        "price": "$449",
                        "benefits": [
                            "Ongoing aesthetic care",
                        ],
                        "ctaLabel": "Get Started",
                        "ctaHref": (
                            "https://example.com/enroll/longevity"
                        ),
                    },
                    {
                        "id": "exclusive",
                        "name": "Exclusive",
                        "subtitle": "Premium Care",
                        "price": "$649",
                        "benefits": [
                            "Priority member benefits",
                        ],
                        "ctaLabel": "Get Started",
                        "ctaHref": (
                            "https://example.com/enroll/exclusive"
                        ),
                    },
                ],
            },

            "howItWorks": {
                "heading": "How It Works",
                "desktopImageSrc": (
                    "/avail/membership/how-it-works.jpg"
                ),
                "mobileImageSrc": (
                    "/avail/membership/how-it-works-mobile.jpg"
                ),
                "steps": [
                    {
                        "id": "step-1",
                        "title": "Join",
                        "description": "Enroll in a plan.",
                    },
                    {
                        "id": "step-2",
                        "title": "Consult",
                        "description": "Meet the team.",
                    },
                    {
                        "id": "step-3",
                        "title": "Plan",
                        "description": "Receive a treatment plan.",
                    },
                    {
                        "id": "step-4",
                        "title": "Maintain",
                        "description": "Continue ongoing care.",
                    },
                ],
            },

            "faq": {
                "heading": "Frequently Asked Questions",
                "items": [
                    {
                        "id": "faq-1",
                        "question": "How does membership work?",
                        "answer": (
                            "Choose a plan and follow the "
                            "approved enrolment process."
                        ),
                    }
                ],
            },

            "seo": {
                "title": "Membership | Avail Aesthetics MD",
                "description": (
                    "Explore membership options "
                    "at Avail Aesthetics MD."
                ),
                "socialImageSrc": (
                    "/avail/membership/membership-hero.jpg"
                ),
            },
        }
    )


# ==========================================
# TEST HELPERS
# ==========================================

def save_draft(db, content, version=0):
    return save_membership_draft(
        db,
        payload=MembershipPageDraftUpdate(
            expected_draft_version=version,
            content=content,
        ),
        admin_id=1,
    )


def publish_draft(db, version):
    return publish_membership_draft(
        db,
        payload=MembershipPagePublishRequest(
            expected_draft_version=version,
        ),
        admin_id=1,
    )


# ==========================================
# TEST 01 — EMPTY CMS
# ==========================================

def test_empty_membership_cms(db):
    result = get_membership_admin(db)

    assert result.scope == "global"
    assert result.draft_content is None
    assert result.published_content is None
    assert result.draft_version == 0
    assert result.published_version == 0


# ==========================================
# TEST 02 — SAVE FIRST DRAFT
# ==========================================

def test_save_membership_draft(db):
    content = make_valid_content()

    result = save_draft(
        db,
        content,
        version=0,
    )

    assert result.draft_version == 1
    assert result.published_version == 0

    assert result.draft_content is not None
    assert result.published_content is None

    assert db.commits == 1


# ==========================================
# TEST 03 — UPDATE EXISTING DRAFT
# ==========================================

def test_update_membership_draft(db):
    content = make_valid_content()

    save_draft(db, content, version=0)

    updated = content.model_copy(deep=True)
    updated.hero.heading = "Updated Membership"

    result = save_draft(
        db,
        updated,
        version=1,
    )

    assert result.draft_version == 2
    assert (
        result.draft_content.hero.heading
        == "Updated Membership"
    )

    assert result.published_content is None


# ==========================================
# TEST 04 — VERSION CONFLICT
# ==========================================

def test_draft_version_conflict(db):
    content = make_valid_content()

    save_draft(db, content, version=0)

    with pytest.raises(
        MembershipConflictError
    ):
        save_draft(
            db,
            content,
            version=0,
        )

    assert db.commits == 1
    assert db.rollbacks == 1


# ==========================================
# TEST 05 — PUBLISH WITHOUT DRAFT
# ==========================================

def test_cannot_publish_without_draft(db):
    with pytest.raises(
        MembershipPublishValidationError
    ):
        publish_draft(db, version=1)

    assert get_membership_published(db) is None


# ==========================================
# TEST 06 — PUBLICATION READINESS
# ==========================================

def test_membership_publication_readiness():
    content = make_valid_content()

    issues = validate_membership_for_publication(
        content
    )

    assert issues == []

    content.plans.items[0].ctaHref = None
    content.faq.items[0].answer = ""

    issues = validate_membership_for_publication(
        content
    )

    assert any(
        "Booking URL" in issue
        for issue in issues
    )

    assert any(
        "FAQ" in issue
        for issue in issues
    )


# ==========================================
# TEST 07 — SUCCESSFUL PUBLISH
# ==========================================

def test_publish_membership(db):
    content = make_valid_content()

    save_draft(db, content, version=0)

    result = publish_draft(
        db,
        version=1,
    )

    assert result.draft_version == 1
    assert result.published_version == 1
    assert result.published_content is not None

    public = get_membership_published(db)

    assert public is not None
    assert public.hero.heading == "Membership Benefits"


# ==========================================
# TEST 08 — DRAFT / PUBLIC ISOLATION
# ==========================================

def test_draft_does_not_change_published(db):
    original = make_valid_content()

    save_draft(db, original, version=0)
    publish_draft(db, version=1)

    updated = original.model_copy(deep=True)
    updated.hero.heading = "Unpublished New Heading"

    save_draft(
        db,
        updated,
        version=1,
    )

    admin = get_membership_admin(db)
    public = get_membership_published(db)

    assert admin.draft_version == 2
    assert admin.published_version == 1

    assert (
        admin.draft_content.hero.heading
        == "Unpublished New Heading"
    )

    assert public.hero.heading == "Membership Benefits"


# ==========================================
# TEST 09 — PUBLISH VERSION CONFLICT
# ==========================================

def test_publish_version_conflict(db):
    content = make_valid_content()

    save_draft(db, content, version=0)

    with pytest.raises(
        MembershipConflictError
    ):
        publish_draft(
            db,
            version=2,
        )


# ==========================================
# TEST 10 — PREVENT DUPLICATE PUBLISH
# ==========================================

def test_prevent_duplicate_publication(db):
    content = make_valid_content()

    save_draft(db, content, version=0)
    publish_draft(db, version=1)

    with pytest.raises(
        MembershipConflictError
    ):
        publish_draft(
            db,
            version=1,
        )
