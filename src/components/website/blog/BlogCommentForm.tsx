"use client";

import { useState, type FormEvent } from "react";
import type { ApiErrorBody, BlogCommentSubmission } from "@/lib/cms/blog-types";
import { readApiError } from "@/lib/cms/blog-utils";

const fieldClass = "mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 focus:border-[#0B253B] focus:outline-none focus:ring-1 focus:ring-[#0B253B]";

export default function BlogCommentForm({ slug }: { slug: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<BlogCommentSubmission | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const website = String(data.get("website_url") ?? "").trim();
    setBusy(true); setError(null); setSuccess(null);
    try {
      const response = await fetch(`/api/blogs/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comment: String(data.get("comment") ?? "").trim(),
          visitor_name: String(data.get("visitor_name") ?? "").trim(),
          visitor_email: String(data.get("visitor_email") ?? "").trim(),
          website_url: website || null,
        }),
      });
      const body = await response.json().catch(() => null) as BlogCommentSubmission | ApiErrorBody | null;
      if (!response.ok) throw new Error(readApiError(body as ApiErrorBody | null, response.status === 429 ? "Too many comments. Please try again later." : "Unable to submit comment."));
      setSuccess(body as BlogCommentSubmission);
      form.reset();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to submit comment.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="mt-6 grid gap-5 sm:grid-cols-2">
    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Comment <span aria-hidden="true">*</span><textarea name="comment" required minLength={2} maxLength={5000} rows={7} disabled={busy} className={fieldClass} /></label>
    <label className="text-sm font-medium text-slate-700">Name <span aria-hidden="true">*</span><input name="visitor_name" required maxLength={100} autoComplete="name" disabled={busy} className={fieldClass} /></label>
    <label className="text-sm font-medium text-slate-700">Email <span aria-hidden="true">*</span><input name="visitor_email" type="email" required maxLength={254} autoComplete="email" disabled={busy} className={fieldClass} /></label>
    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Website <span className="font-normal text-slate-400">(optional)</span><input name="website_url" type="url" maxLength={500} placeholder="https://example.com" autoComplete="url" disabled={busy} className={fieldClass} /></label>
    <p className="text-sm leading-6 text-slate-500 sm:col-span-2">Please do not share medical information or other sensitive personal details in comments. Your email is used for moderation and is never displayed publicly.</p>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{error}</p>}
    {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 sm:col-span-2">{success.message} Your comment is awaiting moderation and will not appear immediately.</p>}
    <div className="sm:col-span-2"><button type="submit" disabled={busy} className="rounded-full bg-[#0B253B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#123D59] disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Posting…" : "Post Comment"}</button></div>
  </form>;
}
