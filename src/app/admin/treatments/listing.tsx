"use client";

import DeleteAction from "@/components/admin/DeleteAction";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiJson, formatAdminDate } from "@/lib/cms/blog-utils";
import { actionsFor, type Category, type Treatment, type TreatmentList } from "./treatment-types";

export const control = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50";
const url = "/api/admin/treatments";
const statFilters = [["Total", ""], ["Published", "published"], ["Draft", "draft"], ["Archived", "archived"]] as const;

export default function TreatmentListing({ categories }: { categories: Category[] }) {
  const [filters, setFilters] = useState({ search: "", main_id: "", subcategory_id: "", status: "", sort: "display_order" });
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<TreatmentList | null>(null);
  const [counts, setCounts] = useState<number[] | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<{ row: Treatment; action: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const locked = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(page), page_size: "20" });
    Object.entries(filters).forEach(([key, value]) => { if (value.trim()) query.set(key, value.trim()); });
    const timer = setTimeout(async () => {
      try {
        const data = await apiJson<TreatmentList>(await fetch(`${url}?${query}`, { signal: controller.signal }), "Could not load treatments.");
        if (!controller.signal.aborted) setResult(data);
      } catch (failure) {
        if (!controller.signal.aborted) setError((failure as Error).message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [filters, page, refresh]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const totals = await Promise.all(statFilters.map(async ([, status]) => {
          const query = new URLSearchParams({ page_size: "1", ...(status ? { status } : {}) });
          return (await apiJson<TreatmentList>(await fetch(`${url}?${query}`, { signal: controller.signal }), "Could not load totals.")).total;
        }));
        if (!controller.signal.aborted) setCounts(totals);
      } catch (failure) {
        if (!controller.signal.aborted) { setCounts(null); setError((failure as Error).message); }
      }
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [refresh]);

  function change(key: keyof typeof filters, value: string) {
    setError("");
    setLoading(true);
    setPage(1);
    setFilters({ ...filters, [key]: value, ...(key === "main_id" ? { subcategory_id: "" } : {}) });
  }

  async function confirm() {
    if (!confirmation || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    const { row, action } = confirmation;
    try {
      await apiJson(await fetch(`${url}/${row.id}/${action}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected_version: row.version }),
      }), `Could not ${action} treatment.`);
      dialog.current?.close();
      setLoading(true);
      setPage(1);
      setRefresh((n) => n + 1);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const names = new Map(categories.map((category) => [category.id, category]));
  const pageCount = Math.max(1, Math.ceil((result?.total ?? 0) / 20));
  return <>
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800">{notice}</p>}
    <Link href="/admin/dashboard" className="text-sm font-medium underline">Back to dashboard</Link>
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-3xl font-semibold">Treatment Management</h1><p className="mt-2 text-sm text-slate-600">Create, preview and publish global treatments.</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/admin/treatments/categories" className={control}>Manage Categories</Link><Link href="/admin/treatments/new" className="rounded-lg bg-[#0B253B] px-4 py-2 text-sm font-semibold text-white">Create Treatment</Link></div>
    </header>
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{statFilters.map(([label], index) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4"><dt className="text-sm text-slate-600">{label}</dt><dd className="text-2xl font-semibold">{counts?.[index] ?? "—"}</dd></div>)}</dl>
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-5">
      <label className="grid gap-1 text-sm">Search<input className={control} maxLength={150} value={filters.search} onChange={(e) => change("search", e.target.value)} /></label>
      <label className="grid gap-1 text-sm">Main category<select className={control} value={filters.main_id} onChange={(e) => change("main_id", e.target.value)}><option value="">All main categories</option>{categories.filter((item) => item.parent_id === null).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Subcategory<select className={control} value={filters.subcategory_id} onChange={(e) => change("subcategory_id", e.target.value)}><option value="">All subcategories</option>{categories.filter((item) => item.parent_id !== null && (!filters.main_id || item.parent_id === Number(filters.main_id))).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Publishing status<select className={control} value={filters.status} onChange={(e) => change("status", e.target.value)}><option value="">All statuses</option>{["draft", "published", "unpublished", "archived"].map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Sort by<select className={control} value={filters.sort} onChange={(e) => change("sort", e.target.value)}><option value="display_order">Display order</option><option value="name">Name</option><option value="updated">Last updated</option></select></label>
    </div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error} <button className="underline" onClick={() => { setError(""); setLoading(true); setRefresh((n) => n + 1); }}>Reload</button></p>}
    {loading ? <p role="status">Loading treatments…</p> : !result?.items.length ? <p className="rounded-xl bg-white p-5">No treatments match these filters.</p> :
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-slate-50"><tr>{["Treatment name", "Main category", "Subcategory", "Publishing status", "Last updated", "Actions"].map((label) => <th key={label} scope="col" className="px-3 py-3">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{result.items.map((row) => {
          const category = names.get(row.draft_content.subcategory_id);
          const published = row.published_content;
          const publishedCategory = names.get(published?.subcategory_id ?? 0);
          const publishedMain = names.get(publishedCategory?.parent_id ?? 0);
          const publishedHref = row.status === "published" && published?.is_active && publishedCategory?.is_active && publishedMain?.is_active
            ? `/${publishedMain.slug}/${publishedCategory.slug}/${published.slug}`
            : null;
          return <tr key={row.id}>
            <th scope="row" className="px-3 py-3 font-semibold">{row.draft_content.name}</th>
            <td className="px-3 py-3">{names.get(category?.parent_id ?? 0)?.name ?? "Unavailable"}</td>
            <td className="px-3 py-3">{category?.name ?? "Unavailable"}</td>
            <td className="px-3 py-3 capitalize">{row.status}</td>
            <td className="px-3 py-3">{formatAdminDate(row.updated_at)}</td>
            <td className="px-3 py-3"><div className="flex flex-wrap gap-2">
              {row.status !== "archived" && <Link className={control} href={`/admin/treatments/${row.id}/edit`}>Edit</Link>}
              {row.status !== "archived" && <Link className={control} href={`/admin/treatments/${row.id}/preview`} target="_blank" rel="noopener noreferrer" prefetch={false}>Preview</Link>}
              {publishedHref && <Link className={control} href={publishedHref} target="_blank" rel="noopener noreferrer" prefetch={false}>View Published</Link>}
              {actionsFor(row).map((action) => <button key={action} className={`${control} capitalize`} onClick={() => { setError(""); setConfirmation({ row, action }); dialog.current?.showModal(); }}>{action === "publish" && row.status === "published" ? "Publish Changes" : action}</button>)}
              {row.status !== "published" && <DeleteAction name={row.draft_content.name} endpoint={`${url}/${row.id}`}
                payload={{ expected_version: row.version }} disabled={busy}
                impact="The treatment will leave the catalogue. Previously published content is retained for history."
                onDeleted={() => { setNotice("Treatment deleted."); setPage(Math.min(page, Math.max(1, Math.ceil((result.total - 1) / 20)))); setRefresh(n => n + 1); }} />}
            </div></td>
          </tr>;
        })}</tbody>
      </table></div>}
    <nav aria-label="Treatment pages" className="flex flex-wrap items-center justify-between gap-3">
      <button className={control} disabled={loading || page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }}>Previous</button>
      <span className="text-sm">Page {page} of {pageCount}</span>
      <button className={control} disabled={loading || page >= pageCount} onClick={() => { setLoading(true); setPage(page + 1); }}>Next</button>
    </nav>
    <dialog ref={dialog} aria-labelledby="action-title" className="m-auto w-[min(92vw,28rem)] space-y-4 rounded-xl p-5 text-[#0B253B] backdrop:bg-black/50" onCancel={(event) => { if (busy) event.preventDefault(); }}>
      <h2 id="action-title" className="text-xl font-semibold"><span className="capitalize">{confirmation?.action}</span> {confirmation?.row.draft_content.name}?</h2>
      {confirmation?.action === "publish" && <p className="text-sm">This publishes the latest saved draft.</p>}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div className="flex justify-end gap-2"><button disabled={busy} className={control} onClick={() => dialog.current?.close()}>Cancel</button><button disabled={busy} className={control} onClick={() => void confirm()}>{busy ? "Working…" : "Confirm"}</button></div>
    </dialog>
  </>;
}
