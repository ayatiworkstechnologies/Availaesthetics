import type { Metadata } from "next";
import { io } from "next/cache";
import Image from "next/image";
import { notFound } from "next/navigation";

import { PublicSiteFooter as SiteFooter, PublicSiteHeader as SiteHeader } from "@/components/website/layout/PublicSiteNavigation";

// Published CMS content is intentionally resolved before rendering this page.
export const instant = false;

type AboutContent = {
  hero: { heading: string; imageSrc: string | null; imageAlt: string };
  story: {
    heading: string;
    subtitle: string;
    paragraphs: string[];
    imageSrc: string | null;
    imageAlt: string;
  };
  mission: {
    heading: string;
    paragraphs: string[];
    imageSrc: string | null;
    imageAlt: string;
  };
  location: {
    name: string;
    address: string;
    mapEmbedUrl: string;
    description: string;
  };
  seo: {
    title: string;
    description: string;
    socialImageSrc: string | null;
  };
};

function apiBaseUrl(): string {
  const value = process.env.API_BASE_URL;

  if (!value) {
    throw new Error("API_BASE_URL is not configured in .env.local");
  }

  return value.replace(/\/+$/, "");
}

async function getPublishedAboutPage(): Promise<AboutContent | null> {
  await io();

  const response = await fetch(
    `${apiBaseUrl()}/api/v1/public/about-page`,
    {
      headers: { Accept: "application/json" },
      cache: "no-store",
    },
  );

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error("Unable to load the published About Us page.");
  }

  return (await response.json()) as AboutContent;
}

function isApprovedMapEmbedUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.hostname === "www.google.com" &&
      url.port === "" &&
      url.pathname.replace(/\/+$/, "") === "/maps/embed" &&
      url.search.length > 1 &&
      url.hash === ""
    );
  } catch {
    return false;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  await io();

  const content = await getPublishedAboutPage();

  if (!content) {
    return { title: "About Us | Avail Aesthetics MD" };
  }

  return {
    title: content.seo.title || content.hero.heading,
    description: content.seo.description || content.story.subtitle || undefined,
    alternates: { canonical: "https://availaestheticsmd.com/about-us" },
    openGraph: {
      title: content.seo.title || content.hero.heading,
      description: content.seo.description || content.story.subtitle || undefined,
      images: (content.seo.socialImageSrc || content.hero.imageSrc)
        ? [new URL(content.seo.socialImageSrc || content.hero.imageSrc || "/", "https://availaestheticsmd.com").href]
        : undefined,
    },
  };
}

function AboutHero({ content }: { content: AboutContent["hero"] }) {
  return (
    <section
      aria-labelledby="about-hero-heading"
      className="relative isolate flex h-[290px] w-full items-center overflow-hidden bg-[#0B253B] sm:h-[370px] md:h-[430px] lg:h-[455px] xl:h-[500px]"
    >
      {content.imageSrc && (
        <Image
          src={content.imageSrc}
          alt={content.imageAlt}
          fill
          preload
          sizes="100vw"
          className="object-cover object-center"
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#0B253B]/40 via-[#0B253B]/15 to-transparent" />
      <div className="relative z-10 mx-auto w-full max-w-[1700px] px-5 sm:px-8 lg:px-20 xl:px-28">
        <h1 id="about-hero-heading" className="font-serif text-[clamp(2.7rem,4vw,3.5rem)] font-normal leading-[1.1] tracking-[-0.02em] text-white">
          {content.heading}
        </h1>
      </div>
    </section>
  );
}

function StorySection({ content }: { content: AboutContent["story"] }) {
  return (
    <section aria-labelledby="our-story-heading" className="w-full bg-white py-14 sm:py-16 lg:py-20 xl:py-24">
      <div className="mx-auto w-full max-w-[1700px] px-5 sm:px-8 lg:px-20 xl:px-28">
        <h2 id="our-story-heading" className="mb-9 text-center font-serif text-[clamp(2rem,3.5vw,3.2rem)] font-normal leading-tight text-[#0B253B] sm:mb-12 lg:mb-14">
          {content.heading}
        </h2>
        <div className="grid items-start gap-9 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.65fr)] md:gap-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)] lg:gap-12 xl:gap-14">
          <div className="relative h-[380px] overflow-hidden rounded-md bg-[#F3F3F1] sm:h-[480px] md:h-[540px] lg:h-[590px] xl:h-[650px]">
            {content.imageSrc && (
              <Image src={content.imageSrc} alt={content.imageAlt} fill sizes="(max-width: 767px) 100vw, 35vw" className="object-cover object-center" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="max-w-[1050px] font-serif text-[clamp(1.45rem,2.2vw,2.2rem)] font-normal uppercase leading-[1.4] tracking-[-0.012em] text-[#0B253B]">
              {content.subtitle}
            </h3>
            <div className="mt-6 space-y-5 font-sans text-[15px] leading-[1.85] text-[#535E70] sm:text-[17px] lg:mt-7 lg:space-y-6 lg:text-[18px] xl:text-[20px]">
              {content.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MissionSection({ content }: { content: AboutContent["mission"] }) {
  return (
    <section aria-labelledby="our-mission-heading" className="w-full bg-white py-14 sm:py-16 lg:py-20 xl:py-24">
      <div className="mx-auto grid w-full max-w-[1700px] items-center gap-12 px-5 sm:px-8 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] md:gap-10 lg:gap-16 lg:px-20 xl:gap-20 xl:px-28">
        <div className="min-w-0">
          <h2 id="our-mission-heading" className="font-serif text-[clamp(1.75rem,2.5vw,2.6rem)] font-normal uppercase leading-tight text-[#0B253B]">
            {content.heading}
          </h2>
          <div className="mt-7 space-y-6 font-sans text-[15px] leading-[1.9] text-[#535E70] sm:text-[17px] lg:text-[19px] xl:text-[20px]">
            {content.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>
        <div className="relative mx-auto h-[420px] w-full max-w-[480px] sm:h-[510px] md:h-[460px] lg:h-[560px] xl:h-[625px]">
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[78%] rounded-md bg-[#002B42]" />
          {content.imageSrc && (
            <Image src={content.imageSrc} alt={content.imageAlt} fill sizes="(max-width: 767px) 100vw, 40vw" className="object-contain object-bottom" />
          )}
        </div>
      </div>
    </section>
  );
}

function LocationSection({ content }: { content: AboutContent["location"] }) {
  return (
    <section aria-labelledby="about-location-heading" className="w-full bg-[#F5F2EF] py-14 sm:py-16 lg:py-20 xl:py-24">
      <div className="mx-auto grid w-full max-w-[1700px] items-center gap-10 px-5 sm:px-8 md:grid-cols-2 md:gap-12 lg:gap-20 lg:px-20 xl:gap-24 xl:px-28">
        <div className="min-w-0">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-[#0B253B]/65">
            {content.name}
          </p>
          <h2 id="about-location-heading" className="whitespace-pre-line font-serif text-[clamp(2rem,3.3vw,3.35rem)] font-normal leading-[1.13] tracking-[-0.02em] text-[#0B253B]">
            {content.address}
          </h2>
          <p className="mt-7 max-w-[580px] whitespace-pre-line font-sans text-[15px] leading-[1.85] text-[#0B253B] sm:text-[17px] lg:mt-8 lg:text-[19px]">
            {content.description}
          </p>
        </div>
        <div className="relative w-full overflow-hidden rounded-xl border border-[#E1E3E5] bg-[#E9ECEF] shadow-[0_12px_35px_rgba(11,37,59,0.08)]">
          <iframe
            src={content.mapEmbedUrl}
            title={`${content.name} Google Map`}
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="block h-[300px] w-full border-0 sm:h-[380px] md:h-[420px] lg:h-[450px] xl:h-[480px]"
          />
        </div>
      </div>
    </section>
  );
}

export default async function AboutUsPage() {
  const content = await getPublishedAboutPage();

  if (!content) notFound();

  if (!isApprovedMapEmbedUrl(content.location.mapEmbedUrl)) {
    throw new Error("Published About Us map URL is invalid.");
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main id="main-content">
        <AboutHero content={content.hero} />
        <StorySection content={content.story} />
        <MissionSection content={content.mission} />
        <LocationSection content={content.location} />
      </main>
      <SiteFooter homeHref="/" />
    </div>
  );
}
