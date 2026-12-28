import { cache, Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TreatmentTemplate from "@/components/website/treatment/TreatmentTemplate";
import { PublicSiteFooter, PublicSiteHeader } from "@/components/website/layout/PublicSiteNavigation";
import { BLOG_SITE_URL } from "@/lib/cms/public-blogs";
import type { PublishedTreatmentContent } from "@/app/admin/treatments/treatment-types";
import { treatmentPublicEndpoint } from "@/lib/cms/public-treatments";

type Props = { params: Promise<{ mainCategorySlug: string; subcategorySlug: string; treatmentSlug: string }> };

const getTreatment = cache(async (main: string, subcategory: string, slug: string): Promise<PublishedTreatmentContent> => {
  const url = treatmentPublicEndpoint([main, subcategory, slug]);
  if (!url) notFound();
  const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000) });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Could not load the published treatment.");
  return response.json();
});

async function load(params: Props["params"]) {
  const { mainCategorySlug, subcategorySlug, treatmentSlug } = await params;
  return getTreatment(mainCategorySlug, subcategorySlug, treatmentSlug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [content, segments] = await Promise.all([load(params), params]);
  const { seo } = content;
  const title = seo.meta_title || content.name;
  const description = seo.meta_description || content.short_description || undefined;
  const path = `/${segments.mainCategorySlug}/${segments.subcategorySlug}/${content.slug}`;
  const url = new URL(path, BLOG_SITE_URL).href;
  return {
    title, description, alternates: { canonical: new URL(seo.canonical_url || url, BLOG_SITE_URL).href },
    robots: { index: seo.allow_indexing, follow: seo.allow_indexing },
    openGraph: {
      type: "website", url, title: seo.social_title || title, description: seo.social_description || description,
      images: seo.social_image_id ? [new URL(`/api/media/${seo.social_image_id}`, BLOG_SITE_URL).href] : undefined,
    },
  };
}

async function Content({ params }: Props) {
  return <TreatmentTemplate content={await load(params)} mode="published"
    header={<PublicSiteHeader />} footer={<PublicSiteFooter />} />;
}

export default function Page({ params }: Props) {
  return <Suspense fallback={<p role="status" className="p-6">Loading treatment…</p>}><Content params={params} /></Suspense>;
}
