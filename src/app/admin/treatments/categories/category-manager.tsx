"use client";

import DeleteAction from "@/components/admin/DeleteAction";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { apiJson, slugify } from "@/lib/cms/blog-utils";

type Draft = { name: string; slug: string; parent_id: number | null; description: string | null; display_order: number; is_active: boolean };
type Category = Draft & { id: number };
const empty: Draft = { name: "", slug: "", parent_id: null, description: "", display_order: 0, is_active: true };
const endpoint = "/api/admin/treatment-categories";
const field = "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-teal-700";
const button = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50";

export default function CategoryManager() {
  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [main, setMain] = useState("");
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [child, setChild] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);
  const form = useRef<HTMLDialogElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<Category | null>(null);
  const locked = useRef(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      setRows(await apiJson<Category[]>(await fetch(endpoint, { signal, cache: "no-store" }), "Could not load treatment categories."));
    } catch (failure) {
      if (!signal?.aborted) setError((failure as Error).message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  const roots = rows.filter((row) => row.parent_id === null);
  const active = rows.filter((row) => row.is_active).length;
  const term = search.trim().toLowerCase();
  const matches = (row: Category) => (!status || row.is_active === (status === "active")) &&
    (!term || row.name.toLowerCase().includes(term) || row.slug.includes(term));
  const branches = roots.filter((root) => !main || root.id === Number(main)).map((root) => ({
    root, children: rows.filter((row) => row.parent_id === root.id && matches(row)),
  })).filter(({ root, children }) => matches(root) || children.length);

  function edit(row?: Category) {
    setError("");
    setEditing(row?.id ?? null);
    setChild(Boolean(row?.parent_id));
    setSlugEdited(Boolean(row));
    setDraft(row ? { name: row.name, slug: row.slug, parent_id: row.parent_id, description: row.description,
      display_order: row.display_order, is_active: row.is_active } : empty);
    form.current?.showModal();
  }

  async function mutate(path: string, method: "POST" | "PUT", payload: Draft | object, dialog: HTMLDialogElement | null) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await apiJson(await fetch(endpoint + path, {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      }), "Could not save the category.");
      dialog?.close();
      await load();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (child && !draft.parent_id) {
      setError("Select a main category.");
      return;
    }
    void mutate(editing ? `/${editing}` : "", editing ? "PUT" : "POST",
      { ...draft, parent_id: child ? draft.parent_id : null }, form.current);
  }

  function actions(row: Category) {
    return <div className="flex flex-wrap gap-2">
      <button type="button" className={button} onClick={() => edit(row)}>Edit</button>
      <button type="button" className={button} onClick={() => {
        setError("");
        setPending(row);
        confirmation.current?.showModal();
      }}>{row.is_active ? "Deactivate" : "Activate"}</button>
      <DeleteAction name={row.name} endpoint={`${endpoint}/${row.id}`} disabled={busy}
        impact="A category can be deleted once subcategories, treatments and header navigation no longer reference it."
        onDeleted={() => { setNotice("Category deleted."); void load(); }} />
    </div>;
  }

  return <section className="mt-5 space-y-5">
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800">{notice}</p>}
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-semibold">Treatment Categories</h1><p className="mt-2 text-sm text-slate-600">Manage main categories and subcategories for the treatment catalog.</p></div>
      <button type="button" disabled={loading} onClick={() => edit()} className="rounded-lg bg-[#0B253B] px-4 py-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-teal-700">Add category</button>
    </header>
    {!loading && <dl className="grid grid-cols-3 gap-2 sm:gap-4">{[["Total", rows.length], ["Active", active], ["Inactive", rows.length - active]].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4"><dt className="text-xs text-slate-600">{label}</dt><dd className="text-xl font-semibold">{value}</dd></div>)}</dl>}
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
      <label className="space-y-1 text-sm">Search<input className={field} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or slug" /></label>
      <label className="space-y-1 text-sm">Status<select className={field} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
      <label className="space-y-1 text-sm">Main category<select className={field} value={main} onChange={(e) => setMain(e.target.value)}><option value="">All main categories</option>{roots.map((root) => <option key={root.id} value={root.id}>{root.name}</option>)}</select></label>
    </div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error} <button className="underline" onClick={() => { setError(""); void load(); }}>Reload categories</button></p>}
    {loading && <p role="status">Loading categories…</p>}
    {!loading && !error && !branches.length && <p className="rounded-xl border bg-white p-5">{rows.length ? "No categories match these filters." : "No treatment categories yet. Add a main category to begin."}</p>}
    {branches.map(({ root, children }) => <article key={root.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 break-words"><h2 className="text-lg font-semibold">{root.name}</h2><p className="text-xs text-slate-600">{root.is_active ? "Active" : "Inactive"} · Order {root.display_order} · {root.slug}</p></div>
        {actions(root)}
      </div>
      {children.length > 0 && <details open={Boolean(term || status)} className="rounded-lg bg-[#F5F7F9] p-3">
        <summary className="cursor-pointer text-sm font-medium">{children.length} subcategories</summary>
        <ul className="mt-2 divide-y divide-slate-200">{children.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0 break-words"><p className="font-medium">{row.name}</p><p className="text-xs text-slate-600">{row.is_active ? "Active" : "Inactive"} · Order {row.display_order} · {row.slug}</p></div>{actions(row)}
        </li>)}</ul>
      </details>}
    </article>)}
    <dialog ref={form} className="m-auto max-h-[90dvh] w-[min(94vw,36rem)] overflow-auto rounded-xl bg-white p-5 text-[#0B253B] backdrop:bg-slate-950/50" aria-labelledby="treatment-form-title" onCancel={(event) => { if (busy) event.preventDefault(); }}>
      <form onSubmit={submit} className="space-y-3">
        <h2 id="treatment-form-title" className="text-xl font-semibold">{editing ? "Edit category" : "Add category"}</h2>
        <label className="block text-sm">Category name<input required maxLength={150} className={field} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value, slug: slugEdited ? draft.slug : slugify(e.target.value) })} /></label>
        <label className="block text-sm">Slug<input required maxLength={150} pattern="[a-z0-9]+(-[a-z0-9]+)*" className={field} value={draft.slug} onChange={(e) => { setSlugEdited(true); setDraft({ ...draft, slug: e.target.value }); }} /></label>
        <label className="block text-sm">Category type<select className={field} value={child ? "child" : "main"} onChange={(e) => setChild(e.target.value === "child")}><option value="main">Main category</option><option value="child">Subcategory</option></select></label>
        {child && <label className="block text-sm">Parent category<select required className={field} value={draft.parent_id ?? ""} onChange={(e) => setDraft({ ...draft, parent_id: Number(e.target.value) || null })}><option value="">Select a main category</option>{roots.filter((root) => root.id !== editing).map((root) => <option key={root.id} value={root.id}>{root.name}{root.is_active ? "" : " (inactive)"}</option>)}</select></label>}
        <label className="block text-sm">Description<textarea maxLength={2000} className={field} value={draft.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
        <label className="block text-sm">Display order<input required type="number" min={0} max={10000} className={field} value={draft.display_order} onChange={(e) => setDraft({ ...draft, display_order: Number(e.target.value) })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} /> Active</label>
        {editing !== null && !draft.is_active && <p className="text-sm text-slate-600">Saving a main category as inactive also deactivates its subcategories.</p>}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" disabled={busy} className={button} onClick={() => { setError(""); form.current?.close(); }}>Cancel</button><button disabled={busy} className={button}>{busy ? "Saving…" : "Save category"}</button></div>
      </form>
    </dialog>
    <dialog ref={confirmation} className="m-auto w-[min(94vw,28rem)] rounded-xl bg-white p-5 text-[#0B253B] backdrop:bg-slate-950/50" aria-labelledby="treatment-status-title" onCancel={(event) => { if (busy) event.preventDefault(); }}>
      {pending && <div className="space-y-4">
        <h2 id="treatment-status-title" className="text-xl font-semibold">{pending.is_active ? "Deactivate" : "Activate"} {pending.name}?</h2>
        {pending.is_active && pending.parent_id === null && <p className="text-sm">This also deactivates its subcategories.</p>}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2"><button disabled={busy} className={button} onClick={() => { setError(""); confirmation.current?.close(); }}>Cancel</button><button disabled={busy} className={button} onClick={() => void mutate(`/${pending.id}/${pending.is_active ? "deactivate" : "activate"}`, "POST", {}, confirmation.current)}>{busy ? "Saving…" : "Confirm"}</button></div>
      </div>}
    </dialog>
  </section>;
}
