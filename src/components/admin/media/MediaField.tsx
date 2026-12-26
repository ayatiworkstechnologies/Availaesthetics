"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import MediaPicker from "./MediaPicker";
import type { MediaAsset, MediaScope } from "@/lib/cms/media-types";
import { getMediaPreviewUrl } from "@/lib/cms/media-utils";

type Props = {
  label: string;
  value: string | null;
  onChange: (value: string | null, media?: MediaAsset) => void;
  optional?: boolean;
  scope?: MediaScope;
  locationId?: number;
  helpText?: string;
  compact?: boolean;
  customAlt?: string | null;
};

function mediaIdFromValue(value: string | null): number | null {
  const match = value?.match(/^\/api\/media\/([1-9]\d*)$/);
  return match ? Number(match[1]) : null;
}

export default function MediaField({ label, value, onChange, optional = false, scope, locationId, helpText, compact = false, customAlt }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const mediaId = mediaIdFromValue(value);
  const preview = mediaId ? getMediaPreviewUrl(mediaId) : value;
  const dialog = useRef<HTMLDialogElement>(null);
  const [metadata, setMetadata] = useState<MediaAsset | null>(null);
  useEffect(() => {
    if (!compact || !mediaId) return;
    const controller = new AbortController();
    fetch(`/api/admin/media/${mediaId}`, { signal: controller.signal, cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((asset: MediaAsset | null) => { if (asset && !controller.signal.aborted) setMetadata(asset); })
      .catch(() => {});
    return () => controller.abort();
  }, [compact, mediaId]);
  const asset = metadata?.id === mediaId ? metadata : null;
  const resolvedAlt = customAlt?.trim() || asset?.alt_text?.trim() || "";

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-800">{label}</p>{helpText && <p className="mt-1 text-xs text-slate-500">{helpText}</p>}</div>{value && <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-500">{mediaId ? "Media Library" : "Legacy image"}</span>}</div>
      {preview ? <div className={`relative mt-3 overflow-hidden rounded-lg bg-slate-100 ${compact ? "h-32" : "aspect-[16/7]"}`}><Image src={preview} alt="" fill unoptimized className="object-contain" /></div> : <div className={`mt-3 rounded-lg bg-slate-50 text-center text-sm text-slate-500 ${compact ? "p-3" : "p-8"}`}>No image selected</div>}
      {compact && preview && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span className="break-all">{asset ? `${asset.title} · ${asset.width} × ${asset.height}px` : "Selected image"}</span>
        <button type="button" className="font-medium underline" onClick={() => dialog.current?.showModal()}>Enlarge preview</button>
        <dialog ref={dialog} aria-label={label + " preview"} className="m-auto w-[min(92vw,64rem)] rounded-xl bg-white p-4 backdrop:bg-black/60">
          <form method="dialog" className="mb-3 text-right"><button className="rounded-md border px-3 py-2 text-sm">Close preview</button></form>
          <div className="relative h-[70vh]"><Image src={preview} alt={customAlt === undefined ? asset?.alt_text ?? label : resolvedAlt} fill unoptimized className="object-contain" /></div>
        </dialog>
      </div>}
      {customAlt !== undefined && asset && !resolvedAlt && <p role="status" className="mt-2 text-sm text-amber-800">Accessibility warning. This image has no alternative text. Add a description here or in the Media Library.</p>}
      <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setPickerOpen(true)} className="rounded-lg bg-[#0B253B] px-4 py-2 text-sm font-medium text-white">{value ? "Change image" : "Select from Media Library"}</button>{optional && value && <button type="button" onClick={() => onChange(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Remove image</button>}</div>
      <MediaPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={(media) => {
        if (compact) setMetadata(media);
        onChange(`/api/media/${media.id}`, media);
      }} selectedMediaId={mediaId} scope={scope} locationId={locationId} title={`Select ${label}`} />
    </div>
  );
}
