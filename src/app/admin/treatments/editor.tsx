"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiJson, formatAdminDate, slugify } from "@/lib/cms/blog-utils";
import { buttonClass, ImageField, inputClass, PageContent, sectionIssues, TextField } from "./section-fields";
import { emptyTreatment, normalizeTreatment, sectionKeys, sectionLabels, type Category, type Sections, type Treatment, type TreatmentContent } from "./treatment-types";

const tabs = ["General Information", "Page Content", "SEO Settings"] as const;
const endpoint = "/api/admin/treatments";
const primary = "rounded-lg bg-[#0B253B] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50";

export default function TreatmentEditor({ categories, record }: { categories: Category[]; record?: Treatment }) {
  const [saved, setSaved] = useState(record);
  const [draft, setDraft] = useState(() => normalizeTreatment(record?.draft_content ?? emptyTreatment));
  const [tab, setTab] = useState<(typeof tabs)[number]>(tabs[0]);
  const [selected, setSelected] = useState<keyof Sections | null>(() =>
    sectionKeys.find((key) => (record?.draft_content ?? emptyTreatment).sections[key].enabled) ?? null
  );
  const [showValidation, setShowValidation] = useState(false);
  const [sectionError, setSectionError] = useState<{ key: keyof Sections; message: string } | null>(null);
  const actionBar = useRef<HTMLElement>(null);
  const editorRoot = useRef<HTMLDivElement>(null);
  const contentStart = useRef<HTMLFieldSetElement>(null);
  const [focusRequest, setFocusRequest] = useState<{ field: string } | null>(null);
  const [validateGeneral, setValidateGeneral] = useState(false);
  const [validateActiveCategories, setValidateActiveCategories] = useState(false);
  const [main, setMain] = useState(categories.find((category) => category.id === record?.draft_content.subcategory_id)?.parent_id ?? 0);
  const [editedSlug, setEditedSlug] = useState(Boolean(record));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const locked = useRef(false);
  const publishDialog = useRef<HTMLDialogElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(normalizeTreatment(saved?.draft_content ?? emptyTreatment));
  const archived = saved?.status === "archived";
  const mainActive = categories.some((item) => item.id === main && item.parent_id === null && item.is_active);
  const subcategoryActive = categories.some((item) => item.id === draft.subcategory_id && item.parent_id === main && item.is_active);
  const branchActive = mainActive && subcategoryActive;
  const children = categories.filter((item) => item.parent_id === main && (item.is_active || item.id === draft.subcategory_id));
  const generalIssues = [
    !draft.name.trim() && ["Treatment name", "Enter a treatment name."],
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug) && ["URL slug", "Use lowercase letters, numbers, and single hyphens."],
    !main && ["Main category", "Select a main category."],
    main > 0 && !children.some((item) => item.id === draft.subcategory_id) && ["Subcategory", "Select a subcategory from this main category."],
  ].filter((issue): issue is string[] => Boolean(issue));
  const categoryIssues = [
    !mainActive && ["Main category", "Select an active main category before publishing."],
    !subcategoryActive && ["Subcategory", "Select an active subcategory from this main category before publishing."],
  ].filter((issue): issue is string[] => Boolean(issue));
  const generalError = (field: string) => validateGeneral
    ? generalIssues.find(([label]) => label === field)?.[1] ??
      (validateActiveCategories ? categoryIssues.find(([label]) => label === field)?.[1] : undefined)
    : undefined;

  useEffect(() => {
    const header = actionBar.current;
    const root = editorRoot.current;
    if (!header || !root) return;
    const update = () => root.style.setProperty("--treatment-header-offset", `${header.offsetHeight + 12}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) { event.preventDefault(); }
    function confirmNavigation(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (link && !window.confirm("Leave this editor with unsaved changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", confirmNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", confirmNavigation, true);
    };
  }, [dirty]);

  function patch(values: Partial<TreatmentContent>) {
    setDraft((old) => ({ ...old, ...values }));
    setNotice("");
    setSectionError(null);
    setFocusRequest(null);
  }

  useEffect(() => {
    if (!contentStart.current) return;
    const top = contentStart.current.getBoundingClientRect().top;
    const offset = (actionBar.current?.getBoundingClientRect().bottom ?? 0) + 12;
    if (top < offset || top > window.innerHeight - 120) {
      window.scrollBy({ top: top - offset, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }, [selected, tab]);

  useEffect(() => {
    if (!focusRequest || !contentStart.current || working) return;
    const panel = /^Panel (\d+) (.*)$/.exec(focusRequest.field);
    const step = /^Step (\d+) (title|description)$/.exec(focusRequest.field);
    const faq = /^(Question|Answer) (\d+)$/.exec(focusRequest.field);
    let base: HTMLElement | null = contentStart.current;
    let label = focusRequest.field;
    if (panel) {
      base = base.querySelector(`[data-panel="${panel[1]}"]`);
      label = panel[2];
    } else if (step) {
      base = base.querySelector(`[data-item="Step-${step[1]}"]`);
      label = `Step ${step[2]}`;
    } else if (faq) {
      base = base.querySelector(`[data-item="FAQ-${faq[2]}"]`);
      label = faq[1];
    }
    if (base instanceof HTMLDetailsElement) base.setAttribute("open", "");
    const field = Array.from(base?.querySelectorAll<HTMLElement>("[data-field]") ?? []).find((node) => node.dataset.field === label);
    const control = field?.querySelector<HTMLElement>("input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable=true], button:not([disabled])");
    const target = control ?? field ?? contentStart.current;
    target.focus({ preventScroll: true });
    const offset = (actionBar.current?.getBoundingClientRect().bottom ?? 0) + 12;
    window.scrollBy({ top: target.getBoundingClientRect().top - offset, behavior: "instant" });
  }, [focusRequest, working]);

  function validate(publishing: boolean) {
    setValidateGeneral(true);
    setValidateActiveCategories(publishing);
    const issue = generalIssues[0] ?? (publishing ? categoryIssues[0] : undefined);
    if (issue) {
      setTab(tabs[0]);
      setFocusRequest({ field: issue[0] });
      setError(issue[1]);
      return false;
    }
    if (!publishing) return true;
    setShowValidation(true);
    const enabled = sectionKeys.filter((key) => draft.sections[key].enabled);
    const incomplete = enabled.find((key) => sectionIssues(draft.sections, key).length > 0);
    if (enabled.length && !incomplete) return true;
    setTab(tabs[1]);
    setSelected(incomplete ?? null);
    if (incomplete) {
      const [field] = sectionIssues(draft.sections, incomplete);
      setFocusRequest({ field });
      setError(`${sectionLabels[incomplete]} needs attention. Check ${field} before publishing.`);
    } else setError("Enable at least one section.");
    return false;
  }

  async function submit(action: "save" | "preview" | "publish") {
    if (locked.current || (archived && action !== "preview")) return;
    setError("");
    setNotice("");
    const needsSave = !saved || dirty;
    if ((action !== "preview" || needsSave) && !validate(action === "publish")) return;

    // Reserve the tab during the click, before an asynchronous draft save.
    const previewTab = action === "preview" ? window.open("about:blank", "_blank") : null;
    if (action === "preview" && !previewTab) {
      setError("Your browser blocked the preview tab. Allow pop-ups for this site and try again.");
      return;
    }
    if (previewTab) previewTab.opener = null;
    locked.current = true;
    setWorking(true);
    let current = saved;
    try {
      if (!current || dirty) {
        current = await apiJson<Treatment>(await fetch(current ? `${endpoint}/${current.id}/draft` : endpoint, {
          method: current ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: draft, ...(current ? { expected_version: current.version } : {}) }),
        }), "Could not save the draft.");
        setSaved(current);
        setDraft(normalizeTreatment(current.draft_content));
      }
      if (action === "publish") {
        const published = await apiJson<Treatment>(await fetch(`${endpoint}/${current.id}/publish`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected_version: current.version }),
        }), "Could not publish the treatment.");
        setSaved(published);
        setShowValidation(false);
        setSectionError(null);
        publishDialog.current?.close();
      }
      if (!record && needsSave) window.history.replaceState(null, "", `/admin/treatments/${current.id}/edit`);
      if (previewTab) {
        if (needsSave) setNotice("Draft saved.");
        if (previewTab.closed) {
          setError("The preview tab was closed. Click Preview to open it again.");
          return;
        }
        previewTab.location.replace(`/admin/treatments/${current.id}/preview`);
        return;
      }
      setNotice(action === "publish" ? "Treatment published." : "Draft saved.");
    } catch (failure) {
      previewTab?.close();
      const message = (failure as Error).message;
      const affected = sectionKeys.find((key) => draft.sections[key].enabled && new RegExp(`\\b${key}(?:\\.|\\s|$)`, "i").test(message));
      if (affected) {
        publishDialog.current?.close();
        setTab(tabs[1]);
        setSelected(affected);
        setSectionError({ key: affected, message });
        const panel = /accordion item (\d+)/i.exec(message);
        if (panel) {
          const field = message.includes("navigation link") ? "Navigation Link" : message.includes("cta_label") ? "CTA label" : "Item content";
          setFocusRequest({ field: `Panel ${panel[1]} ${field}` });
        } else if (message.includes("navigation link")) setFocusRequest({ field: "Navigation Link" });
      }
      setError(message);
    } finally {
      locked.current = false;
      setWorking(false);
    }
  }

  const slugField = <TextField label="URL slug" max={150} value={draft.slug} error={generalError("URL slug")} disabled={saved?.published_version != null}
    onChange={(slug) => { setEditedSlug(true); patch({ slug }); }} />;

  return <div ref={editorRoot} className="space-y-4">
    <header ref={actionBar} className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div><h1 className="text-xl font-semibold sm:text-2xl">{saved ? "Edit Treatment" : "Create Treatment"}</h1>
        <p className="mt-2 text-sm text-slate-600 capitalize">{saved?.status ?? "New draft"}{dirty ? " · Unsaved changes" : ""}</p>
        {saved && <p className="text-xs text-slate-600">Last saved {formatAdminDate(saved.updated_at)}</p>}</div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin/treatments" className={buttonClass}>Back to Treatments</Link>
        <button type="button" className={buttonClass} disabled={working || archived} onClick={() => void submit("save")}>Save Draft</button>
        <button type="button" className={buttonClass} disabled={working} onClick={() => void submit("preview")}>Preview</button>
        <button type="button" className={primary} disabled={working || archived} onClick={() => {
          setError("");
          if (validate(true)) publishDialog.current?.showModal();
        }}>Publish</button>
      </div>
      <nav aria-label="Editor steps" className="flex w-full flex-wrap gap-2 border-t border-slate-200 pt-2">{tabs.map((item, index) =>
        <button key={item} type="button" aria-current={tab === item ? "step" : undefined} className={tab === item ? primary : buttonClass} onClick={() => setTab(item)}>0{index + 1} {item}</button>)}</nav>
    </header>
    {working && <p role="status">Saving changes…</p>}
    {notice && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm">{notice}</p>}
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {archived && <p className="rounded-lg bg-amber-50 p-3 text-sm">Restore this treatment from the list before editing it.</p>}
    {draft.subcategory_id > 0 && !branchActive && <p className="rounded-lg bg-amber-50 p-3 text-sm">This category branch is inactive or unavailable. Select an active branch before publishing.</p>}
    <fieldset ref={contentStart} tabIndex={-1} disabled={working || archived} inert={working || archived} className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      {tab === tabs[0] && <>
        <TextField label="Treatment name" value={draft.name} max={150} error={generalError("Treatment name")} onChange={(name) => patch({ name, ...(!editedSlug && saved?.published_version == null ? { slug: slugify(name).slice(0, 150).replace(/-+$/, "") } : {}) })} />
        {slugField}
        {saved?.published_version != null && <p className="text-xs text-slate-600">The slug is locked after first publication.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label data-field="Main category" className="grid gap-1 text-sm">Main category<select aria-invalid={Boolean(generalError("Main category"))} className={inputClass} value={main} onChange={(event) => { setMain(Number(event.target.value)); patch({ subcategory_id: 0 }); }}>
            <option value={0}>Select main category</option>{categories.filter((item) => item.parent_id === null && (item.is_active || item.id === main)).map((item) => <option key={item.id} value={item.id} disabled={!item.is_active}>{item.name}{item.is_active ? "" : " (inactive)"}</option>)}
          </select>{generalError("Main category") && <span className="text-red-700">{generalError("Main category")}</span>}</label>
          <label data-field="Subcategory" className="grid gap-1 text-sm">Subcategory<select aria-invalid={Boolean(generalError("Subcategory"))} className={inputClass} value={draft.subcategory_id} disabled={!main} onChange={(event) => patch({ subcategory_id: Number(event.target.value) })}>
            <option value={0}>Select subcategory</option>{children.map((item) => <option key={item.id} value={item.id} disabled={!item.is_active}>{item.name}{item.is_active ? "" : " (inactive)"}</option>)}
          </select>{generalError("Subcategory") && <span className="text-red-700">{generalError("Subcategory")}</span>}</label>
        </div>
        <label className="grid gap-1 text-sm">Display order<input type="number" min={0} max={10000} className={inputClass} value={draft.display_order} onChange={(event) => patch({ display_order: Math.min(10000, Math.max(0, Math.trunc(Number(event.target.value)))) })} /></label>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(event) => patch({ is_active: event.target.checked })} /> Active in published catalog</label>
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" className={buttonClass} onClick={() => void submit("save")}>Save Draft</button>
          <button type="button" className={primary} onClick={() => { setError(""); if (validate(false)) setTab(tabs[1]); }}>Continue to Page Content</button>
        </div>
      </>}
      {tab === tabs[1] && <div>
        <PageContent selected={selected} onSelect={setSelected} sections={draft.sections} showValidation={showValidation} sectionError={sectionError}
          onSEO={() => setTab("SEO Settings")} onGeneral={() => setTab("General Information")} onChange={(sections) => patch({ sections })}
          onToggle={(key, enabled) => {
            const sections = { ...draft.sections, [key]: { ...draft.sections[key], enabled } };
            patch({ sections });
            if (enabled) setSelected(key);
            else if (key === selected) {
              const index = sectionKeys.indexOf(key);
              const next = [...sectionKeys.slice(index + 1), ...sectionKeys.slice(0, index)].find((item) => sections[item].enabled);
              setSelected(next ?? null);
            }
          }} />
      </div>}
      {tab === tabs[2] && <>
        {slugField}
        {(["meta_title", "meta_description", "social_title", "social_description"] as const).map((key) => <TextField key={key}
          label={{ meta_title: "Meta title", meta_description: "Meta description", social_title: "Social sharing title", social_description: "Social sharing description" }[key]}
          value={draft.seo[key]} max={key.endsWith("description") ? 500 : 200} count multiline={key.endsWith("description")}
          onChange={(value) => patch({ seo: { ...draft.seo, [key]: value || null } })} />)}
        <TextField label="Canonical URL (optional)" value={draft.seo.canonical_url ?? null} max={2000}
          onChange={(value) => patch({ seo: { ...draft.seo, canonical_url: value.trim() || null } })} />
        <ImageField label="Social sharing image" id={draft.seo.social_image_id} onChange={(social_image_id) => patch({ seo: { ...draft.seo, social_image_id } })} />
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={draft.seo.allow_indexing} onChange={(event) => patch({ seo: { ...draft.seo, allow_indexing: event.target.checked } })} /> Allow search indexing</label>
        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-4">
          <button type="button" className={buttonClass} onClick={() => setTab("Page Content")}>Back to Page Content</button>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={() => void submit("save")}>Save Draft</button>
            <button type="button" className={primary} onClick={() => void submit("preview")}>Review and Preview</button>
          </div>
        </div>
      </>}
    </fieldset>
    <dialog ref={publishDialog} aria-labelledby="publish-treatment-title" className="m-auto w-[min(92vw,28rem)] space-y-4 rounded-xl p-5 text-[#0B253B] backdrop:bg-black/50" onCancel={(event) => { if (working) event.preventDefault(); }}>
      <h2 id="publish-treatment-title" className="text-xl font-semibold">Publish treatment?</h2>
      <p className="text-sm">The editor will save your draft and publish the enabled sections.</p>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div className="flex justify-end gap-2"><button className={buttonClass} disabled={working} onClick={() => publishDialog.current?.close()}>Cancel</button>
        <button className={primary} disabled={working} onClick={() => void submit("publish")}>{working ? "Publishing…" : "Confirm publish"}</button></div>
    </dialog>
  </div>;
}
