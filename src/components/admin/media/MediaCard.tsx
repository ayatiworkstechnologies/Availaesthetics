"use client";

import DeleteAction from "@/components/admin/DeleteAction";

import Image from "next/image";
import type { MediaAsset } from "@/lib/cms/media-types";
import { formatMediaDimensions, formatMediaFileSize, formatMediaType, getMediaPreviewUrl } from "@/lib/cms/media-utils";

type Props = {
  media: MediaAsset;
  locationName?: string;
  onPreview: (media: MediaAsset) => void;
  onEdit: (media: MediaAsset) => void;
  onDeleted: () => void;
  onStatusChange: (media: MediaAsset) => void;
};

export default function MediaCard({ media, locationName, onPreview, onEdit, onStatusChange, onDeleted }: Props) {
  return (
    <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg">
      <button
        type="button"
        onClick={() => onPreview(media)}
        className="relative block aspect-[16/11] w-full overflow-hidden bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]"
        aria-label={`Preview ${media.title}`}
      >
        <Image
          src={getMediaPreviewUrl(media.id)}
          alt={media.alt_text || media.title}
          fill
          unoptimized
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/60 bg-white/90 px-2.5 py-1 text-[11px] font-semibold capitalize text-[#0B253B] shadow-sm backdrop-blur">
          {media.scope}
        </span>
        {media.status === "archived" && (
          <span className="absolute right-3 top-3 rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">Archived</span>
        )}
      </button>
      <div className="p-3.5">
        <h3 title={media.title} className="truncate text-sm font-semibold text-[#0B253B]">{media.title}</h3>
        <p title={media.original_filename} className="mt-0.5 truncate text-xs text-slate-500">{media.original_filename}</p>
        {locationName && <p className="mt-1.5 truncate text-xs font-medium text-slate-600">{locationName}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
          <span className="rounded bg-slate-100 px-2 py-1">{formatMediaType(media.mime_type)}</span>
          <span className="rounded bg-slate-100 px-2 py-1">{formatMediaFileSize(media.file_size)}</span>
          <span className="rounded bg-slate-100 px-2 py-1">{formatMediaDimensions(media)}</span>
        </div>
        <p className="mt-2.5 text-[11px] text-slate-400">Uploaded {new Date(media.created_at).toLocaleDateString()}</p>
        <div className="mt-3 flex items-center gap-1 border-t border-slate-100 pt-3">
          <button type="button" onClick={() => onPreview(media)} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#0B253B] hover:bg-slate-100">Preview</button>
          <button type="button" onClick={() => onEdit(media)} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#0B253B] hover:bg-slate-100 disabled:opacity-40" disabled={media.status === "archived"}>Edit</button>
          <button type="button" onClick={() => onStatusChange(media)} className="ml-auto rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800">{media.status === "active" ? "Archive" : "Restore"}</button>
          <DeleteAction name={media.title} endpoint={`/api/admin/media/${media.id}`}
            impact="This permanently deletes the stored file. Assets used in drafts, published content or history cannot be deleted."
            onDeleted={onDeleted} />
        </div>
      </div>
    </article>
  );
}

