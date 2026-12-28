import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { MessageCircle } from "lucide-react";

import BlogArticleNavigation from "@/components/website/blog/BlogArticleNavigation";
import BlogAuthorCard from "@/components/website/blog/BlogAuthorCard";
import BlogComments from "@/components/website/blog/BlogComments";
import BlogContentRenderer from "@/components/website/blog/BlogContentRenderer";
import BlogHero from "@/components/website/blog/BlogHero";
import BlogSidebar from "@/components/website/blog/BlogSidebar";
import BlogSocialShare from "@/components/website/blog/BlogSocialShare";
import { PublicSiteFooter as SiteFooter, PublicSiteHeader as SiteHeader } from "@/components/website/layout/PublicSiteNavigation";
import { BLOG_SITE_URL, canonicalBlogUrl, getPublicBlog, getPublicBlogComments, getPublicBlogSettings, getPublicBlogSidebar } from "@/lib/cms/public-blogs";

const loadArticle = cache(getPublicBlog);
const formatDate = (value: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value.endsWith("Z") ? value : `${value}Z`));

type BlogRouteParams = { slug: string; categorySlug?: string };

export async function generateMetadata({ params }: { params: Promise<BlogRouteParams> }): Promise<Metadata> {
  const { slug } = await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const article = await loadArticle(slug);
  if (!article) notFound();
  const canonical = canonicalBlogUrl(article.category.slug, article.slug, article.seo.canonical_url);
  const socialImage = article.seo.social_image ?? article.cover_image;
  return {
    metadataBase: new URL(BLOG_SITE_URL),
    title: article.seo.title,
    description: article.seo.description,
    alternates: { canonical },
    openGraph: { type: "article", url: canonical, title: article.seo.title, description: article.seo.description, publishedTime: article.published_at, modifiedTime: article.updated_at, authors: [article.author.name], images: [{ url: socialImage, alt: article.cover_image_alt }] },
  };
}

async function PublishedBlogArticle({ params }: { params: Promise<BlogRouteParams> }) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const article = await loadArticle(slug);
  if (!article) notFound();
  const [settings, sidebar, comments] = await Promise.all([getPublicBlogSettings(), getPublicBlogSidebar(), getPublicBlogComments(article.slug)]);
  const canonical = canonicalBlogUrl(article.category.slug, article.slug, article.seo.canonical_url);
  const socialImage = new URL(article.seo.social_image ?? article.cover_image, BLOG_SITE_URL).toString();
  const structuredData = JSON.stringify({
    "@context": "https://schema.org", "@type": "BlogPosting", headline: article.title,
    description: article.seo.description, image: [socialImage], datePublished: article.published_at,
    dateModified: article.updated_at, mainEntityOfPage: canonical,
    author: { "@type": "Person", name: article.author.name },
    publisher: { "@type": "Organization", name: "Avail Aesthetics MD", url: BLOG_SITE_URL },
  }).replaceAll("<", "\\u003c");

  return <>
    <BlogHero settings={settings} />
    <div className="bg-[#F5F6F5] py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid w-full max-w-[1500px] gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,3fr)_minmax(260px,1fr)] lg:px-16 xl:px-20">
        <article className="min-w-0 rounded-xl bg-white p-5 shadow-[0_8px_30px_rgba(11,37,59,0.06)] sm:p-8 lg:p-10">
          <header>
            <span className="inline-flex rounded-full bg-[#DDF1F1] px-3 py-1 text-xs font-semibold uppercase tracking-[0.09em] text-[#0B5963]">{article.category.name}</span>
            <h1 className="mt-5 font-serif text-[28px] font-semibold leading-[1.2] tracking-[-0.015em] text-[#0B253B] sm:text-[32px]">{article.title}</h1>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
              {article.author.profile_image && <div className="relative h-11 w-11 overflow-hidden rounded-full bg-[#EEF5F4]"><Image src={article.author.profile_image} alt={article.author.profile_image_alt ?? article.author.name} fill unoptimized sizes="44px" className="object-contain object-bottom" /></div>}
              <span>By <strong className="text-[#0B253B]">{article.author.name}</strong></span><time dateTime={article.published_at}>{formatDate(article.published_at)}</time><a href="#comments" aria-label={`${article.approved_comment_count} approved ${article.approved_comment_count === 1 ? "comment" : "comments"}. Jump to comments.`} className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-[#DDF1F1] hover:text-[#0B5963] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5963]"><MessageCircle aria-hidden="true" size={22} strokeWidth={1.8} /><span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-[#0757B9] px-1 text-center text-[11px] font-semibold leading-5 text-white">{article.approved_comment_count}</span></a>
            </div>
          </header>
          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-xl bg-slate-100"><Image src={article.cover_image} alt={article.cover_image_alt} fill unoptimized preload sizes="(max-width: 1023px) 100vw, 70vw" className="object-cover" /></div>
          <div className="mt-8"><BlogContentRenderer document={article.article_content} /></div>
          <BlogSocialShare url={canonical} title={article.title} image={socialImage} links={article.social_links ?? []} />
          <BlogArticleNavigation newer={article.next} older={article.previous} />
          <BlogAuthorCard author={article.author} />
          <BlogComments slug={article.slug} comments={comments} enabled={article.comments_enabled} />
        </article>
        <BlogSidebar categories={sidebar.categories} archives={sidebar.archives} />
      </div>
    </div>
    <script type="application/ld+json">{structuredData}</script>
  </>;
}

function LoadingArticle() { return <section role="status" aria-label="Loading article" className="min-h-[700px] animate-pulse bg-[#F3F5F4]"><span className="sr-only">Loading article…</span></section>; }

export default function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  return <div className="min-h-screen bg-white"><SiteHeader /><main id="main-content"><Suspense fallback={<LoadingArticle />}><PublishedBlogArticle params={params} /></Suspense></main><SiteFooter homeHref="/" /></div>;
}
