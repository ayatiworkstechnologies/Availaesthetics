"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, CircleCheck, Eye, ImageIcon, Link2, ListTree, MapPin, PanelBottom, Save, Share2, Upload, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import MediaPicker from "@/components/admin/media/MediaPicker";
import { formatAdminDate } from "@/lib/cms/blog-utils";
import type { MainWebsiteNavigation, TreatmentNavigationCategory } from "@/lib/cms/navigation-types";
import {
  MAX_FOOTER_COLUMNS,
  socialPlatforms, validEmail, validPhone, visibleSocial,
  type ColumnSetting, type FooterSettings, type HeaderLink, type HeaderSettings,
  type Snapshot, type SocialSettings,
} from "@/lib/cms/website-chrome";
import { LivePreview } from "./live-preview";

type LayoutSettings = HeaderSettings | FooterSettings;
type Category = { id: number; label: string; slug: string };
type FieldErrors = Record<string, string>;
const Errors = createContext<FieldErrors>({});
const Removal = createContext<(label: string, action: () => void) => void>(() => {});
const input = "w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus-visible:border-[#287979] focus-visible:ring-2 focus-visible:ring-[#79B8B9]/50";
const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium transition hover:border-[#79B8B9] hover:bg-[#F5FAF9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#287979] disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0B253B] px-4 text-sm font-semibold text-white transition hover:bg-[#163C54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#287979] disabled:opacity-40";

function Text({ label, field, value, onChange, max = 100, multiline = false }: {
  label: string; field: string; value?: string | null; onChange: (value: string) => void; max?: number; multiline?: boolean;
}) {
  const error = useContext(Errors)[field];
  const id = useId();
  const common = { id, value: value ?? "", maxLength: max, className: input,
    "aria-invalid": Boolean(error), "aria-describedby": error ? id + "-error" : undefined };
  return <div className="grid min-w-0 gap-1.5 text-sm">
    <label htmlFor={id} className="font-medium">{label}</label>
    {multiline ? <textarea {...common} rows={3} onChange={event => onChange(event.target.value)} /> : <input {...common} onChange={event => onChange(event.target.value)} />}
    {error && <p id={id + "-error"} className="text-xs text-red-700">{error}</p>}
  </div>;
}

function Toggle({ label, text = label, checked, onChange }: { label: string; text?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
    <input type="checkbox" role="switch" aria-label={label} className="peer sr-only" checked={checked} onChange={event => onChange(event.target.checked)} />
    <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition after:absolute after:left-1 after:top-1 after:size-4 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:bg-[#287979] peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#287979]" />
    {text}
  </label>;
}

function Section({ title, description, Icon, children, open }: {
  title: string; description: string; Icon: LucideIcon; children: ReactNode; open?: boolean;
}) {
  return <details open={open} className="chrome-section group rounded-2xl border border-slate-200 bg-white shadow-sm">
    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-4 focus-visible:outline-2 focus-visible:outline-[#287979] sm:px-6 [&::-webkit-details-marker]:hidden">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#E5F2F1] text-[#287979]"><Icon size={19} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><span className="block text-base font-semibold">{title}</span><span className="block text-xs leading-5 text-slate-600">{description}</span></span>
      <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-slate-500 transition group-open:rotate-180" />
    </summary>
    <div className="min-w-0 space-y-4 border-t border-slate-100 px-4 py-5 sm:px-6">{children}</div>
  </details>;
}

function BrandLogo({ section, logo, onChange }: { section: "header" | "footer"; logo: string | null; onChange: (logo: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const errors = useContext(Errors);
  return <div className="flex flex-wrap items-center gap-4">
    <div className={`relative h-24 w-44 shrink-0 overflow-hidden rounded-xl border border-slate-200 ${section === "footer" ? "bg-[#0B253B]" : "bg-[#F5F7F9]"}`}>
      <Image src={logo ?? `/avail/brand/${section === "header" ? "logo.svg" : "footer-logo.svg"}`}
        alt={`Current ${section} logo`} unoptimized fill sizes="176px" className="object-contain p-3" />
    </div>
    <div className="space-y-2">
      <p className="text-xs font-medium text-slate-600">{logo ? "Media Library logo" : "Default website logo"}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={button} onClick={() => setOpen(true)}>Change Logo</button>
        <button type="button" className={button} disabled={!logo} onClick={() => onChange(null)}>Restore Default Logo</button>
      </div>
      {errors["layout.logo"] && <p className="text-xs text-red-700">{errors["layout.logo"]}</p>}
    </div>
    <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={media => onChange(`/api/media/${media.id}`)}
      selectedMediaId={logo ? Number(logo.split("/").at(-1)) : undefined} scope="global" title={`Change ${section} logo`} />
  </div>;
}

function ordered<T extends { order: number }>(rows: T[]) {
  return [...rows].sort((a,b) => a.order - b.order);
}

function move<T extends { order: number }>(rows: T[], from: number, to: number) {
  const result = [...rows];
  [result[from], result[to]] = [result[to], result[from]];
  return result.map((row, order) => ({ ...row, order }));
}

function Reorder({ label, index, count, onMove }: { label: string; index: number; count: number; onMove: (index: number) => void }) {
  return <div className="flex shrink-0 gap-1">
    <button type="button" aria-label={`Move ${label} up`} className={button + " !px-2"} disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp size={16} aria-hidden="true" /></button>
    <button type="button" aria-label={`Move ${label} down`} className={button + " !px-2"} disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown size={16} aria-hidden="true" /></button>
  </div>;
}

function Branch({ branch }: { branch?: TreatmentNavigationCategory }) {
  if (!branch?.subcategories.length) return <p className="text-sm text-slate-600">No published treatments in this category.</p>;
  return <ul className="space-y-2 border-l border-[#79B8B9] pl-3 text-sm">
    {branch.subcategories.map(sub => <li key={sub.slug}><strong className="font-medium">{sub.label}</strong>
      <ul className="list-disc pl-5 text-slate-600">{sub.treatments.map(item => <li key={item.href}>{item.label}</li>)}</ul>
    </li>)}
  </ul>;
}

function LinkRows({ rows, onChange, path, navigation, addCategory }: {
  rows: HeaderLink[]; onChange: (rows: HeaderLink[]) => void; path: string; navigation?: MainWebsiteNavigation;
  addCategory?: () => void;
}) {
  const remove = useContext(Removal);
  const sorted = ordered(rows);
  const header = Boolean(navigation);
  return <div className="space-y-2">
    {sorted.map((row, index) => {
      const legacySlug = row.category_slug ?? (["aesthetics", "wellness"].includes(row.id) ? row.id : null);
      const category = header && Boolean(row.category_id || legacySlug);
      const locations = header && row.id === "locations";
      const branch = category ? navigation?.treatments.find(item => row.category_id ? item.id === row.category_id : item.slug === legacySlug) : undefined;
      const field = `${path}.${rows.findIndex(item => item.id === row.id)}`;
      const patch = (data: Partial<HeaderLink>) => onChange(rows.map(item => item.id === row.id ? { ...item, ...data } : item));
      return <div key={row.id} className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1 rounded-xl border border-slate-200 px-3 py-2">
        <details className="min-w-[9rem] flex-1">
          <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-[#287979] [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1 break-words text-sm font-medium">{row.label || "New link"}{header &&
              <span className="block text-xs font-normal text-slate-500">{category ? "Treatment Category" : locations ? "Dynamic Locations" : "Website Link"}</span>}</span>
            <span className="text-xs text-[#286D6A]">Edit</span><ChevronDown size={14} className="shrink-0 text-slate-500" />
          </summary>
          <div className="space-y-3 pb-2 pt-1">
            <Text label="Link label" field={field + ".label"} value={row.label} onChange={label => patch({ label })} />
            {!category && !locations && <Text label="Navigation link" field={field + ".href"} max={2000} value={row.href} onChange={href => patch({ href: href || null })} />}
            {locations && <p className="text-sm text-slate-600">{navigation?.locations.map(item => item.label).join(", ")}</p>}
            {category && <Branch branch={branch} />}
          </div>
        </details>
        <Toggle label={`Show ${row.label || "link"}`} text={row.visible ? "Shown" : "Hidden"} checked={row.visible} onChange={visible => patch({ visible })} />
        <Reorder label={row.label || "link"} index={index} count={rows.length} onMove={to => onChange(move(sorted, index, to))} />
        <button type="button" className={button} aria-label={`Remove ${row.label || "link"}`}
          onClick={() => remove(row.label || "link", () => onChange(rows.filter(item => item.id !== row.id)))}>Remove</button>
      </div>;
    })}
    <div className="flex flex-wrap gap-2">
    {addCategory && <button type="button" className={button} disabled={rows.length >= 20} onClick={addCategory}>Add Treatment Category</button>}
    <button type="button" className={button} disabled={rows.length >= (header ? 20 : 30)} onClick={() =>
      onChange([...rows, {id: crypto.randomUUID(), label:"", href:null, visible:true, order:(sorted.at(-1)?.order ?? -1) + 1}])}>
      Add {header ? "Custom " : ""}Link
    </button>
    </div>
  </div>;
}

function FooterColumns({ columns, onChange, locations }: {
  columns: ColumnSetting[]; onChange: (value: ColumnSetting[]) => void; locations: MainWebsiteNavigation["locations"];
}) {
  const remove = useContext(Removal);
  const sorted = ordered(columns);
  return <div className="space-y-2">
    {sorted.map((column, index) => {
      const field = `layout.columns.${columns.findIndex(item => item.id === column.id)}`;
      const patch = (values: Partial<ColumnSetting>) => onChange(columns.map(item => item.id === column.id ? { ...item, ...values } : item));
      return <div key={column.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-slate-200 px-3 py-2">
        <details className="min-w-[9rem] flex-1">
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">{column.label || "New column"}<ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="space-y-3 py-2">
            <Text label="Column heading" field={field + ".label"} value={column.label} onChange={label => patch({ label })} />
            {column.id === "locations" ? <p className="text-sm text-slate-600">{locations.map(item => item.label).join(", ")}</p>
              : <LinkRows rows={column.links} path={field + ".links"} onChange={links => patch({ links })} />}
          </div>
        </details>
        <Toggle label={`Show ${column.label || "column"}`} text={column.visible ? "Shown" : "Hidden"} checked={column.visible} onChange={visible => patch({ visible })} />
        <Reorder label={column.label || "column"} index={index} count={columns.length} onMove={to => onChange(move(sorted, index, to))} />
        <button type="button" className={button} aria-label={`Remove column ${column.label || "New column"}`}
          onClick={() => remove(column.label || "column", () => onChange(columns.filter(item => item.id !== column.id)))}>Remove Column</button>
      </div>;
    })}
    <button type="button" className={button} disabled={columns.length >= MAX_FOOTER_COLUMNS} onClick={() =>
      onChange([...columns, {id:crypto.randomUUID(), label:"", visible:true, order:(sorted.at(-1)?.order ?? -1) + 1, links:[]}])}>Add Column</button>
    <p className="text-xs text-slate-600">{columns.length} of {MAX_FOOTER_COLUMNS} navigation columns configured.</p>
    {columns.length === MAX_FOOTER_COLUMNS && <p className="text-xs text-slate-600">Remove an existing column to add a new one.</p>}
    {columns.length > MAX_FOOTER_COLUMNS && <p className="text-sm text-amber-800">This draft has more than four navigation columns. Remove extra columns before saving or publishing. Your saved columns remain available here.</p>}
  </div>;
}

async function write<T>(key: string, step: "draft" | "publish", version: number, content?: T): Promise<Snapshot<T>> {
  const response = await fetch(`/api/admin/website-chrome/${key}/${step}`, {
    method: step === "draft" ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expected_version: version, content }),
  });
  const data = await response.json();
  if (!response.ok) {
    const detail: unknown = data.detail;
    const fields: FieldErrors = {};
    if (Array.isArray(detail)) {
      for (const item of detail) {
        const field = item.loc?.filter((segment: string) => segment !== "body" && segment !== "content").join(".");
        if (field) fields[(key === "social" ? "social." : "layout.") + field] = item.msg;
      }
    }
    if (typeof detail === "string" && detail.startsWith("Logo must")) fields["layout.logo"] = detail;
    throw Object.assign(new Error(typeof detail === "string" ? detail : Array.isArray(detail) ? detail[0]?.msg ?? "Check the highlighted fields." : "Could not update website settings."), { fields });
  }
  return data;
}

function SocialRows({ value, onChange }: { value: SocialSettings; onChange: (value: SocialSettings) => void }) {
  const remove = useContext(Removal);
  const platforms = Object.keys(socialPlatforms) as (keyof typeof socialPlatforms)[];
  const links = value.links.map((link, index) => ({ ...link, order: link.order ?? index }));
  const rows = ordered(links);
  const update = (next: typeof links) => onChange({ links: next });
  return <div className="space-y-3">
    {!rows.length && <p className="text-sm text-slate-600">No social profiles configured.</p>}
    {rows.map((row, index) => {
      const source = links.findIndex(link => link.platform === row.platform);
      const patch = (data: Partial<typeof row>) => update(links.map((item, i) => i === source ? { ...item, ...data } : item));
      return <div key={row.platform} className="space-y-2 rounded-xl border border-slate-200 p-3">
        <div className="grid min-w-0 gap-3 sm:grid-cols-[1fr_2fr]">
          <label className="grid gap-1.5 text-sm font-medium">Platform
            <select className={input} value={row.platform} onChange={event => patch({ platform: event.target.value as typeof row.platform })}>
              {platforms.map(platform => <option key={platform} value={platform}
                disabled={platform !== row.platform && links.some(item => item.platform === platform)}>{socialPlatforms[platform]}</option>)}
            </select>
          </label>
          <Text label={socialPlatforms[row.platform] + " URL"} field={`social.links.${source}.href`} value={row.href} max={2000} onChange={href => patch({ href: href || null })} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle label={`Show ${socialPlatforms[row.platform]}`} checked={row.visible} onChange={visible => patch({ visible })} />
          <Reorder label={socialPlatforms[row.platform]} index={index} count={rows.length} onMove={to => update(move(rows, index, to))} />
          <button type="button" className={button} onClick={() => remove(socialPlatforms[row.platform], () => update(links.filter(link => link.platform !== row.platform)))}>Remove</button>
        </div>
      </div>;
    })}
    <button type="button" className={button} disabled={links.length >= 4} onClick={() => {
      const platform = platforms.find(option => !links.some(link => link.platform === option));
      if (platform) update([...links, { platform, href: null, visible: true, order: (rows.at(-1)?.order ?? -1) + 1 }]);
    }}>Add Social Platform</button>
    <p className="text-xs text-slate-600">{links.length} of 4 platforms configured.</p>
  </div>;
}

export function ChromeEditor({ section, initial, initialSocial, navigation, categories }: {
  section: "header" | "footer"; initial: Snapshot<LayoutSettings>; initialSocial: Snapshot<SocialSettings>;
  navigation: MainWebsiteNavigation; categories: Category[];
}) {
  const [content, setContent] = useState(initial.draft_content);
  const [snapshot, setSnapshot] = useState(initial);
  const [social, setSocial] = useState(initialSocial.draft_content);
  const [socialSnapshot, setSocialSnapshot] = useState(initialSocial);
  const [working, setWorking] = useState<"save" | "preview" | "publish" | null>(null);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [removal, setRemoval] = useState<{ label: string; action: () => void } | null>(null);
  const [publishLayout, setPublishLayout] = useState(false);
  const [publishSocial, setPublishSocial] = useState(false);
  const addCategory = useRef<HTMLDialogElement>(null);
  const removeDialog = useRef<HTMLDialogElement>(null);
  const confirm = useRef<HTMLDialogElement>(null);
  const leave = useRef<HTMLDialogElement>(null);
  const editor = useRef<HTMLElement>(null);
  const lock = useRef(false);
  const contentDirty = JSON.stringify(content) !== JSON.stringify(snapshot.draft_content);
  const socialDirty = JSON.stringify(social) !== JSON.stringify(socialSnapshot.draft_content);
  const hasChanges = contentDirty || socialDirty;
  const layoutPending = JSON.stringify(content) !== JSON.stringify(snapshot.published_content);
  const socialPending = JSON.stringify(social) !== JSON.stringify(socialSnapshot.published_content);
  const pending = layoutPending || socialPending;
  const name = section === "header" ? "Header" : "Footer";
  const header = "navigation" in content ? content : null;
  const footer = "columns" in content ? content : null;
  const availableCategories = categories.filter(category => !header?.navigation.some(item =>
    item.category_id ? item.category_id === category.id : item.category_slug === category.slug ||
      (["aesthetics", "wellness"].includes(item.id) && item.id === category.slug)
  ));
  const lastSaved = [snapshot.saved_at, socialSnapshot.saved_at].filter(Boolean).sort().at(-1);

  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!Object.keys(errors).length || working) return;
    const field = editor.current?.querySelector<HTMLElement>('fieldset [aria-invalid="true"]');
    for (let node = field?.closest("details"); node; node = node.parentElement?.closest("details") ?? null) node.open = true;
    field?.focus();
  }, [errors, working]);

  async function perform(action: "save" | "preview" | "publish") {
    if (lock.current) return;
    setError("");
    setErrors({});
    setNotice("");
    const fields: FieldErrors = {};
    if (action !== "publish" || publishLayout) {
      if (header?.email?.trim() && !validEmail(header.email.trim())) fields["layout.email"] = "Enter a valid email address.";
      if (header?.phone?.trim() && !validPhone(header.phone.trim())) fields["layout.phone"] = "Enter a phone number with 7 to 15 digits.";
    }
    if (action !== "publish" || publishSocial) social.links.forEach((link, index) => {
      if (link.href?.trim() && !visibleSocial({ links: [{ ...link, visible: true, href: link.href.trim() }] }).length) {
        fields[`social.links.${index}.href`] = "Enter a valid HTTPS profile URL.";
      }
    });
    if (Object.keys(fields).length) { setErrors(fields); setError("Check the highlighted fields."); return; }
    const popup = action === "preview" ? window.open("about:blank", "_blank") : null;
    if (action === "preview" && !popup) { setError("Allow pop-ups for this site and try Preview again."); return; }
    if (popup) popup.opener = null;
    lock.current = true;
    setWorking(action);
    try {
      const update = async <T,>(key: string, value: T, current: Snapshot<T>, dirty: boolean, shouldPublish: boolean, apply: (saved: Snapshot<T>) => void) => {
        let latest = current;
        if (dirty) { latest = await write(key, "draft", latest.version, value); apply(latest); }
        if (action === "publish" && shouldPublish) apply(await write<T>(key, "publish", latest.version));
      };
      if (action !== "publish" || publishLayout) await update(section, content, snapshot, contentDirty, layoutPending, saved => { setSnapshot(saved); setContent(saved.draft_content); });
      if (action !== "publish" || publishSocial) await update("social", social, socialSnapshot, socialDirty, socialPending, saved => { setSocialSnapshot(saved); setSocial(saved.draft_content); });
      if (popup) {
        if (popup.closed) throw new Error("The preview tab was closed. Click Preview to open it again.");
        popup.location.replace(`/admin/website-chrome/preview/${section}`);
      }
      setNotice(action === "publish" ? "Settings published." : action === "preview" ? "Draft preview opened." : "Draft saved.");
    } catch (failure) {
      popup?.close();
      setError(failure instanceof Error ? failure.message : "Could not update website settings.");
      setErrors((failure as { fields?: FieldErrors })?.fields ?? {});
    } finally {
      lock.current = false;
      setWorking(null);
    }
  }

  return <main ref={editor} className="min-h-screen bg-[#F5F7F9] px-4 pb-16 pt-6 text-[#0B253B] sm:px-8">
    <style>{".chrome-section { interpolate-size: allow-keywords } @media (prefers-reduced-motion: no-preference) { .chrome-section::details-content { block-size: 0; overflow: clip; transition: block-size .2s ease, content-visibility .2s allow-discrete } .chrome-section[open]::details-content { block-size: auto } } fieldset :is(input,textarea) { scroll-margin-top: 12rem }"}</style>
    <div className="mx-auto w-full max-w-[1440px] space-y-5">
      <Link href="/admin/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-[#286D6A] hover:underline" onNavigate={event => {
        if (hasChanges) { event.preventDefault(); leave.current?.showModal(); }
      }}><ArrowLeft size={16} aria-hidden="true" />Back to Dashboard</Link>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{name} Management</h1>
        <p className="mt-2 text-sm text-slate-600">{header ? "Edit your logo, menus and header links for the main website." : "Edit the brand information and links visitors see at the bottom of the website."}</p>
      </div>
      <div className="sticky top-0 z-30 -mx-1 rounded-2xl bg-[#F5F7F9] px-1 py-1">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-5">
          <div className="space-y-1">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${pending ? "bg-amber-50 text-amber-800" : "bg-[#E5F2F1] text-[#286D6A]"}`}>{pending ? "Draft" : "Published"}</span>
            <p className="text-xs text-slate-600">{hasChanges ? "Unsaved changes · " : ""}Last saved {lastSaved ? formatAdminDate(lastSaved) : "—"}</p>
            {snapshot.published_at && <p className="text-xs text-slate-600">Last published {formatAdminDate(snapshot.published_at)}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} disabled={Boolean(working) || !hasChanges} onClick={() => void perform("save")}><Save size={16} aria-hidden="true" />{working === "save" ? "Saving…" : "Save Draft"}</button>
            <button type="button" className={button} disabled={Boolean(working)} onClick={() => void perform("preview")}><Eye size={16} aria-hidden="true" />{working === "preview" ? "Preparing…" : "Preview"}</button>
            <button type="button" className={primary} disabled={Boolean(working) || !pending} onClick={() => {
              setPublishLayout(layoutPending); setPublishSocial(false); confirm.current?.showModal();
            }}><Upload size={16} aria-hidden="true" />{working === "publish" ? "Publishing…" : "Publish"}</button>
          </div>
        </div>
      </div>
      <LivePreview header={header} footer={footer} social={social} navigation={navigation} />
      <Errors.Provider value={errors}>
      <Removal.Provider value={(label, action) => { setRemoval({ label, action }); removeDialog.current?.showModal(); }}>
      <fieldset disabled={Boolean(working)} className="min-w-0 space-y-3">
        <Section title={header ? "Logo & Branding" : "Logo & Brand Information"} description="Update the logo and brand details visitors see." Icon={ImageIcon} open>
          <BrandLogo section={section} logo={content.logo} onChange={logo => setContent({...content, logo})} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Optional alternative text" field="layout.logo_alt" max={255} value={content.logo_alt} onChange={logo_alt => setContent({...content, logo_alt})} />
            <Text label="Logo navigation link" field="layout.logo_href" max={2000} value={content.logo_href}
              onChange={logo_href => {
                if (header) setContent({...header, logo_href});
                if (footer) setContent({...footer, logo_href: logo_href || null});
              }} />
          </div>
          {footer && <Text label="Brand description" field="layout.description" max={1000} multiline value={footer.description} onChange={description => setContent({...footer, description})} />}
        </Section>
        {header && <>
          <Section title="Top Bar Settings" description="Manage locations, contact details and social icons." Icon={MapPin}>
            <div className="space-y-2">
            <h3 className="text-sm font-semibold">Location Information</h3>
            <Toggle label="Show Top Bar" checked={header.top_visible} onChange={top_visible => setContent({...header, top_visible})} />
            <Text label="Location bar heading" field="layout.top_heading" value={header.top_heading} onChange={top_heading => setContent({...header, top_heading})} />
            <Toggle label="Show Locations" checked={header.locations_visible !== false} onChange={locations_visible => setContent({...header, locations_visible})} />
            <p className="text-sm text-slate-600">{navigation.locations.map(location => location.label).join(", ")}</p>
            </div>
            <div className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold">Contact Information</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Text label="Email address" field="layout.email" value={header.email} max={254} onChange={email => setContent({...header, email})} />
                <Toggle label="Show Email" checked={Boolean(header.email_visible)} onChange={email_visible => setContent({...header, email_visible})} /></div>
              <div><Text label="Phone number" field="layout.phone" value={header.phone} max={40} onChange={phone => setContent({...header, phone})} />
                <Toggle label="Show Phone Number" checked={Boolean(header.phone_visible)} onChange={phone_visible => setContent({...header, phone_visible})} /></div>
            </div>
            </div>
            <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F5F7F9] p-3 sm:p-4">
              <h3 className="text-sm font-semibold">Social Media</h3>
              <p className="text-xs text-slate-600">These profiles are shared by the header and footer.</p>
              <Toggle label="Show Social Icons" checked={header.social_visible} onChange={social_visible => setContent({...header, social_visible})} />
              <SocialRows value={social} onChange={setSocial} />
            </div>
          </Section>
          <Section title="Navigation Menu" description="Edit labels, show or hide items, and arrange their order." Icon={ListTree}>
            <LinkRows rows={header.navigation} path="layout.navigation" onChange={navigation => setContent({...header, navigation})} navigation={navigation}
              addCategory={() => { setCategoryId(""); addCategory.current?.showModal(); }} />
          </Section>
          <Section title="Header Button" description="Edit the header button label and where it leads." Icon={Link2}>
            <Toggle label="Show Button" checked={header.cta_visible} onChange={cta_visible => setContent({...header, cta_visible})} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label="Button label" field="layout.cta_label" value={header.cta_label} onChange={cta_label => setContent({...header, cta_label})} />
              <Text label="Navigation Link" field="layout.cta_href" max={2000} value={header.cta_href} onChange={cta_href => setContent({...header, cta_href: cta_href || null})} />
            </div>
          </Section>
        </>}
        {footer && <Section title="Footer Columns & Links" description="Manage column headings, links and their display order." Icon={PanelBottom}>
          {"columns" in snapshot.published_content && snapshot.published_content.columns.length > MAX_FOOTER_COLUMNS &&
            <p className="text-sm text-amber-800">The published configuration has extra columns. The site displays up to four. Save and publish a corrected draft to apply your preferred columns.</p>}
          <FooterColumns columns={footer.columns} locations={navigation.locations} onChange={columns => setContent({...footer, columns})} />
        </Section>}
        {footer && <Section title="Social Media" description="These profiles are shared by the header and footer." Icon={Share2}>
          <Toggle label="Show Social Icons in Footer" checked={footer.social_visible !== false}
            onChange={social_visible => setContent({...footer, social_visible})} />
          <SocialRows value={social} onChange={setSocial} />
        </Section>}
        {footer && <Section title="Copyright" description="Manage the copyright notice and developer credit." Icon={CircleCheck}>
          <Toggle label="Show copyright" checked={footer.copyright_visible} onChange={copyright_visible => setContent({...footer, copyright_visible})} />
          <Text label="Copyright text" field="layout.copyright" max={300} value={footer.copyright} onChange={copyright => setContent({...footer, copyright})} />
          <p className="text-xs text-slate-600">Use {"{year}"} to display the current year.</p>
          <Toggle label="Show developer credit" checked={footer.credit_visible} onChange={credit_visible => setContent({...footer, credit_visible})} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Developer credit" field="layout.credit_label" value={footer.credit_label} onChange={credit_label => setContent({...footer, credit_label})} />
            <Text label="Developer website link" field="layout.credit_href" max={2000} value={footer.credit_href} onChange={credit_href => setContent({...footer, credit_href: credit_href || null})} />
          </div>
        </Section>}
      </fieldset>
      </Removal.Provider>
      </Errors.Provider>
    </div>
    {error && <div role="alert" className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 shadow-lg">
      {error}<button type="button" className={button} onClick={() => setError("")}>Dismiss</button>
    </div>}
    {notice && <div role="status" className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-xl border border-[#C3E5E2] bg-white px-4 py-3 text-sm font-medium text-[#286D6A] shadow-lg"><CircleCheck size={18} aria-hidden="true" />{notice}</div>}
    <dialog ref={confirm} aria-labelledby="chrome-publish-title" className="m-auto w-[min(92vw,28rem)] space-y-4 rounded-2xl bg-white p-6 text-[#0B253B] shadow-xl backdrop:bg-[#0B253B]/50">
      <h2 id="chrome-publish-title" className="text-xl font-semibold">Publish website settings?</h2>
      <p className="text-sm text-slate-600">Choose which changes to publish.</p>
      {layoutPending && <Toggle label={`Publish ${name} changes`} checked={publishLayout} onChange={setPublishLayout} />}
      {socialPending && <Toggle label="Publish shared social changes to both header and footer" checked={publishSocial} onChange={setPublishSocial} />}
      <div className="flex justify-end gap-2"><button type="button" className={button} onClick={() => confirm.current?.close()}>Cancel</button>
        <button type="button" className={primary} disabled={!publishLayout && !publishSocial} onClick={() => { confirm.current?.close(); void perform("publish"); }}>Confirm Publish</button></div>
    </dialog>
    <dialog ref={addCategory} aria-labelledby="add-category-title" className="m-auto w-[min(92vw,28rem)] space-y-4 rounded-2xl bg-white p-6 text-[#0B253B] shadow-xl backdrop:bg-[#0B253B]/50">
      <h2 id="add-category-title" className="text-xl font-semibold">Add Treatment Category</h2>
      <label className="grid gap-1 text-sm font-medium">Select Main Category
        <select value={categoryId} onChange={event => setCategoryId(event.target.value)} className={input}>
          <option value="">{availableCategories.length ? "Choose a category" : "No additional categories available"}</option>
          {availableCategories.map(category => <option key={category.id} value={category.id}>{category.label}</option>)}
        </select>
      </label>
      <div className="flex justify-end gap-2"><button type="button" className={button} onClick={() => addCategory.current?.close()}>Cancel</button>
        <button type="button" className={primary} disabled={!categoryId} onClick={() => {
          const category = availableCategories.find(item => String(item.id) === categoryId);
          if (header && category && header.navigation.length < 20) setContent({ ...header, navigation: [...header.navigation,
            { id: crypto.randomUUID(), category_id: category.id, label: category.label, href: null, visible: true, order: (ordered(header.navigation).at(-1)?.order ?? -1) + 1 }] });
          addCategory.current?.close();
        }}>Add Category</button></div>
    </dialog>
    <dialog ref={removeDialog} aria-labelledby="remove-item-title" className="m-auto w-[min(92vw,28rem)] space-y-4 rounded-2xl bg-white p-6 text-[#0B253B] shadow-xl backdrop:bg-[#0B253B]/50">
      <h2 id="remove-item-title" className="text-xl font-semibold">Remove {removal?.label}?</h2>
      <p className="text-sm text-slate-600">This removes the item from this configuration. Linked pages, treatments and location records remain available.</p>
      <div className="flex justify-end gap-2"><button type="button" className={button} onClick={() => removeDialog.current?.close()}>Cancel</button>
        <button type="button" className={primary} onClick={() => { removal?.action(); removeDialog.current?.close(); }}>Remove Item</button></div>
    </dialog>
    <dialog ref={leave} aria-labelledby="chrome-leave-title" className="m-auto w-[min(92vw,28rem)] space-y-4 rounded-2xl bg-white p-6 text-[#0B253B] shadow-xl backdrop:bg-[#0B253B]/50">
      <h2 id="chrome-leave-title" className="text-xl font-semibold">Leave with unsaved changes?</h2>
      <p className="text-sm text-slate-600">Save your draft if you want to keep these edits.</p>
      <div className="flex justify-end gap-2"><button type="button" className={button} onClick={() => leave.current?.close()}>Stay</button>
        <Link className={primary} href="/admin/dashboard">Discard and leave</Link></div>
    </dialog>
  </main>;
}
