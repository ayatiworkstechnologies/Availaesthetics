"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import BlogContentRenderer from "./BlogContentRenderer";
import type { BlogAuthorListResponse, BlogCategoryListResponse, BlogPostAdminResponse } from "@/lib/cms/blog-types";
import { apiJson } from "@/lib/cms/blog-utils";

export default function BlogPreview({ postId }: { postId: number }) {
  const [record, setRecord] = useState<BlogPostAdminResponse | null>(null);
  const [category, setCategory] = useState("");
  const [author, setAuthor] = useState<BlogAuthorListResponse["items"][number] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    void (async () => {
      try {
        const [post, categories, authors] = await Promise.all([
          apiJson<BlogPostAdminResponse>(await fetch(`/api/admin/blogs/${postId}/preview`, { cache: "no-store" }), "Unable to load draft preview."),
          apiJson<BlogCategoryListResponse>(await fetch("/api/admin/blog-categories?include_inactive=true", { cache: "no-store" }), "Unable to load categories."),
          apiJson<BlogAuthorListResponse>(await fetch("/api/admin/blog-authors?include_inactive=true", { cache: "no-store" }), "Unable to load authors."),
        ]);
        setRecord(post);
        setCategory(categories.items.find((item) => item.id === post.draft_content.category_id)?.name ?? "Uncategorized");
        setAuthor(authors.items.find((item) => item.id === post.draft_content.author_id) ?? null);
      } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load preview."); }
    })();
  }, [postId]);
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-5 text-red-700">{error}</p>;
  if (!record) return <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading draft preview…</p>;
  const content = record.draft_content;
  return <div className="mx-auto max-w-4xl">
    <div className="mb-5 flex items-center justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-amber-700">Authenticated draft preview · Not public</p><h2 className="mt-1 text-xl font-semibold text-[#0B253B]">{content.title}</h2></div><Link href={`/admin/blogs/${postId}/edit`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Back to editor</Link></div>
    <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-9">
      <span className="rounded-full bg-[#0B253B] px-3 py-1 text-xs font-semibold text-white">{category}</span>
      <h1 className="mt-5 text-4xl font-semibold leading-tight text-[#0B253B]">{content.title}</h1>
      <p className="mt-4 text-lg leading-8 text-slate-600">{content.short_description}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-slate-600">
        {author?.profile_image && <Image src={author.profile_image} alt={author.profile_image_alt ?? ""} width={42} height={42} unoptimized className="h-10 w-10 rounded-full object-cover" />}
        <span>{author?.name ?? "Unknown author"}{author?.designation ? ` · ${author.designation}` : ""}</span>
      </div>
      <div className="relative mt-7 aspect-[16/9] overflow-hidden rounded-xl bg-slate-100"><Image src={content.cover_image} alt={content.cover_image_alt} fill unoptimized className="object-cover" /></div>
      <div className="mt-8"><BlogContentRenderer document={content.article_content} /></div>
      {author && <aside className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-5"><h2 className="font-semibold text-[#0B253B]">About {author.name}</h2>{author.biography ? <p className="mt-2 leading-7 text-slate-600">{author.biography}</p> : <p className="mt-2 text-sm text-slate-500">No biography has been added.</p>}</aside>}
    </article>
  </div>;
}
