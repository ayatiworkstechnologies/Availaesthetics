"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import MediaUpload from "@/components/admin/media/MediaUpload";
import MediaCard from "@/components/admin/media/MediaCard";
import MediaEditModal from "@/components/admin/media/MediaEditModal";
import MediaFilters from "@/components/admin/media/MediaFilters";
import type { AdminLocation } from "@/components/admin/media/media-shared";
import type { MediaAsset, MediaListQuery, MediaListResponse } from "@/lib/cms/media-types";
import { buildMediaQuery, getMediaErrorMessage } from "@/lib/cms/media-utils";

type Props = { initialData: MediaListResponse };
type Counts = { active: number; global: number; location: number; archived: number };

const defaultFilters: MediaListQuery = { page: 1, page_size: 20, status: "active", sort_order: "newest" };

export default function MediaLibrary({ initialData }: Props) {
  const [data, setData] = useState(initialData);
  const [filters, setFilters] = useState<MediaListQuery>({ ...defaultFilters, page: initialData.page });
  const [locations, setLocations] = useState<AdminLocation[]>([]);
  const [counts, setCounts] = useState<Counts>({ active: initialData.total, global: 0, location: 0, archived: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [dialogMode, setDialogMode] = useState<"preview" | "edit">("preview");
  const firstLoad = useRef(true);
  const locationMap = useMemo(() => new Map(locations.map((item) => [item.id, item.name])), [locations]);

  const loadMedia = useCallback(async (query: MediaListQuery) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/media${buildMediaQuery(query)}`, { cache: "no-store" });
      const result = await response.json() as MediaListResponse | { detail?: string };
      if (!response.ok || !("items" in result)) {
        setError(getMediaErrorMessage(result as { detail: string }, "Unable to load media."));
        return;
      }
      setData(result);
    } catch {
      setError("Unable to connect to the media service.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCounts = useCallback(async () => {
    const queries: MediaListQuery[] = [
      { page: 1, page_size: 1, status: "active" },
      { page: 1, page_size: 1, status: "active", scope: "global" },
      { page: 1, page_size: 1, status: "active", scope: "location" },
      { page: 1, page_size: 1, status: "archived" },
    ];
    try {
      const responses = await Promise.all(queries.map((query) => fetch(`/api/admin/media${buildMediaQuery(query)}`, { cache: "no-store" })));
      if (responses.some((response) => !response.ok)) return;
      const results = await Promise.all(responses.map((response) => response.json() as Promise<MediaListResponse>));
      setCounts({ active: results[0].total, global: results[1].total, location: results[2].total, archived: results[3].total });
    } catch {
      // Summary counts are supplementary; gallery failures are shown separately.
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/locations", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<AdminLocation[]> : [])
      .then(setLocations)
      .catch(() => setLocations([]));
    const countTimer = window.setTimeout(() => void loadCounts(), 0);
    return () => window.clearTimeout(countTimer);
  }, [loadCounts]);

  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    const delay = window.setTimeout(() => void loadMedia(filters), filters.search ? 300 : 0);
    return () => window.clearTimeout(delay);
  }, [filters, loadMedia]);

  function refresh(message?: string) {
    if (message) setNotice(message);
    void loadMedia(filters);
    void loadCounts();
  }

  function deleted() {
    setSelected(null);
    setNotice("Media asset deleted.");
    const page = filters.page ?? 1;
    const nextPage = Math.max(1, Math.ceil((data.total - 1) / (filters.page_size ?? 20)));
    if (page > nextPage) setFilters(current => ({ ...current, page: nextPage }));
    else void loadMedia(filters);
    void loadCounts();
  }

  async function open(media: MediaAsset, mode: "preview" | "edit") {
    setDialogMode(mode);
    setSelected(media);
    try {
      const response = await fetch(`/api/admin/media/${media.id}`, { cache: "no-store" });
      if (response.ok) setSelected(await response.json() as MediaAsset);
    } catch {
      // The list record still supports preview/edit if details fail to refresh.
    }
  }

  function saved(media: MediaAsset) {
    setData((current) => ({ ...current, items: current.items.map((item) => item.id === media.id ? media : item) }));
    setNotice("Media details updated successfully.");
  }

  async function changeStatus(media: MediaAsset) {
    const nextStatus = media.status === "active" ? "archived" : "active";
    if (nextStatus === "archived" && !window.confirm(`Archive “${media.title}”? Referenced media cannot be archived.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/media/${media.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json() as { detail?: string };
      if (!response.ok) {
        setError(getMediaErrorMessage(result as { detail: string }, `Unable to ${nextStatus === "active" ? "restore" : "archive"} media.`));
        return;
      }
      refresh(nextStatus === "active" ? "Media restored." : "Media archived.");
    } catch {
      setError("Unable to connect to the media service.");
    }
  }

  return (
    <main className="min-h-screen bg-[#F6F8FA]">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        <Link href="/admin/dashboard" className="mb-6 inline-flex text-sm font-medium text-slate-600 hover:text-[#0B253B]">← Back to Dashboard</Link>
        <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">Content Management</p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#0B253B]">Media Library</h1>
            <p className="mt-2 text-sm text-slate-600">Upload, organize and reuse website images from one secure library.</p>
          </div>
          <MediaUpload locations={locations} onUploaded={() => refresh("Media uploaded successfully.")} />
        </header>

        {notice && <div role="status" className="mb-5 flex justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss notification">×</button></div>}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Media summary">
          {[["Total active media", counts.active], ["Global media", counts.global], ["Location media", counts.location], ["Archived media", counts.archived]].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-3 text-3xl font-semibold text-[#0B253B]">{value}</p></div>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6"><div><h2 className="text-lg font-semibold text-[#0B253B]">All Media</h2><p className="mt-1 text-sm text-slate-500">{data.total} matching assets</p></div><p className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">JPEG · PNG · WebP</p></div>
          <MediaFilters filters={filters} locations={locations} loading={loading} onChange={setFilters} onReset={() => setFilters(defaultFilters)} />
          {error && <div role="alert" className="m-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}<button type="button" onClick={() => void loadMedia(filters)} className="ml-3 font-semibold underline">Retry</button></div>}
          {loading && <div role="status" className="p-10 text-center text-sm text-slate-500">Loading media…</div>}
          {!loading && data.items.length === 0 && <div className="p-16 text-center"><h3 className="text-lg font-semibold text-[#0B253B]">No matching media</h3><p className="mt-2 text-sm text-slate-500">Upload an image or adjust the current filters.</p></div>}
          {!loading && data.items.length > 0 && <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 bg-slate-50/60 p-4 sm:p-6">{data.items.map((media) => <MediaCard key={media.id} media={media} locationName={media.location_id ? locationMap.get(media.location_id) : undefined} onPreview={(item) => void open(item, "preview")} onEdit={(item) => void open(item, "edit")} onStatusChange={(item) => void changeStatus(item)} onDeleted={deleted} />)}</div>}
          {data.total_pages > 1 && <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4 text-sm"><span className="text-slate-500">Page {data.page} of {data.total_pages}</span><div className="flex gap-2"><button type="button" disabled={loading || data.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: data.page - 1 }))} className="rounded-lg border border-slate-300 px-4 py-2 disabled:opacity-40">Previous</button><button type="button" disabled={loading || data.page >= data.total_pages} onClick={() => setFilters((current) => ({ ...current, page: data.page + 1 }))} className="rounded-lg bg-[#0B253B] px-4 py-2 text-white disabled:opacity-40">Next</button></div></div>}
        </section>
      </div>
      {selected && <MediaEditModal key={`${selected.id}-${dialogMode}`} media={selected} mode={dialogMode} locationName={selected.location_id ? locationMap.get(selected.location_id) : undefined} onClose={() => setSelected(null)} onSaved={saved} onDeleted={deleted} />}
    </main>
  );
}
