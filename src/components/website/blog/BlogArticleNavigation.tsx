import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { publicBlogPath } from "@/lib/cms/public-blogs";

type Adjacent = { slug: string; title: string; category_slug: string } | null;

function BlogGridIcon({ className = "" }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 28 28" fill="none" className={className}>
    <rect x="3" y="3" width="8" height="8" rx="1.3" stroke="currentColor" strokeWidth="1.8" />
    <rect x="17" y="3" width="8" height="8" rx="1.3" stroke="currentColor" strokeWidth="1.8" />
    <rect x="3" y="17" width="8" height="8" rx="1.3" stroke="currentColor" strokeWidth="1.8" />
    <rect x="17" y="17" width="8" height="8" rx="1.3" stroke="currentColor" strokeWidth="1.8" />
  </svg>;
}

const arrowClass = "blog-article-navigation-arrow grid shrink-0 place-items-center rounded-full border border-[#D5DADD] text-[#0B253B] transition-colors duration-200 group-hover:border-[#0B5963] group-hover:bg-[#0B5963] group-hover:text-white";

export default function BlogArticleNavigation({ newer, older }: { newer: Adjacent; older: Adjacent }) {
  return <nav aria-label="Article navigation" className="blog-article-navigation my-10">
    <div className="blog-article-navigation-grid">
      <div className="min-w-0">
        {newer && <Link href={publicBlogPath(newer.category_slug, newer.slug)} className="blog-article-navigation-link blog-article-navigation-link--newer group rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B5963]">
          <span className={arrowClass}><ChevronLeft size={25} strokeWidth={1.35} /></span>
          <span className="min-w-0 text-left"><span className="blog-article-navigation-label">Newer</span><span className="blog-article-navigation-title">{newer.title}</span></span>
        </Link>}
      </div>

      <Link href="/blog" aria-label="Back to all blogs" className="blog-article-navigation-center text-[#B9BBBD] transition-colors hover:text-[#0B5963] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#0B5963]">
        <BlogGridIcon className="h-7 w-7" />
      </Link>

      <div className="min-w-0">
        {older && <Link href={publicBlogPath(older.category_slug, older.slug)} className="blog-article-navigation-link blog-article-navigation-link--older group rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B5963]">
          <span className="blog-article-navigation-older-copy min-w-0"><span className="blog-article-navigation-label">Older</span><span className="blog-article-navigation-title">{older.title}</span></span>
          <span className={arrowClass}><ChevronRight size={25} strokeWidth={1.35} /></span>
        </Link>}
      </div>

      <Link href="/blog" className="blog-article-navigation-mobile-index text-sm font-semibold text-[#0B5963] underline underline-offset-4"><BlogGridIcon className="h-5 w-5" />All blogs</Link>
    </div>
  </nav>;
}
