
import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";

import { PublicSiteFooter as SiteFooter, PublicSiteHeader as SiteHeader } from "@/components/website/layout/PublicSiteNavigation";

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
// DYNAMIC SEO FROM PUBLISHED CMS
// ==========================================

export async function generateMetadata():
  Promise<Metadata> {
  await io();

  const content =
    await getPublicMembershipPage();

  if (!content) {
    return {
      title: "Membership | Avail Aesthetics MD",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    metadataBase: new URL(
      "https://availaestheticsmd.com",
    ),

    title: content.seo.title || content.hero.heading,

    description: content.seo.description || content.howItWorks.steps.find(step => step.description.trim())?.description || undefined,

    alternates: {
      canonical: "/membership",
    },

    openGraph: {
      title: content.seo.title || content.hero.heading,

      description:
        content.seo.description || content.howItWorks.steps.find(step => step.description.trim())?.description || undefined,

      type: "website",

      url: "/membership",

      images: (content.seo.socialImageSrc || content.hero.desktopImageSrc)
        ? [
            {
              url: content.seo.socialImageSrc || content.hero.desktopImageSrc || "",
            },
          ]
        : [],
    },
  };
}

// ==========================================
// REUSE HOMEPAGE TESTIMONIALS CMS
// ==========================================

async function MembershipTestimonials() {
  const homepage = await getPublicHomepageData().catch((error: unknown) => {
    console.error("Membership testimonials unavailable:", error);
    return null;
  });
  const testimonials = homepage?.testimonials;
  if (!testimonials?.testimonials.length) return null;

  return <TestimonialsSection content={{ ...testimonials, heading: "Real Stories. Remarkable Results." }} />;
}

// ==========================================
// PUBLISHED MEMBERSHIP CONTENT
// ==========================================

async function PublishedMembershipContent() {
  const content =
    await getPublicMembershipPage();

  // Never display unpublished draft data.
  if (!content) {
    notFound();
  }

  return (
    <>
      {/* HERO */}
      <MembershipHero
        content={content.hero}
      />

      {/* PLANS */}
      <MembershipPlans
        content={content.plans}
      />

      {/* HOW IT WORKS */}
      <MembershipHowItWorks
        content={content.howItWorks}
      />

      {/* SHARED HOMEPAGE TESTIMONIALS */}
      <Suspense fallback={null}>
        <MembershipTestimonials />
      </Suspense>

      {/* FAQ */}
      <MembershipFaq
        content={content.faq}
      />
    </>
  );
}

// ==========================================
// LIVE MEMBERSHIP PAGE
// ==========================================

export default function MembershipPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main id="main-content">
        <Suspense
          fallback={
            <section
              aria-label="Loading membership"
              className="min-h-[500px] bg-white"
            />
          }
        >
          <PublishedMembershipContent />
        </Suspense>
      </main>

      <SiteFooter homeHref="/" />
    </div>
  );
}
