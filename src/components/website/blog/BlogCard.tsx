import Image from "next/image";
import Link from "next/link";
import type { PublicBlogCard as BlogCardData } from "@/lib/cms/blog-types";
import { publicBlogPath } from "@/lib/cms/public-blogs";

export default function BlogCard({ article }: { article: BlogCardData }) {
  return <article className="group flex h-full flex-col overflow-hidden rounded-xl bg-white shadow-[0_10px_30px_rgba(11,37,59,0.08)] ring-1 ring-[#0B253B]/5">
    <Link href={publicBlogPath(article.category.slug, article.slug)} className="relative block aspect-[16/10] overflow-hidden bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]">
      <Image src={article.cover_image} alt={article.cover_image_alt} fill unoptimized sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
      {article.is_featured && <span className="absolute left-4 top-4 rounded-full bg-[#0B253B] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-white">Featured</span>}
    </Link>
    <div className="flex flex-1 flex-col p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0B5963]">{article.category.name}</p>
      <h2 className="mt-3 font-serif text-[1.6rem] font-normal leading-tight text-[#0B253B]"><Link href={publicBlogPath(article.category.slug, article.slug)} className="hover:text-[#0B5963]">{article.title}</Link></h2>
      <p className="mt-4 line-clamp-4 text-[15px] leading-7 text-slate-600">{article.short_description}</p>
      <div className="mt-auto pt-6"><Link href={publicBlogPath(article.category.slug, article.slug)} className="inline-flex rounded-full border border-[#0B253B] px-5 py-2.5 text-sm font-semibold text-[#0B253B] transition-colors hover:bg-[#0B253B] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#0B253B]">Read More</Link></div>
    </div>
  </article>;
}
