"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import MediaUpload from "./MediaUpload";
import type { AdminLocation } from "./media-shared";
import type { MediaAsset, MediaListResponse, MediaScope } from "@/lib/cms/media-types";
import { buildMediaQuery, getMediaPreviewUrl } from "@/lib/cms/media-utils";

type Props = {
  open: boolean;
  onClose: () => void;
  onSelect: (media: MediaAsset) => void;
  selectedMediaId?: number | null;
  scope?: MediaScope;
  locationId?: number;
  title?: string;
};

export default function MediaPicker({ open, onClose, onSelect, selectedMediaId, scope, locationId, title = "Select media" }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [locations, setLocations] = useState<AdminLocation[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/media${buildMediaQuery({ page: 1, page_size: 100, status: "active", sort_order: "newest", search, scope, location_id: locationId })}`, { cache: "no-store" });
      const data = await response.json() as MediaListResponse | { detail?: string };
      if (!response.ok || !("items" in data)) throw new Error("Unable to load media.");
      setItems(data.items);
      setSelected(data.items.find((item) => item.id === selectedMediaId) ?? null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load media.");
    } finally {
      setLoading(false);
    }
  }, [locationId, scope, search, selectedMediaId]);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.showModal();
    fetch("/api/admin/locations", { cache: "no-store" }).then((response) => response.ok ? response.json() as Promise<AdminLocation[]> : []).then(setLocations).catch(() => setLocations([]));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, open, search]);

  if (!open) return null;

  return (
    <dialog ref={dialogRef} onClose={onClose} className="m-auto w-[min(96vw,1100px)] rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/60">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-semibold text-[#0B253B]">{title}</h2><button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close media picker" className="p-2 text-2xl">×</button></div>
      <div className="flex flex-wrap gap-3 border-b border-slate-200 p-4">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search media" aria-label="Search media" className="min-w-64 flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm" />
        <MediaUpload locations={locations} onUploaded={() => void load()} />
      </div>
      <div className="max-h-[65vh] overflow-y-auto p-5">
        {loading && <p className="py-12 text-center text-sm text-slate-500">Loading media…</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {!loading && !error && items.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No active media matches this search.</p>}
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((media) => (
            <button key={media.id} type="button" onClick={() => setSelected(media)} className={`overflow-hidden rounded-xl border-2 text-left ${selected?.id === media.id ? "border-[#0B253B] ring-2 ring-[#0B253B]/20" : "border-slate-200"}`}>
              <span className="relative block aspect-[4/3] bg-slate-100"><Image src={getMediaPreviewUrl(media.id)} alt={media.alt_text || media.title} fill unoptimized className="object-cover" /></span>
              <span className="block truncate p-3 text-sm font-medium text-[#0B253B]">{media.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4"><button type="button" onClick={() => dialogRef.current?.close()} className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium">Cancel</button><button type="button" disabled={!selected} onClick={() => { if (selected) { onSelect(selected); dialogRef.current?.close(); } }} className="rounded-lg bg-[#0B253B] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40">Use selected image</button></div>
    </dialog>
  );
}

