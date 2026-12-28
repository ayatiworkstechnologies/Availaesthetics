"use client";

import DeleteAction from "@/components/admin/DeleteAction";

import { useCallback, useEffect, useState } from "react";
import type { BlogCategory, BlogCategoryInput, BlogCategoryListResponse } from "@/lib/cms/blog-types";
import { apiJson, slugify } from "@/lib/cms/blog-utils";

const EMPTY: BlogCategoryInput = { name: "", slug: "", description: null, sort_order: 0, is_active: true };

export default function CategoryManager() {
  const [items, setItems] = useState<BlogCategory[]>([]);
  const [form, setForm] = useState<BlogCategoryInput>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiJson<BlogCategoryListResponse>(await fetch("/api/admin/blog-categories?include_inactive=true", { cache: "no-store" }), "Unable to load categories.");
      setItems(data.items);
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to load categories." }); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setNotice(null);
    try {
      const url = editingId ? `/api/admin/blog-categories/${editingId}` : "/api/admin/blog-categories";
      const response = await fetch(url, { method: editingId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      await apiJson<BlogCategory>(response, "Unable to save category.");
      setNotice({ type: "success", text: editingId ? "Category updated." : "Category created." });
      setEditingId(null); setForm(EMPTY); setSlugEdited(false); await load();
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to save category." }); }
    finally { setBusy(false); }
  };

  const edit = (item: BlogCategory) => {
    setEditingId(item.id); setSlugEdited(true);
    setForm({ name: item.name, slug: item.slug, description: item.description, sort_order: item.sort_order, is_active: item.is_active });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const toggle = async (item: BlogCategory) => {
    if (!window.confirm(`${item.is_active ? "Deactivate" : "Activate"} ${item.name}?`)) return;
    setBusy(true);
    try {
      await apiJson<BlogCategory>(await fetch(`/api/admin/blog-categories/${item.id}/${item.is_active ? "deactivate" : "activate"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }), "Unable to update category status.");
      await load();
    } catch (error) { setNotice({ type: "error", text: error instanceof Error ? error.message : "Unable to update category." }); }
    finally { setBusy(false); }
  };

  return <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
    <form onSubmit={submit} className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-semibold text-[#0B253B]">{editingId ? "Edit category" : "Create category"}</h2>
      {notice && <p role="alert" className={`mt-4 rounded-lg p-3 text-sm ${notice.type === "success" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{notice.text}</p>}
      <div className="mt-5 space-y-4">
        <label className="block text-sm font-medium text-slate-700">Name<input required maxLength={100} value={form.name} onChange={(event) => { const name = event.target.value; setForm((current) => ({ ...current, name, slug: slugEdited ? current.slug : slugify(name) })); }} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <label className="block text-sm font-medium text-slate-700">Slug<input required maxLength={100} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => { setSlugEdited(true); setForm((current) => ({ ...current, slug: event.target.value.toLowerCase() })); }} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <label className="block text-sm font-medium text-slate-700">Description<textarea maxLength={2000} rows={4} value={form.description ?? ""} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value || null }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <label className="block text-sm font-medium text-slate-700">Sort order<input type="number" min={0} max={10000} value={form.sort_order} onChange={(event) => setForm((current) => ({ ...current, sort_order: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} /> Active</label>
      </div>
      <div className="mt-5 flex gap-3"><button disabled={busy} className="rounded-lg bg-[#0B253B] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save category"}</button>{editingId && <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY); setSlugEdited(false); }} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div>
    </form>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-5"><h2 className="text-xl font-semibold text-[#0B253B]">Categories</h2><p className="mt-1 text-sm text-slate-500">Blog categories are independent from treatment categories.</p></div>
      {loading ? <p className="p-6 text-sm text-slate-500">Loading categories…</p> : items.length === 0 ? <p className="p-6 text-sm text-slate-500">No categories yet.</p> : <div className="divide-y divide-slate-200">{items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><div className="flex items-center gap-2"><h3 className="font-semibold text-slate-900">{item.name}</h3><span className={`rounded-full px-2 py-0.5 text-xs ${item.is_active ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}`}>{item.is_active ? "Active" : "Inactive"}</span></div><p className="mt-1 text-sm text-slate-500">/{item.slug} · Order {item.sort_order}</p>{item.description && <p className="mt-2 text-sm text-slate-600">{item.description}</p>}</div><div className="flex gap-2"><button type="button" onClick={() => edit(item)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Edit</button><button type="button" disabled={busy} onClick={() => void toggle(item)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{item.is_active ? "Deactivate" : "Activate"}</button><DeleteAction name={item.name} endpoint={`/api/admin/blog-categories/${item.id}`} disabled={busy}
      impact="This record can be removed only if no blog article or retained publication uses it."
      onDeleted={() => { if (editingId === item.id) { setEditingId(null); setForm(EMPTY); setSlugEdited(false); } setNotice({ type: "success", text: "Category deleted." }); void load(); }} /></div></article>)}</div>}
    </section>
  </div>;
}
