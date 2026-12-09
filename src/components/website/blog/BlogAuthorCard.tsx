import Image from "next/image";
import type { PublicBlogAuthor } from "@/lib/cms/blog-types";

export default function BlogAuthorCard({ author }: { author: PublicBlogAuthor }) {
  return <section aria-labelledby="written-by-heading" className="my-10 flex flex-col gap-5 rounded-xl bg-[#EEF5F4] p-6 sm:flex-row sm:items-center sm:p-8">
    {author.profile_image && <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full bg-white"><Image src={author.profile_image} alt={author.profile_image_alt ?? author.name} fill unoptimized sizes="112px" className="object-contain object-bottom" /></div>}
    <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0B5963]">Written By</p><h2 id="written-by-heading" className="mt-1 font-serif text-2xl font-normal text-[#0B253B]">{author.name}</h2>{author.designation && <p className="mt-1 text-sm font-medium text-slate-600">{author.designation}</p>}{author.biography && <p className="mt-3 leading-7 text-slate-700">{author.biography}</p>}</div>
  </section>;
}
