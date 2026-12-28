"use client";

import DeleteAction from "@/components/admin/DeleteAction";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import type { MediaActionResponse, MediaApiError, MediaAsset } from "@/lib/cms/media-types";
import { formatMediaDimensions, formatMediaFileSize, getMediaErrorMessage, getMediaPreviewUrl } from "@/lib/cms/media-utils";
import { fieldClassName } from "./media-shared";

type Props = {
  media: MediaAsset;
  mode: "preview" | "edit";
  locationName?: string;
  onClose: () => void;
  onDeleted: () => void;
  onSaved: (media: MediaAsset) => void;
};

export default function MediaEditModal({ media, mode, locationName, onClose, onSaved, onDeleted }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(media.title);
  const [altText, setAltText] = useState(media.alt_text ?? "");
  const [caption, setCaption] = useState(media.caption ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/media/${media.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), alt_text: altText.trim() || null, caption: caption.trim() || null }),
      });
      const data = await response.json() as MediaActionResponse | MediaApiError;
      if (!response.ok || !("media" in data)) {
        setError(getMediaErrorMessage(data as MediaApiError, "Unable to save media."));
        return;
      }
      onSaved(data.media);
      dialogRef.current?.close();
      onClose();
    } catch {
      setError("Unable to connect to the media service.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(event) => { if (saving) event.preventDefault(); }}
      className="m-auto w-[min(94vw,850px)] rounded-2xl bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/60"
    >
      <form onSubmit={submit}>
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-semibold text-[#0B253B]">{mode === "edit" ? "Edit media" : "Media preview"}</h2>
          <button type="button" onClick={() => dialogRef.current?.close()} disabled={saving} aria-label="Close dialog" className="rounded p-2 text-2xl">×</button>
        </header>
        <div className="grid max-h-[75vh] gap-6 overflow-y-auto p-6 md:grid-cols-2">
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
              <Image src={getMediaPreviewUrl(media.id)} alt={media.alt_text || media.title} fill unoptimized className="object-contain" />
            </div>
            <dl className="mt-4 space-y-2 text-sm text-slate-600">
              <div><dt className="font-medium text-slate-800">Filename</dt><dd className="break-all">{media.original_filename}</dd></div>
              <div><dt className="font-medium text-slate-800">File</dt><dd>{formatMediaFileSize(media.file_size)} · {formatMediaDimensions(media)}</dd></div>
              <div><dt className="font-medium text-slate-800">Scope</dt><dd className="capitalize">{media.scope}{locationName ? ` · ${locationName}` : ""}</dd></div>
              <div><dt className="font-medium text-slate-800">Uploaded</dt><dd>{new Date(media.created_at).toLocaleString()} · Admin #{media.uploaded_by}</dd></div>
              <div><dt className="font-medium text-slate-800">Usage</dt><dd>{media.usage?.length ? media.usage.map((usage) => `${usage.module} · ${usage.field} (${usage.reference_type})`).join(", ") : "Not currently referenced"}</dd></div>
            </dl>
          </div>
          <fieldset disabled={mode !== "edit" || saving} className="space-y-4">
            <label className="block text-sm font-medium">Title<input required maxLength={255} value={title} onChange={(e) => setTitle(e.target.value)} className={`mt-2 ${fieldClassName}`} /></label>
            <label className="block text-sm font-medium">Alternative text<input maxLength={255} value={altText} onChange={(e) => setAltText(e.target.value)} className={`mt-2 ${fieldClassName}`} /></label>
            <label className="block text-sm font-medium">Caption<textarea rows={5} maxLength={2000} value={caption} onChange={(e) => setCaption(e.target.value)} className={`mt-2 ${fieldClassName}`} /></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          </fieldset>
        </div>
        <footer className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button type="button" onClick={() => dialogRef.current?.close()} disabled={saving} className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium">Close</button>
          <DeleteAction name={media.title} endpoint={`/api/admin/media/${media.id}`} disabled={saving}
            impact="This permanently deletes the stored file if it has no CMS references." onDeleted={onDeleted} />
          {mode === "edit" && <button type="submit" disabled={saving || !title.trim()} className="rounded-lg bg-[#0B253B] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50">{saving ? "Saving…" : "Save changes"}</button>}
        </footer>
      </form>
    </dialog>
  );
}
