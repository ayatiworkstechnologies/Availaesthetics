
from fastapi import FastAPI

from app.api.locations import router as locations_router
from app.api.auth import router as auth_router
from app.api.admin_dashboard import router as admin_dashboard_router
from app.api.admin_locations import router as admin_locations_router
from app.api.admin_location_configurations import (
    router as admin_location_configurations_router,
)
from app.api.admin_location_operating_hours import (
    router as admin_operating_hours_router,
)
from app.api.admin_publishing_readiness import (
    router as publishing_readiness_router,
)
from app.api.admin_publication_history import (
    router as publication_history_router,
)
from app.api.public_published_locations import (
    router as public_published_locations_router,
)
from app.api import public_homepage
from app.api import admin_homepage
from app.api import (
    admin_homepage_categories,
    public_homepage_categories,
)
from app.api import (
    admin_homepage_signature,
    public_homepage_signature,
)
from app.api import (
    admin_homepage_testimonials,
    public_homepage_testimonials,
)
from app.api import (
    admin_homepage_why_avail,
    public_homepage_why_avail,
)
from app.api import admin_homepage_locations
from app.api import public_homepage_locations
from app.api import (
    admin_homepage_faq,
    public_homepage_faq,
)

from app.api import (
    admin_about_page,
    public_about_page,
)


from app.api import admin_membership_page
from app.api import public_membership_page

from app.api import admin_media
from app.api import public_media
from app.api import (
    admin_blog_authors,
    admin_blog_categories,
    admin_treatment_categories,
    treatments,
    website_chrome,
    admin_blog_comments,
    admin_blog_settings,
    admin_blogs,
    public_blogs,
)


app = FastAPI(
    title="Avail Aesthetics MD API",
    version="1.0.0",
)


@app.get("/", tags=["Health"])
def root():
    return {
        "status": "ok",
        "service": "Avail Aesthetics MD API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/api/v1/health",
    }


@app.get("/api/v1/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "message": "Avail Aesthetics backend is running",
    }


# Register API routers
app.include_router(locations_router)
app.include_router(auth_router)
app.include_router(admin_dashboard_router)
app.include_router(admin_locations_router)
app.include_router(admin_location_configurations_router)
app.include_router(admin_operating_hours_router)
app.include_router(publishing_readiness_router)
app.include_router(publication_history_router)
app.include_router(public_published_locations_router)
app.include_router(public_homepage.router)
app.include_router(admin_homepage.router)
app.include_router(
    admin_homepage_categories.router,
    prefix="/api/v1",
)

app.include_router(
    public_homepage_categories.router,
    prefix="/api/v1",
)
# =====================================
# SIGNATURE AESTHETICS CMS
# =====================================

app.include_router(
    admin_homepage_signature.router,
    prefix="/api/v1",
)

app.include_router(
    public_homepage_signature.router,
    prefix="/api/v1",
)

# =====================================
# TESTIMONIALS CMS
# =====================================

app.include_router(
    admin_homepage_testimonials.router,
    prefix="/api/v1",
)

app.include_router(
    public_homepage_testimonials.router,
    prefix="/api/v1",
)
# =====================================
# WHY AVAIL CMS
# =====================================

app.include_router(
    admin_homepage_why_avail.router,
    prefix="/api/v1",
)

app.include_router(
    public_homepage_why_avail.router,
    prefix="/api/v1",
)
# =====================================
# HOMEPAGE LOCATIONS CMS
# =====================================

app.include_router(
    admin_homepage_locations.router,
    prefix="/api/v1",
)
# =====================================
# PUBLIC HOMEPAGE LOCATIONS
# =====================================

app.include_router(
    public_homepage_locations.router,
    prefix="/api/v1",
)
# =====================================
# HOMEPAGE FAQ CMS ROUTES
# =====================================

app.include_router(
    admin_homepage_faq.router,
    prefix="/api/v1",
)

app.include_router(
    public_homepage_faq.router,
    prefix="/api/v1",
)


# =====================================
# ABOUT US CMS ROUTES
# =====================================

app.include_router(
    admin_about_page.router,
    prefix="/api/v1",
)

app.include_router(
    public_about_page.router,
    prefix="/api/v1",
)


# ==========================================
# MEMBERSHIP PAGE CMS
# ==========================================

app.include_router(
    admin_membership_page.router,
    prefix="/api/v1",
)

app.include_router(
    public_membership_page.router,
    prefix="/api/v1",
)
# ==========================================
# MEDIA LIBRARY CMS
# ==========================================

app.include_router(
    admin_media.router,
    prefix="/api/v1",
)

app.include_router(public_media.router)

# ==========================================
# BLOGS CMS
# ==========================================

app.include_router(admin_blog_categories.router, prefix="/api/v1")
app.include_router(admin_treatment_categories.router, prefix="/api/v1")
app.include_router(treatments.admin_router, prefix="/api/v1")
app.include_router(treatments.public_router, prefix="/api/v1")
app.include_router(website_chrome.admin_router, prefix="/api/v1")
app.include_router(website_chrome.public_router, prefix="/api/v1")
app.include_router(admin_blog_authors.router, prefix="/api/v1")
app.include_router(admin_blogs.router, prefix="/api/v1")
app.include_router(admin_blog_settings.router, prefix="/api/v1")
app.include_router(admin_blog_comments.router, prefix="/api/v1")
app.include_router(public_blogs.router, prefix="/api/v1")
