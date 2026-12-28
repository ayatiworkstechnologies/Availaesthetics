"use client";

import { useId, useRef, useState } from "react";
import { apiJson } from "@/lib/cms/blog-utils";

export default function DeleteAction({ name, endpoint, impact, payload, onDeleted, disabled }: {
  name: string; endpoint: string; impact: string; payload?: object; onDeleted: () => void; disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef(false);
  const title = useId();
  const description = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setError("");
    try {
      await apiJson(await fetch(endpoint, { method: "DELETE", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload ?? {}) }), "Unable to delete this record.");
      dialog.current?.close();
      onDeleted();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to delete this record.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  return <>
    <button type="button" disabled={disabled} onClick={() => { setError(""); dialog.current?.showModal(); }}
      className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">Delete</button>
    <dialog ref={dialog} aria-labelledby={title} aria-describedby={description} className="m-auto w-[min(92vw,28rem)] space-y-4 rounded-xl bg-white p-5 text-[#0B253B] shadow-xl backdrop:bg-slate-950/50"
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <h2 id={title} className="text-xl font-semibold">Delete {name}?</h2>
      <p id={description} className="text-sm text-slate-600">{impact}</p>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" autoFocus disabled={busy} onClick={() => dialog.current?.close()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button>
        <button type="button" disabled={busy} onClick={() => void remove()} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Deleting…" : "Delete"}</button>
      </div>
    </dialog>
  </>;
}
