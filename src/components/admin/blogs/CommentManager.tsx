"use client";

import { useCallback, useEffect, useState } from "react";
import type { BlogComment, BlogCommentListResponse, BlogListResponse, CommentStatus } from "@/lib/cms/blog-types";
import { apiJson, formatAdminDate } from "@/lib/cms/blog-utils";

export default function CommentManager() {
  const [data, setData] = useState<BlogCommentListResponse | null>(null);
  const [articles, setArticles] = useState<BlogListResponse["items"]>([]);
  const [selected, setSelected] = useState<BlogComment | null>(null);
  const [status, setStatus] = useState("");
  const [article, setArticle] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    const query = new URLSearchParams({ page: String(page), page_size: "20" });
    if (status) query.set("moderation_status", status);
    if (article) query.set("blog_post_id", article);
    try {
      const [comments, posts] = await Promise.all([
        apiJson<BlogCommentListResponse>(await fetch(`/api/admin/blog-comments?${query}`, { cache: "no-store" }), "Unable to load comments."),
        apiJson<BlogListResponse>(await fetch("/api/admin/blogs?page=1&page_size=100&sort=title_asc", { cache: "no-store" }), "Unable to load articles."),
      ]);
      setData(comments); setArticles(posts.items);
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to load comments." }); }
    finally { setLoading(false); }
  }, [article, page, status]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  const moderate = async (comment: BlogComment, action: "approve" | "reject" | "spam") => {
    if (!window.confirm(`${action === "spam" ? "Mark" : action} this comment${action === "spam" ? " as spam" : ""}?`)) return;
    setBusy(true); setNotice(null);
    try {
      const result = await apiJson<{ comment: BlogComment }>(await fetch(`/api/admin/blog-comments/${comment.id}/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }), "Unable to moderate comment.");
      setSelected(result.comment); setNotice({ type: "success", text: `Comment marked as ${result.comment.moderation_status}.` }); await load();
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to moderate comment." }); }
    finally { setBusy(false); }
  };
  const articleTitle = (id: number) => articles.find((item) => item.id === id)?.title ?? `Article #${id}`;
  const statuses: CommentStatus[] = ["pending", "approved", "rejected", "spam"];
  return <div className="space-y-6"><div><h2 className="text-2xl font-semibold text-[#0B253B]">Comment moderation</h2><p className="mt-1 text-sm text-slate-500">Comments never publish automatically. Visitor emails are private administrative information.</p></div>
    {notice && <p role="alert" className={`rounded-xl p-4 text-sm ${notice.type === "success" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{notice.text}</p>}
    <section className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-5"><select value={article} onChange={(e) => { setArticle(e.target.value); setPage(1); }} className="min-w-64 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="">All articles</option>{articles.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="">All moderation states</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select><button type="button" onClick={() => { setArticle(""); setStatus(""); setPage(1); }} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Reset</button></section>
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]"><section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">{loading ? <p className="p-6 text-sm text-slate-500">Loading comments…</p> : !data?.items.length ? <p className="p-6 text-sm text-slate-500">No comments match these filters.</p> : <div className="divide-y divide-slate-200">{data.items.map((comment) => <article key={comment.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{comment.visitor_name}</p><p className="mt-1 text-xs text-slate-500">{articleTitle(comment.blog_post_id)} · {formatAdminDate(comment.created_at)}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize">{comment.moderation_status}</span></div><p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{comment.comment}</p><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => setSelected(comment)} className="rounded border border-slate-300 px-3 py-1.5 text-sm">View details</button>{comment.moderation_status !== "approved" && <button disabled={busy} onClick={() => void moderate(comment, "approve")} className="rounded border border-green-300 px-3 py-1.5 text-sm text-green-700">Approve</button>}{comment.moderation_status !== "rejected" && <button disabled={busy} onClick={() => void moderate(comment, "reject")} className="rounded border border-amber-300 px-3 py-1.5 text-sm text-amber-700">Reject</button>}{comment.moderation_status !== "spam" && <button disabled={busy} onClick={() => void moderate(comment, "spam")} className="rounded border border-red-300 px-3 py-1.5 text-sm text-red-700">Mark spam</button>}</div></article>)}</div>}{data && data.total_pages > 1 && <div className="flex items-center justify-between border-t border-slate-200 p-4 text-sm"><button disabled={page === 1} onClick={() => setPage((v) => v - 1)} className="rounded border border-slate-300 px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} of {data.total_pages}</span><button disabled={page === data.total_pages} onClick={() => setPage((v) => v + 1)} className="rounded border border-slate-300 px-3 py-2 disabled:opacity-40">Next</button></div>}</section>
      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5"><h3 className="text-lg font-semibold text-[#0B253B]">Comment details</h3>{selected ? <dl className="mt-4 space-y-4 text-sm"><div><dt className="font-medium text-slate-500">Article</dt><dd className="mt-1 text-slate-800">{articleTitle(selected.blog_post_id)}</dd></div><div><dt className="font-medium text-slate-500">Visitor</dt><dd className="mt-1 text-slate-800">{selected.visitor_name}</dd></div><div><dt className="font-medium text-slate-500">Private email</dt><dd className="mt-1 break-all text-slate-800">{selected.visitor_email}</dd></div>{selected.website_url && <div><dt className="font-medium text-slate-500">Website</dt><dd className="mt-1 break-all text-slate-800">{selected.website_url}</dd></div>}<div><dt className="font-medium text-slate-500">Comment</dt><dd className="mt-1 whitespace-pre-wrap leading-6 text-slate-800">{selected.comment}</dd></div></dl> : <p className="mt-3 text-sm text-slate-500">Select a comment to inspect it.</p>}</aside></div>
  </div>;
}
