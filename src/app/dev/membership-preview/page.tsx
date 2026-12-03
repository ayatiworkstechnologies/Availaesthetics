
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import SiteHeader from "@/components/website/layout/SiteHeader";
import SiteFooter from "@/components/website/layout/SiteFooter";

import TestimonialsSection from "@/components/website/home/TestimonialsSection";

import {
  getPublicHomepageData,
} from "@/lib/cms/public-homepage";

import {
  getPublicMembershipPage,
} from "@/lib/cms/public-membership";

import {
  MembershipHero,
  MembershipPlans,
  MembershipHowItWorks,
  MembershipFaq,
} from "@/components/website/membership/MembershipSections";

// ==========================================
// PREVIEW SEO — NO INDEXING
// ==========================================

export const metadata: Metadata = {
  title: "Membership Preview | Avail Aesthetics MD",
  robots: {
    index: false,
    follow: false,
  },
};

// ==========================================
// PUBLISHED HOMEPAGE TESTIMONIALS
// ==========================================

async function MembershipTestimonials() {
  try {
    const homepage =
      await getPublicHomepageData();

    const testimonials =
      homepage.testimonials;

    if (
      !testimonials ||
      testimonials.testimonials.length === 0
    ) {
      return null;
    }

    return (
      <TestimonialsSection
        content={{
          ...testimonials,

          heading:
            "Real Stories. Remarkable Results.",
        }}
      />
    );
  } catch (error) {
    console.error(
      "Unable to load published testimonials:",
      error,
    );

    return null;
  }
}

// ==========================================
// MEMBERSHIP CMS PREVIEW CONTENT
// ==========================================

async function MembershipPreviewContent() {
  // Retrieve only the published Membership CMS.
  // A 404 returns null when content has
  // not been published yet.

  const content =
    await getPublicMembershipPage();

  return (
    <>
      {/* ==================================
          SECTION 01 — HERO
      ================================== */}

      <MembershipHero
        content={content?.hero}
      />

      {/* ==================================
          SECTION 02 — MEMBERSHIP PLANS
      ================================== */}

      <MembershipPlans
        content={content?.plans}
      />

      {/* ==================================
          SECTION 03 — HOW IT WORKS
      ================================== */}

      <MembershipHowItWorks
        content={content?.howItWorks}
      />

      {/* ==================================
          SECTION 04 — TESTIMONIALS
          REUSE HOMEPAGE CMS
      ================================== */}

      <Suspense
        fallback={
          <section className="bg-white px-6 py-12 text-center text-sm text-slate-500">
            Loading testimonials...
          </section>
        }
      >
        <MembershipTestimonials />
      </Suspense>

      {/* ==================================
          SECTION 05 — FAQ
      ================================== */}

      <MembershipFaq
        content={content?.faq}
      />
    </>
  );
}

// ==========================================
// MEMBERSHIP PREVIEW PAGE
// DEVELOPMENT ONLY
// ==========================================

export default function MembershipPreviewPage() {
  // Prevent preview from being accessible
  // outside development.

  if (
    process.env.NODE_ENV !== "development"
  ) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-white">

      {/* WEBSITE HEADER */}
      <SiteHeader />

      {/* WEBSITE CONTENT */}
      <main id="main-content">
        <Suspense
          fallback={
            <section className="min-h-[500px] bg-white px-6 py-16 text-center text-sm text-slate-500">
              Loading membership preview...
            </section>
          }
        >
          <MembershipPreviewContent />
        </Suspense>
      </main>

      {/* WEBSITE FOOTER */}
      <SiteFooter homeHref="/" />

    </div>
  );
}
