"use client";

import { useState } from "react";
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
};

function mediaIdFromValue(value: string | null): number | null {
  const match = value?.match(/^\/api\/media\/([1-9]\d*)$/);
  return match ? Number(match[1]) : null;
}

export default function MediaField({ label, value, onChange, optional = false, scope, locationId, helpText }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const mediaId = mediaIdFromValue(value);
  const preview = mediaId ? getMediaPreviewUrl(mediaId) : value;

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-800">{label}</p>{helpText && <p className="mt-1 text-xs text-slate-500">{helpText}</p>}</div>{value && <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-500">{mediaId ? "Media Library" : "Legacy image"}</span>}</div>
      {preview ? <div className="relative mt-3 aspect-[16/7] overflow-hidden rounded-lg bg-slate-100"><Image src={preview} alt="" fill unoptimized className="object-contain" /></div> : <div className="mt-3 rounded-lg bg-slate-50 p-8 text-center text-sm text-slate-500">No image selected</div>}
      <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setPickerOpen(true)} className="rounded-lg bg-[#0B253B] px-4 py-2 text-sm font-medium text-white">{value ? "Change image" : "Select from Media Library"}</button>{optional && value && <button type="button" onClick={() => onChange(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Remove image</button>}</div>
      <MediaPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={(media) => onChange(`/api/media/${media.id}`, media)} selectedMediaId={mediaId} scope={scope} locationId={locationId} title={`Select ${label}`} />
    </div>
  );
}
