"use client";

import { useEffect, useId, useRef, useState } from "react";

type DeleteBlogDialogProps = {
  open: boolean;
  title: string;
  loading: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteBlogDialog({
  open,
  title,
  loading,
  error,
  onCancel,
  onConfirm,
}: DeleteBlogDialogProps) {
  const [confirmation, setConfirmation] = useState("");
  const headingId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setConfirmation("");
      inputRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [loading, onCancel, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 id={headingId} className="text-xl font-semibold text-slate-950">
          Delete article?
        </h2>
        <p className="mt-3 text-sm text-slate-600">
          You are deleting <strong className="text-slate-900">{title}</strong>. This removes the article from the CMS and website. Publication history and comments are retained where applicable. Shared media stays in the library.
        </p>
        <label className="mt-5 block text-sm font-medium text-slate-800">
          Type <strong>DELETE</strong> to confirm
          <input
            ref={inputRef}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            disabled={loading}
            autoComplete="off"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-red-600 focus:outline-none"
          />
        </label>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading || confirmation !== "DELETE"}
            className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Deleting…" : "Delete Article"}
          </button>
        </div>
      </div>
    </div>
  );
}
