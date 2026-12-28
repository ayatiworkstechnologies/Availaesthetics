import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import BlogCard from "@/components/website/blog/BlogCard";
import BlogHero from "@/components/website/blog/BlogHero";
import BlogPagination from "@/components/website/blog/BlogPagination";
import { PublicSiteFooter as SiteFooter, PublicSiteHeader as SiteHeader } from "@/components/website/layout/PublicSiteNavigation";
import { BLOG_SITE_URL, getPublicBlogs, getPublicBlogSettings } from "@/lib/cms/public-blogs";

type BlogSearchParams = Promise<{ page?: string | string[]; category?: string | string[]; archive?: string | string[] }>;
const single = (value: string | string[] | undefined) => typeof value === "string" ? value : undefined;

export async function generateMetadata(): Promise<Metadata> {
  await io();

  const settings = await getPublicBlogSettings();
  const title = settings?.seo_title ?? "Blogs | Avail Aesthetics MD";
  const description = settings?.meta_description ?? "Read published news and educational articles from Avail Aesthetics MD.";
  return {
    metadataBase: new URL(BLOG_SITE_URL), title, description,
    alternates: { canonical: "/blog" },
    openGraph: { type: "website", url: "/blog", title, description, images: settings?.social_image ? [{ url: settings.social_image }] : [] },
  };
}

async function BlogListingContent({ searchParams }: { searchParams: BlogSearchParams }) {
  const query = await searchParams;
  const rawPage = single(query.page);
  const page = rawPage && /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;
  const rawCategory = single(query.category);
  const category = rawCategory && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawCategory) ? rawCategory : undefined;
  const rawArchive = single(query.archive);
  const archive = rawArchive && /^20\d{2}-(?:0[1-9]|1[0-2])$/.test(rawArchive) ? rawArchive : undefined;
  const [settings, blogs] = await Promise.all([getPublicBlogSettings(), getPublicBlogs({ page, category, archive })]);

  return <>
    <BlogHero settings={settings} />
    <section aria-labelledby="blog-list-heading" className="bg-[#F6F7F6] py-14 sm:py-16 lg:py-20">
      <div className="mx-auto w-full max-w-[1500px] px-5 sm:px-8 lg:px-16 xl:px-20">
        <h2 id="blog-list-heading" className="sr-only">Published blog articles</h2>
        {blogs.items.length > 0 ? <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">{blogs.items.map((article) => <BlogCard key={article.slug} article={article} />)}</div> : <div className="rounded-xl bg-white p-10 text-center shadow-sm"><h2 className="font-serif text-3xl text-[#0B253B]">No articles found</h2><p className="mt-3 text-slate-600">There are no published articles for this selection.</p><Link href="/blog" className="mt-5 inline-flex rounded-full border border-[#0B253B] px-5 py-2.5 text-sm font-semibold text-[#0B253B]">View all blogs</Link></div>}
        <BlogPagination current={blogs.page} total={blogs.total_pages} category={category} archive={archive} />
      </div>
    </section>
  </>;
}

function LoadingBlogs() {
  return <section role="status" aria-label="Loading blogs" className="min-h-[650px] animate-pulse bg-[#F3F5F4]"><span className="sr-only">Loading blogs…</span></section>;
}

export default function BlogPage({ searchParams }: { searchParams: BlogSearchParams }) {
  return <div className="min-h-screen bg-white"><SiteHeader /><main id="main-content"><Suspense fallback={<LoadingBlogs />}><BlogListingContent searchParams={searchParams} /></Suspense></main><SiteFooter homeHref="/" /></div>;
}
