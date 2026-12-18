"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import MediaField from "@/components/admin/media/MediaField";
import BlogRichTextEditor from "./BlogRichTextEditor";
import BlogSocialLinksEditor from "./BlogSocialLinksEditor";
import BlogStatus from "./BlogStatus";
import DeleteBlogDialog from "./DeleteBlogDialog";
import type {
  BlogAuthorListResponse, BlogCategoryListResponse, BlogPostAdminResponse,
  BlogPostContent, BlogStatus as Status,
} from "@/lib/cms/blog-types";
import { apiJson, EMPTY_BLOG_CONTENT, formatAdminDate, slugify } from "@/lib/cms/blog-utils";

const fieldClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0B253B] focus:outline-none";
const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
type RequiredField = "title" | "slug" | "category_id" | "author_id" | "short_description" | "cover_image" | "cover_image_alt";

export default function BlogEditor({ postId = null }: { postId?: number | null }) {
  const router = useRouter();
  const [content, setContent] = useState<BlogPostContent>(() => structuredClone(EMPTY_BLOG_CONTENT));
  const [record, setRecord] = useState<BlogPostAdminResponse | null>(null);
  const [categories, setCategories] = useState<BlogCategoryListResponse["items"]>([]);
  const [authors, setAuthors] = useState<BlogAuthorListResponse["items"]>([]);
  const [loading, setLoading] = useState(Boolean(postId));
  const [busy, setBusy] = useState<"save" | "publish" | "unpublish" | "archive" | "restore" | "delete" | null>(null);
  const [dirty, setDirty] = useState(false);
  const [slugEdited, setSlugEdited] = useState(Boolean(postId));
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RequiredField, string>>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const requests: [Promise<BlogCategoryListResponse>, Promise<BlogAuthorListResponse>, Promise<BlogPostAdminResponse> | null] = [
        fetch("/api/admin/blog-categories?include_inactive=true", { cache: "no-store" }).then((response) => apiJson(response, "Unable to load categories.")),
        fetch("/api/admin/blog-authors?include_inactive=true", { cache: "no-store" }).then((response) => apiJson(response, "Unable to load authors.")),
        postId ? fetch(`/api/admin/blogs/${postId}`, { cache: "no-store" }).then((response) => apiJson(response, "Unable to load article.")) : null,
      ];
      const [categoryData, authorData, post] = await Promise.all(requests);
      setCategories(categoryData.items); setAuthors(authorData.items);
      if (post) { setRecord(post); setContent({ ...post.draft_content, social_links: post.draft_content.social_links ?? [] }); }
      setDirty(false);
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to load editor." }); }
    finally { setLoading(false); }
  }, [postId]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const click = (event: MouseEvent) => {
      if (!dirty) return;
      const anchor = (event.target as Element | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (anchor && new URL(anchor.href).origin === window.location.origin && !window.confirm("Leave this editor and discard unsaved changes?")) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", beforeUnload); document.addEventListener("click", click, true);
    return () => { window.removeEventListener("beforeunload", beforeUnload); document.removeEventListener("click", click, true); };
  }, [dirty]);

  const update = (change: (current: BlogPostContent) => BlogPostContent) => { setContent(change); setDirty(true); setNotice(null); setFieldErrors({}); };
  const save = async () => {
    const errors: Partial<Record<RequiredField, string>> = {};
    if (!content.title.trim()) errors.title = "Enter an article title.";
    if (!content.slug.trim()) errors.slug = "Enter a URL slug.";
    if (!content.category_id) errors.category_id = "Select a category.";
    if (!content.author_id) errors.author_id = "Select an author.";
    if (!content.short_description.trim()) errors.short_description = "Enter a short description.";
    if (!content.cover_image) errors.cover_image = "Select a cover image.";
    if (!content.cover_image_alt.trim()) errors.cover_image_alt = "Enter cover image alt text.";
    const firstInvalid = (Object.keys(errors) as RequiredField[])[0];
    if (firstInvalid) {
      setFieldErrors(errors);
      setNotice({ type: "error", text: errors[firstInvalid] ?? "Please complete the required field before saving." });
      requestAnimationFrame(() => {
        const selectors: Record<RequiredField, string> = {
          title: 'input[maxlength="200"]', slug: 'input[pattern]', category_id: 'select',
          author_id: 'select:nth-of-type(2)', short_description: 'textarea[maxlength="500"]',
          cover_image: '[data-blog-cover-image]', cover_image_alt: 'input[maxlength="255"]',
        };
        const target = (firstInvalid === "author_id"
          ? document.querySelectorAll("select")[1]
          : document.querySelector(selectors[firstInvalid])) as HTMLElement | null;
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
        const focusTarget = (target?.matches("input, select, textarea, button") ? target : target?.querySelector("input, select, textarea, button")) as HTMLElement | null;
        focusTarget?.focus();
      });
      return null;
    }
    setBusy("save"); setNotice(null);
    try {
      const response = postId
        ? await fetch(`/api/admin/blogs/${postId}/draft`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected_draft_version: record?.draft_version, content }) })
        : await fetch("/api/admin/blogs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      const saved = await apiJson<BlogPostAdminResponse>(response, "Unable to save draft.");
      setRecord(saved); setContent(saved.draft_content); setDirty(false); setNotice({ type: "success", text: "Draft saved successfully." });
      if (!postId) router.replace(`/admin/blogs/${saved.id}/edit`);
      return saved;
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to save draft." }); return null; }
    finally { setBusy(null); }
  };
  const action = async (name: "publish" | "unpublish" | "archive" | "restore") => {
    if (!record) return;
    if (name === "publish" && dirty) { setNotice({ type: "error", text: "Save the draft before publishing." }); return; }
    if (!window.confirm(`${name[0].toUpperCase()}${name.slice(1)} this article?`)) return;
    setBusy(name); setNotice(null);
    try {
      const body = name === "publish" ? { expected_draft_version: record.draft_version } : {};
      const updated = await apiJson<BlogPostAdminResponse>(await fetch(`/api/admin/blogs/${record.id}/${name}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), `Unable to ${name} article.`);
      setRecord(updated); setContent(updated.draft_content); setDirty(false); setNotice({ type: "success", text: `Article ${name === "publish" ? "published" : `${name}d`} successfully.` });
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : `Unable to ${name} article.` }); }
    finally { setBusy(null); }
  };
  const deleteArticle = async () => {
    if (!record) return;
    setBusy("delete"); setDeleteError(null);
    try {
      await apiJson<void>(await fetch(`/api/admin/blogs/${record.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected_draft_version: record.draft_version }) }), "Unable to delete article.");
      setDirty(false); setDeleteOpen(false); router.replace("/admin/blogs"); router.refresh();
    } catch (error) { setDeleteError(error instanceof Error ? error.message : "Unable to delete article."); }
    finally { setBusy(null); }
  };
  if (loading) return <div className={cardClass}><p className="text-sm text-slate-500">Loading article editor…</p></div>;
  const status: Status = record?.status ?? "draft";
  const activeCategories = categories.filter((item) => item.is_active || item.id === content.category_id);
  const activeAuthors = authors.filter((item) => item.is_active || item.id === content.author_id);

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold text-[#0B253B]">{postId ? "Edit article" : "Create article"}</h2><p className="mt-1 text-sm text-slate-500">Draft changes do not affect the published article until you publish explicitly.</p></div><div className="flex flex-wrap gap-2">{record && <Link href={`/admin/blogs/${record.id}/preview`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium">Preview draft</Link>}<Link href="/admin/blogs" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium">All articles</Link></div></div>
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm"><BlogStatus status={status} /><span>Draft version: {record?.draft_version ?? 0}</span><span>Published version: {record?.published_version ?? 0}</span>{dirty && <span className="font-semibold text-amber-700">Unsaved changes</span>}<span className="text-slate-500">First published: {formatAdminDate(record?.first_published_at ?? null)}</span></div>
    {notice && <p role="alert" className={`rounded-xl border p-4 text-sm ${notice.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{notice.text}</p>}
    <section className={cardClass}><h3 className="text-xl font-semibold text-[#0B253B]">General information</h3><div className="mt-5 grid gap-5 md:grid-cols-2">
      <label className="text-sm font-medium text-slate-700 md:col-span-2">Article title<input required maxLength={200} value={content.title} onChange={(event) => { const title = event.target.value; update((current) => ({ ...current, title, slug: slugEdited ? current.slug : slugify(title) })); }} className={fieldClass} /></label>
      <label className="text-sm font-medium text-slate-700">Slug<input required maxLength={200} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={content.slug} onChange={(event) => { setSlugEdited(true); update((current) => ({ ...current, slug: event.target.value.toLowerCase() })); }} className={fieldClass} />{record?.published_content && <span className="mt-1 block text-xs text-amber-700">Published slugs are frozen until redirect support is added.</span>}</label>
      <label className="text-sm font-medium text-slate-700">Category<select required value={content.category_id || ""} onChange={(event) => update((current) => ({ ...current, category_id: Number(event.target.value) }))} className={fieldClass}><option value="">Select category</option>{activeCategories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.is_active ? "" : " (inactive)"}</option>)}</select></label>
      <label className="text-sm font-medium text-slate-700">Author<select required value={content.author_id || ""} onChange={(event) => update((current) => ({ ...current, author_id: Number(event.target.value) }))} className={fieldClass}><option value="">Select author</option>{activeAuthors.map((item) => <option key={item.id} value={item.id}>{item.name}{item.is_active ? "" : " (inactive)"}</option>)}</select></label>
      <label className="text-sm font-medium text-slate-700 md:col-span-2">Short description<textarea required maxLength={500} rows={4} value={content.short_description} onChange={(event) => update((current) => ({ ...current, short_description: event.target.value }))} className={fieldClass} /></label>
      <div className="md:col-span-2"><MediaField label="Cover image" value={content.cover_image || null} scope="global" onChange={(value, media) => update((current) => ({ ...current, cover_image: value ?? "", cover_image_alt: media?.alt_text || current.cover_image_alt }))} /></div>
      <label className="text-sm font-medium text-slate-700 md:col-span-2">Cover image alt text<input required maxLength={255} value={content.cover_image_alt} onChange={(event) => update((current) => ({ ...current, cover_image_alt: event.target.value }))} className={fieldClass} /></label>
    </div></section>
    <section className={cardClass}><h3 className="text-xl font-semibold text-[#0B253B]">Article content</h3><p className="mb-4 mt-1 text-sm text-slate-500">Supported content is limited to the backend-approved structured format.</p><BlogRichTextEditor value={content.article_content} onChange={(article_content) => update((current) => ({ ...current, article_content }))} /></section>
    <section className={cardClass}><h3 className="text-xl font-semibold text-[#0B253B]">Homepage and publishing settings</h3><div className="mt-5 grid gap-4 md:grid-cols-2">
      <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-sm"><input type="checkbox" checked={content.is_featured} onChange={(event) => update((current) => ({ ...current, is_featured: event.target.checked }))} /><span><strong className="block text-slate-800">Display Featured badge</strong><span className="text-slate-500">Independent from homepage visibility.</span></span></label>
      <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-sm"><input type="checkbox" checked={content.show_on_homepage} onChange={(event) => update((current) => ({ ...current, show_on_homepage: event.target.checked, homepage_sort_order: event.target.checked ? (current.homepage_sort_order ?? 0) : null }))} /><span><strong className="block text-slate-800">Show on Homepage</strong><span className="text-slate-500">Maximum three published articles.</span></span></label>
      {content.show_on_homepage && <label className="text-sm font-medium text-slate-700">Homepage display order<input type="number" min={0} max={10000} value={content.homepage_sort_order ?? 0} onChange={(event) => update((current) => ({ ...current, homepage_sort_order: Number(event.target.value) }))} className={fieldClass} /></label>}
      <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-sm"><input type="checkbox" checked={content.comments_enabled} onChange={(event) => update((current) => ({ ...current, comments_enabled: event.target.checked }))} /><span><strong className="block text-slate-800">Enable comments</strong><span className="text-slate-500">New comments remain pending moderation.</span></span></label>
    </div></section>
    <section className={cardClass}><h3 className="text-xl font-semibold text-[#0B253B]">SEO settings</h3><div className="mt-5 grid gap-5 md:grid-cols-2">
      <label className="text-sm font-medium text-slate-700 md:col-span-2">SEO title <span className="font-normal text-slate-400">(optional)</span><input maxLength={200} value={content.seo_title ?? ""} onChange={(event) => update((current) => ({ ...current, seo_title: event.target.value || null }))} className={fieldClass} /></label>
      <label className="text-sm font-medium text-slate-700 md:col-span-2">Meta description <span className="font-normal text-slate-400">(optional)</span><textarea maxLength={500} rows={3} value={content.meta_description ?? ""} onChange={(event) => update((current) => ({ ...current, meta_description: event.target.value || null }))} className={fieldClass} /></label>
      <label className="text-sm font-medium text-slate-700">Canonical URL<input maxLength={2000} placeholder="/blog/article-slug/" value={content.canonical_url ?? ""} onChange={(event) => update((current) => ({ ...current, canonical_url: event.target.value || null }))} className={fieldClass} /></label>
      <label className="text-sm font-medium text-slate-700">Original legacy URL<input maxLength={2000} value={content.original_legacy_url ?? ""} onChange={(event) => update((current) => ({ ...current, original_legacy_url: event.target.value || null }))} className={fieldClass} /></label>
      <div className="md:col-span-2"><MediaField label="Social sharing image" value={content.social_image} optional scope="global" onChange={(value) => update((current) => ({ ...current, social_image: value }))} /></div>
    </div></section>
    <BlogSocialLinksEditor value={content.social_links} onChange={(social_links) => update((current) => ({ ...current, social_links }))} />
    <section className={`${cardClass} flex flex-wrap items-center justify-between gap-4`}><div><h3 className="font-semibold text-[#0B253B]">Publishing controls</h3><p className="mt-1 text-sm text-slate-500">Save first, then explicitly publish.</p></div><div className="flex flex-wrap gap-2"><button type="button" disabled={Boolean(busy)} onClick={() => void save()} className="rounded-lg border border-[#0B253B] px-5 py-2.5 text-sm font-semibold text-[#0B253B] disabled:opacity-50">{busy === "save" ? "Saving…" : "Save draft"}</button>{record && record.status !== "archived" && <button type="button" disabled={Boolean(busy) || dirty} onClick={() => void action("publish")} className="rounded-lg bg-[#0B253B] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy === "publish" ? "Publishing…" : "Publish"}</button>}{record?.status === "published" && <button type="button" disabled={Boolean(busy)} onClick={() => void action("unpublish")} className="rounded-lg border border-blue-300 px-4 py-2.5 text-sm font-semibold text-blue-700">Unpublish</button>}{record && record.status !== "archived" && <button type="button" disabled={Boolean(busy)} onClick={() => void action("archive")} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Archive</button>}{record?.status === "archived" && <button type="button" disabled={Boolean(busy)} onClick={() => void action("restore")} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Restore</button>}</div></section>
    {record?.status === "published" && record.published_slug && <section className={`${cardClass} flex flex-wrap items-center justify-between gap-4`}><div><h3 className="font-semibold text-[#0B253B]">Published article</h3><p className="mt-1 text-sm text-slate-500">This opens the public snapshot, not the draft preview.</p></div><Link href={`/blog/${record.published_slug}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-cyan-300 px-4 py-2.5 text-sm font-semibold text-cyan-800">View published article</Link></section>}
    {record?.can_delete && <section className={`${cardClass} flex flex-wrap items-center justify-between gap-4 border-red-200`}><div><h3 className="font-semibold text-red-800">Delete article</h3><p className="mt-1 text-sm text-slate-500">Only never-published drafts can be permanently deleted.</p></div><button type="button" disabled={Boolean(busy) || dirty} onClick={() => { setDeleteError(null); setDeleteOpen(true); }} className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-50">Delete article</button></section>}
    <DeleteBlogDialog open={deleteOpen} title={record?.draft_content.title ?? ""} loading={busy === "delete"} error={deleteError} onCancel={() => { if (!busy) setDeleteOpen(false); }} onConfirm={() => void deleteArticle()} />
  </div>;
}
