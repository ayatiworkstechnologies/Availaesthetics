"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import DeleteBlogDialog from "@/components/admin/blogs/DeleteBlogDialog";
import BlogStatus from "@/components/admin/blogs/BlogStatus";
import type { BlogAuthorListResponse, BlogCategoryListResponse, BlogCommentListResponse, BlogListResponse, BlogPostAdminResponse, BlogPostSummary } from "@/lib/cms/blog-types";
import { apiJson, formatAdminDate } from "@/lib/cms/blog-utils";

type Filters = { search: string; category: string; author: string; status: string; featured: string; homepage: string; sort: string };
const INITIAL_FILTERS: Filters = { search: "", category: "", author: "", status: "", featured: "", homepage: "", sort: "updated_desc" };
const controlClass = "rounded-lg border border-slate-300 px-3 py-2.5 text-sm";

export default function BlogList() {
  const [data, setData] = useState<BlogListResponse | null>(null);
  const [categories, setCategories] = useState<BlogCategoryListResponse["items"]>([]);
  const [authors, setAuthors] = useState<BlogAuthorListResponse["items"]>([]);
  const [pendingComments, setPendingComments] = useState(0);
  const [homepageCount, setHomepageCount] = useState(0);
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS);
  const [applied, setApplied] = useState<Filters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPostSummary | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const query = new URLSearchParams({ page: String(page), page_size: "10", sort: applied.sort });
    if (applied.search) query.set("search", applied.search);
    if (applied.category) query.set("category_id", applied.category);
    if (applied.author) query.set("author_id", applied.author);
    if (applied.status) query.set("publication_status", applied.status);
    if (applied.featured) query.set("is_featured", applied.featured);
    if (applied.homepage) query.set("show_on_homepage", applied.homepage);
    try {
      const [blogs, categoryData, authorData, comments, homepage] = await Promise.all([
        apiJson<BlogListResponse>(await fetch(`/api/admin/blogs?${query}`, { cache: "no-store" }), "Unable to load articles."),
        apiJson<BlogCategoryListResponse>(await fetch("/api/admin/blog-categories?include_inactive=true", { cache: "no-store" }), "Unable to load categories."),
        apiJson<BlogAuthorListResponse>(await fetch("/api/admin/blog-authors?include_inactive=true", { cache: "no-store" }), "Unable to load authors."),
        apiJson<BlogCommentListResponse>(await fetch("/api/admin/blog-comments?page=1&page_size=1&moderation_status=pending", { cache: "no-store" }), "Unable to load comments."),
        apiJson<BlogListResponse>(await fetch("/api/admin/blogs?page=1&page_size=1&show_on_homepage=true", { cache: "no-store" }), "Unable to load homepage count."),
      ]);
      setData(blogs); setCategories(categoryData.items); setAuthors(authorData.items);
      setPendingComments(comments.total); setHomepageCount(homepage.total);
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to load Blogs CMS." });
    } finally { setLoading(false); }
  }, [applied, page]);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);

  async function mutate(post: BlogPostSummary, action: "publish" | "unpublish" | "archive" | "restore") {
    const labels = { publish: "Publish", unpublish: "Unpublish", archive: "Archive", restore: "Restore" };
    if (!window.confirm(`${labels[action]} “${post.title}”?`)) return;
    setBusyId(post.id); setNotice(null);
    try {
      const body = action === "publish" ? { expected_draft_version: post.draft_version } : {};
      await apiJson<BlogPostAdminResponse>(await fetch(`/api/admin/blogs/${post.id}/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), `Unable to ${action} article.`);
      setNotice({ type: "success", text: `Article ${action === "publish" ? "published" : `${action}d`} successfully.` });
      await load();
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? error.message : `Unable to ${action} article.` });
    } finally { setBusyId(null); }
  }

  async function deleteArticle() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id); setDeleteError(null); setNotice(null);
    try {
      await apiJson<void>(await fetch(`/api/admin/blogs/${deleteTarget.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected_draft_version: deleteTarget.draft_version }) }), "Unable to delete article.");
      setDeleteTarget(null); setNotice({ type: "success", text: "Article deleted." });
      if (data?.items.length === 1 && page > 1) { setPage(page - 1); return; }
      await load();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Unable to delete article.");
    } finally { setBusyId(null); }
  }

  const categoryName = (id: number) => categories.find((item) => item.id === id)?.name ?? `Category #${id}`;
  const authorName = (id: number) => authors.find((item) => item.id === id)?.name ?? `Author #${id}`;
  const counts = data?.counts ?? { total: 0, published: 0, draft: 0, archived: 0, unpublished: 0 };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-semibold text-[#0B253B]">Article management</h2><p className="mt-1 text-sm text-slate-500">Create drafts and explicitly publish approved articles.</p></div><Link href="/admin/blogs/new" className="rounded-lg bg-[#0B253B] px-5 py-3 text-sm font-semibold text-white">Create article</Link></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">{[["Total", counts.total], ["Published", counts.published], ["Draft", counts.draft], ["Archived", counts.archived], ["Homepage", homepageCount], ["Pending comments", pendingComments]].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-3xl font-semibold text-[#0B253B]">{value}</p></div>)}</section>
    {notice && <p role="alert" className={`rounded-xl border p-4 text-sm ${notice.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{notice.text}</p>}
    <form onSubmit={(event) => { event.preventDefault(); setPage(1); setApplied(filters); }} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <input type="search" aria-label="Search article title" placeholder="Search title" value={filters.search} onChange={(event) => setFilters((value) => ({ ...value, search: event.target.value }))} className={controlClass} />
      <select aria-label="Category" value={filters.category} onChange={(event) => setFilters((value) => ({ ...value, category: event.target.value }))} className={controlClass}><option value="">All categories</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <select aria-label="Author" value={filters.author} onChange={(event) => setFilters((value) => ({ ...value, author: event.target.value }))} className={controlClass}><option value="">All authors</option>{authors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <select aria-label="Status" value={filters.status} onChange={(event) => setFilters((value) => ({ ...value, status: event.target.value }))} className={controlClass}><option value="">All statuses</option>{["draft", "published", "unpublished", "archived"].map((status) => <option key={status} value={status}>{status}</option>)}</select>
      <select aria-label="Featured" value={filters.featured} onChange={(event) => setFilters((value) => ({ ...value, featured: event.target.value }))} className={controlClass}><option value="">Featured: all</option><option value="true">Featured</option><option value="false">Not featured</option></select>
      <select aria-label="Homepage visibility" value={filters.homepage} onChange={(event) => setFilters((value) => ({ ...value, homepage: event.target.value }))} className={controlClass}><option value="">Homepage: all</option><option value="true">Shown</option><option value="false">Hidden</option></select>
      <select aria-label="Sort articles" value={filters.sort} onChange={(event) => setFilters((value) => ({ ...value, sort: event.target.value }))} className={controlClass}><option value="updated_desc">Recently updated</option><option value="updated_asc">Oldest updated</option><option value="title_asc">Title A–Z</option><option value="title_desc">Title Z–A</option><option value="published_desc">Recently published</option></select>
      <div className="flex gap-2"><button className="rounded-lg bg-[#0B253B] px-4 py-2.5 text-sm font-semibold text-white">Apply</button><button type="button" onClick={() => { setFilters(INITIAL_FILTERS); setApplied(INITIAL_FILTERS); setPage(1); }} className={controlClass}>Reset</button></div>
    </div></form>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {loading ? <p className="p-8 text-sm text-slate-500">Loading articles…</p> : !data?.items.length ? <p className="p-8 text-sm text-slate-500">No articles match these filters.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[1100px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{["Article", "Category / Author", "Status", "Flags", "Published", "Updated", "Actions"].map((head) => <th key={head} className="px-4 py-3">{head}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">{data.items.map((post) => <tr key={post.id} className="align-top">
        <td className="px-4 py-4"><div className="flex min-w-72 gap-3"><div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100"><Image src={post.cover_image} alt="" fill unoptimized className="object-cover" /></div><div><p className="font-semibold text-slate-900">{post.title}</p><p className="mt-1 text-xs text-slate-500">/{post.slug}</p></div></div></td>
        <td className="px-4 py-4"><p>{categoryName(post.category_id)}</p><p className="mt-1 text-slate-500">{authorName(post.author_id)}</p></td><td className="px-4 py-4"><BlogStatus status={post.status} /></td><td className="px-4 py-4"><div className="flex flex-col gap-1 text-xs"><span>{post.is_featured ? "Featured badge" : "Not featured"}</span><span>{post.show_on_homepage ? "Homepage" : "Not on homepage"}</span></div></td><td className="px-4 py-4 text-slate-600">{formatAdminDate(post.published_at)}</td><td className="px-4 py-4 text-slate-600">{formatAdminDate(post.updated_at)}</td>
        <td className="px-4 py-4"><div className="flex max-w-xs flex-wrap gap-2"><Link href={`/admin/blogs/${post.id}/edit`} className="rounded border border-slate-300 px-2.5 py-1.5">Edit</Link><Link href={`/admin/blogs/${post.id}/preview`} className="rounded border border-slate-300 px-2.5 py-1.5">Preview draft</Link>{post.status === "published" && post.published_slug && <Link href={`/blog/${post.published_slug}`} target="_blank" rel="noopener noreferrer" className="rounded border border-cyan-300 px-2.5 py-1.5 text-cyan-800">View published</Link>}{post.status !== "archived" && <button disabled={busyId === post.id} onClick={() => void mutate(post, "publish")} className="rounded border border-green-300 px-2.5 py-1.5 text-green-700">Publish</button>}{post.status === "published" && <button disabled={busyId === post.id} onClick={() => void mutate(post, "unpublish")} className="rounded border border-blue-300 px-2.5 py-1.5 text-blue-700">Unpublish</button>}{post.status !== "archived" ? <button disabled={busyId === post.id} onClick={() => void mutate(post, "archive")} className="rounded border border-slate-300 px-2.5 py-1.5">Archive</button> : <button disabled={busyId === post.id} onClick={() => void mutate(post, "restore")} className="rounded border border-slate-300 px-2.5 py-1.5">Restore</button>}{post.can_delete && <button disabled={busyId === post.id} onClick={() => { setDeleteError(null); setDeleteTarget(post); }} className="rounded border border-red-300 px-2.5 py-1.5 text-red-700">Delete</button>}</div></td>
      </tr>)}</tbody></table></div>}
      {data && data.total_pages > 1 && <div className="flex items-center justify-between border-t border-slate-200 p-4 text-sm"><button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded border border-slate-300 px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} of {data.total_pages}</span><button disabled={page >= data.total_pages} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-300 px-3 py-2 disabled:opacity-40">Next</button></div>}
    </section>
    <DeleteBlogDialog open={Boolean(deleteTarget)} title={deleteTarget?.title ?? ""} loading={deleteTarget !== null && busyId === deleteTarget.id} error={deleteError} onCancel={() => { if (busyId === null) setDeleteTarget(null); }} onConfirm={() => void deleteArticle()} />
  </div>;
}
