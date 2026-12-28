import Link from "next/link";
import { PublicSiteFooter as SiteFooter, PublicSiteHeader as SiteHeader } from "@/components/website/layout/PublicSiteNavigation";

export default function BlogNotFound() {
  return <div className="min-h-screen bg-white"><SiteHeader /><main id="main-content" className="flex min-h-[60vh] items-center justify-center bg-[#F5F6F5] px-5 py-20 text-center"><div><p className="text-sm font-semibold uppercase tracking-[0.12em] text-[#0B5963]">404</p><h1 className="mt-3 font-serif text-4xl font-normal text-[#0B253B]">Article not found</h1><p className="mx-auto mt-4 max-w-lg leading-7 text-slate-600">This article may be unavailable or no longer published.</p><Link href="/blog" className="mt-7 inline-flex rounded-full bg-[#0B253B] px-6 py-3 text-sm font-semibold text-white">View all blogs</Link></div></main><SiteFooter homeHref="/" /></div>;
}
