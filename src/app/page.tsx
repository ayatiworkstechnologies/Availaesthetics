
import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";

import { PublicSiteFooter as SiteFooter, PublicSiteHeader as SiteHeader } from "@/components/website/layout/PublicSiteNavigation";

import HeroSection from "@/components/website/home/HeroSection";
import ExploreByCategory from "@/components/website/home/ExploreByCategory";
import SignatureAesthetics from "@/components/website/home/SignatureAesthetics";
import TestimonialsSection from "@/components/website/home/TestimonialsSection";
import WhyAvailSection from "@/components/website/home/WhyAvailSection";
import OurLocationsSection from "@/components/website/home/OurLocationsSection";
import FaqSection from "@/components/website/home/FaqSection";
import BlogsSection from "@/components/website/home/BlogsSection";

import {
  getPublicHomepageData,
} from "@/lib/cms/public-homepage";
import {
  getFeaturedPublicBlogs,
} from "@/lib/cms/public-blogs";

// =====================================
// PUBLISHED HOMEPAGE CMS SECTIONS
// =====================================

async function PublishedHomepageSections() {
  const {
    hero,
    categories,
    signature,
    testimonials,
    whyAvail,
    locations,
    faq,
  } = await getPublicHomepageData();

  return (
    <>
      {/* 1. PUBLISHED HERO */}
      {hero && (
        <HeroSection content={hero} />
      )}

      {/* 2. PUBLISHED EXPLORE BY CATEGORY */}
      {categories && (
        <ExploreByCategory
          content={categories}
        />
      )}

      {/* 3. PUBLISHED SIGNATURE AESTHETICS */}
      {signature && (
        <SignatureAesthetics
          content={signature}
        />
      )}

      {/* 4. PUBLISHED TESTIMONIALS */}
      {testimonials && (
        <TestimonialsSection
          key={JSON.stringify(testimonials)}
          content={testimonials}
        />
      )}

      {/* 5. PUBLISHED WHY AVAIL */}
      {whyAvail && (
        <WhyAvailSection
          content={whyAvail}
          consultationUrl={
            hero?.consultationUrl ?? null
          }
        />
      )}

      {/* 6. PUBLISHED OUR LOCATIONS */}
      {locations &&
        locations.locations.length > 0 && (
          <OurLocationsSection
            heading={locations.heading}
            description={locations.description}
            locations={locations.locations}
            defaultSelectedLocationId={
              locations.defaultSelectedLocationId
            }
          />
        )}

      {/* 7. PUBLISHED FAQ */}
      {faq && faq.faqs.length > 0 && (
        <FaqSection
          heading={faq.heading}
          faqs={faq.faqs}
        />
      )}
    </>
  );
}

// =====================================
// PUBLISHED HOMEPAGE BLOGS
// =====================================

async function PublishedHomepageBlogs() {
  let articles: Awaited<ReturnType<typeof getFeaturedPublicBlogs>>;

  try {
    articles = await getFeaturedPublicBlogs();
  } catch (error) {
    unstable_rethrow(error);
    console.error(
      "Homepage featured Blogs unavailable.",
      error,
    );
    return null;
  }

  if (articles.length === 0) return null;

  return (
    <BlogsSection
      blogs={articles.map((article, index) => ({
        id: article.slug,
        title: article.title,
        excerpt: article.short_description,
        imageSrc: article.cover_image,
        imageAlt: article.cover_image_alt,
        href: `/blog/${article.category.slug}/${article.slug}`,
        featured: article.is_featured,
        status: "published" as const,
        featuredOrder: index,
      }))}
    />
  );
}

// =====================================
// LOADING FALLBACK
// =====================================

function HomepageLoadingFallback() {
  return (
    <section
      role="status"
      aria-label="Loading homepage sections"
      className="min-h-[50vh] animate-pulse bg-[#0B253B]/5"
    >
      <span className="sr-only">
        Loading homepage...
      </span>
    </section>
  );
}

// =====================================
// PUBLIC HOMEPAGE
// =====================================

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main id="main-content">
        {/* 1–7. DYNAMIC PUBLISHED CMS SECTIONS */}
        <Suspense
          fallback={<HomepageLoadingFallback />}
        >
          <PublishedHomepageSections />
        </Suspense>

        {/* 8. PUBLISHED FEATURED BLOGS */}
        <Suspense fallback={null}>
          <PublishedHomepageBlogs />
        </Suspense>
      </main>

      <SiteFooter homeHref="/" />
    </div>
  );
}
