"use client";

import BlogRichTextEditor from "@/components/admin/blogs/BlogRichTextEditor";
import MediaField from "@/components/admin/media/MediaField";
import Image from "next/image";
import { useState } from "react";
import { getMediaPreviewUrl } from "@/lib/cms/media-utils";
import type { BlogContentNode, BlogDocument } from "@/lib/cms/blog-types";
import { newStep, orderedSteps, sectionKeys, sectionLabels, validNavigationLink, visibleCTA, type AccordionPanel, type Sections } from "./treatment-types";

export const inputClass = "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-teal-700";
export const buttonClass = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50";
const blankDocument: BlogDocument = { type: "doc", content: [{ type: "paragraph" }] };
export function hasText(node: BlogContentNode | null | undefined): boolean {
  return Boolean(node?.text?.trim() || node?.content?.some(hasText));
}

export function TextField({ label, value, onChange, max = 200, multiline = false, count = false, disabled = false, error }: {
  label: string; value: string | null; onChange: (value: string) => void; max?: number; multiline?: boolean; count?: boolean; disabled?: boolean; error?: string;
}) {
  const props = { value: value ?? "", maxLength: max, className: inputClass, disabled, "aria-invalid": error ? true : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value) };
  return <label data-field={label} className="grid min-w-0 gap-1 text-sm">{label}{multiline ? <textarea rows={3} {...props} /> : <input {...props} />}
    {error && <span className="text-sm text-red-700">{error}</span>}
    {count && <span className="text-xs text-slate-500">{value?.length ?? 0}/{max}</span>}</label>;
}

export function ImageField({ label, id, onChange, customAlt }: { label: string; id: number | null; onChange: (value: number | null) => void; customAlt?: string | null }) {
  return <div data-field={label}><MediaField label={label} scope="global" optional compact customAlt={customAlt} value={id ? `/api/media/${id}` : null}
    onChange={(_, media) => onChange(media?.id ?? null)} /></div>;
}

function Rich({ label, value, onChange }: { label: string; value: BlogDocument | null; onChange: (value: BlogDocument | null) => void }) {
  return <div data-field={label} className="min-w-0"><p className="mb-2 text-sm font-medium">{label}</p>
    <BlogRichTextEditor compact allowInlineImages={false} value={value ?? blankDocument} onChange={(document) => onChange(hasText(document) ? document : null)} /></div>;
}

const descriptions = {
  hero: "Opening heading, imagery and call to action.", overview: "Introductory content and supporting image.",
  accordion: "Interactive panels with ordered treatment content.", details: "The main treatment information and image.",
  getting_started: "The heading and steps beside the shared enquiry form.", faq: "Ordered questions and answers.", final_cta: "Closing message and action.",
} satisfies Record<keyof Sections, string>;

function CTAFields({ show, label, destination, onToggle, onLabel, onDestination }: {
  show: boolean | null | undefined; label: string | null | undefined; onToggle: (enabled: boolean) => void; onLabel: (value: string) => void;
  destination: string | null | undefined; onDestination: (value: string) => void;
}) {
  return <div className="grid gap-2">
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-teal-700"
      checked={visibleCTA(show, label)} onChange={(event) => onToggle(event.target.checked)} /> Show CTA</label>
    {visibleCTA(show, label) && <>
      <TextField label="CTA label" value={label ?? null} onChange={onLabel} />
      <TextField label="Navigation Link" value={destination ?? null} max={2000} onChange={onDestination}
        error={destination?.trim() && !validNavigationLink(destination) ? "Enter an HTTPS URL or an internal path starting with /." : undefined} />
    </>}
  </div>;
}

export function sectionIssues(sections: Sections, key: keyof Sections): string[] {
  const { hero, overview, accordion, details, getting_started: start, faq, final_cta: cta } = sections;
  const missing = (fields: Record<string, string | number | boolean | null>) =>
    Object.entries(fields).filter(([, value]) => typeof value === "string" ? !value.trim() : !value).map(([label]) => label);
  const ctaReady = (show: boolean | null | undefined, label: string | null | undefined) => !visibleCTA(show, label) || Boolean(label?.trim());
  switch (key) {
    case "hero": return missing({ Heading: hero.heading, Description: hero.description, "Desktop image": hero.desktop_image_id,
      "Mobile image": hero.mobile_image_id, "CTA label": ctaReady(hero.show_cta, hero.cta_label), "Navigation Link": !visibleCTA(hero.show_cta, hero.cta_label) || validNavigationLink(hero.cta_destination) });
    case "overview":
    case "details": {
      const section = key === "overview" ? overview : details;
      return missing({ Heading: section.heading, Content: hasText(section.content), "Section image": section.image_id,
        "CTA label": ctaReady(section.show_cta, section.cta_label), "Navigation Link": !visibleCTA(section.show_cta, section.cta_label) || validNavigationLink(section.cta_destination) });
    }
    case "accordion": return [
      ...missing({ "Accordion background": accordion.background_image_id, "Exactly four panels": accordion.items.length === 4 }),
      ...[...accordion.items].sort((a, b) => a.display_order - b.display_order).flatMap((item, index) =>
        missing({ [`Panel ${index + 1} Vertical display title`]: item.title, [`Panel ${index + 1} Item content`]: hasText(item.content),
          [`Panel ${index + 1} CTA label`]: ctaReady(item.show_cta, item.cta_label),
          [`Panel ${index + 1} Navigation Link`]: !visibleCTA(item.show_cta, item.cta_label) || validNavigationLink(item.cta_destination) })),
    ];
    case "getting_started": return [
      ...missing({ Heading: start.heading, "At least one step": start.steps.length > 0 }),
      ...orderedSteps(start.steps).flatMap((step, index) =>
        missing({ [`Step ${index + 1} title`]: step.title, [`Step ${index + 1} description`]: step.description })),
    ];
    case "faq": return [
      ...missing({ "Section heading": faq.heading, "At least one question": faq.items.length > 0 }),
      ...[...faq.items].sort((a, b) => a.display_order - b.display_order).flatMap((item, index) =>
        missing({ [`Question ${index + 1}`]: item.question, [`Answer ${index + 1}`]: item.answer })),
    ];
    case "final_cta": return missing({ Heading: cta.heading, Description: cta.description,
      "CTA label": ctaReady(cta.show_cta, cta.button_label), "Navigation Link": !visibleCTA(cta.show_cta, cta.button_label) || validNavigationLink(cta.button_destination) });
  }
}

type SectionKey = keyof Sections;

export function PageContent({ sections, onChange, selected, onSelect, onToggle, onSEO, onGeneral, showValidation, sectionError }: {
  sections: Sections; onChange: (sections: Sections) => void; selected: SectionKey | null;
  onSelect: (key: SectionKey) => void; onToggle: (key: SectionKey, enabled: boolean) => void;
  onSEO: () => void; onGeneral: () => void; showValidation: boolean; sectionError: { key: SectionKey; message: string } | null;
}) {
  const count = sectionKeys.filter((key) => sections[key].enabled).length;
  const index = selected ? sectionKeys.indexOf(selected) : -1;
  const label = (key: SectionKey, position: number) => `${String(position + 1).padStart(2, "0")} ${sectionLabels[key]}`;
  const status = (key: SectionKey) => {
    if (!sections[key].enabled) return "Disabled";
    const incomplete = sectionIssues(sections, key).length > 0;
    if (sectionError?.key === key || (showValidation && incomplete)) return "Validation error";
    return incomplete ? "Needs required content" : "Ready";
  };
  const issues = selected && sections[selected].enabled ? sectionIssues(sections, selected) : [];
  return <div className="grid min-w-0 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
    <div className="min-w-0 self-start lg:sticky lg:top-[var(--treatment-header-offset,9rem)]">
      <p className="mb-2 text-sm font-semibold">{count} of {sectionKeys.length} sections enabled</p>
      <nav aria-label="Treatment sections" className="hidden gap-2 lg:grid">
        {sectionKeys.map((key, position) => <div key={key} className={`relative rounded-lg border ${selected === key ? "border-teal-700 bg-teal-50" : "border-slate-200 hover:bg-slate-50"}`}>
          <button type="button" aria-current={selected === key ? "true" : undefined} className="w-full rounded-lg py-2 pl-3 pr-10 text-left text-sm focus-visible:outline-2 focus-visible:outline-teal-700" onClick={() => onSelect(key)}>
            <span className="block font-semibold">{label(key, position)}</span>
            <span className={`block text-xs ${status(key) === "Validation error" ? "text-red-700" : "text-slate-600"}`}>{status(key)}</span>
          </button>
          <input type="checkbox" aria-label={`Enable ${sectionLabels[key]}`} className="absolute right-3 top-1/2 size-4 -translate-y-1/2 accent-teal-700" checked={sections[key].enabled}
            onChange={(event) => onToggle(key, event.target.checked)} />
        </div>)}
      </nav>
      <div className="space-y-2 lg:hidden">
        <label className="grid gap-1 text-sm">Section
          <select className={inputClass} value={selected ?? ""} onChange={(event) => {
            const key = sectionKeys.find((item) => item === event.target.value);
            if (key) onSelect(key);
          }}>
            <option value="" disabled>Choose a section</option>
            {sectionKeys.map((key, position) => <option key={key} value={key}>{label(key, position)} · {status(key)}</option>)}
          </select>
        </label>
        {selected && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={sections[selected].enabled} className="size-4 accent-teal-700" onChange={(event) => onToggle(selected, event.target.checked)} />
          Enable {sectionLabels[selected]}
        </label>}
      </div>
    </div>
    <div className="min-w-0 space-y-4">
      {!selected ? <div className="rounded-lg bg-slate-50 p-4 text-sm">
        <p className="font-semibold">No sections enabled</p>
        <p className="mt-1 text-slate-600">Choose a section to review it, or enable one to start editing.</p>
        <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={buttonClass} onClick={onGeneral}>Back to General Information</button>
          <button type="button" className={buttonClass} onClick={onSEO}>Continue to SEO Settings</button></div>
      </div> : <>
        <header><h2 className="text-xl font-semibold">{label(selected, index)}</h2><p className="text-sm text-slate-600">{descriptions[selected]}</p></header>
        {sections[selected].enabled ? <>
          {sectionError?.key === selected && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{sectionError.message}</p>}
          {showValidation && issues.length > 0 && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
            <p className="font-semibold">Required before publishing</p>
            <ul className="ml-5 list-disc">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
          </div>}
          <p className="text-xs text-slate-600">Fields are required for publishing unless marked optional.</p>
          <SectionFields selected={selected} sections={sections} onChange={onChange} />
        </> : <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-3 text-sm">
          <p className="flex-1 text-slate-600">This section is disabled. Its saved content is retained.</p>
          <button type="button" className={buttonClass} onClick={() => onToggle(selected, true)}>Enable and Edit Section</button>
        </div>}
        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-4">
          <button type="button" className={buttonClass} onClick={() => index === 0 ? onGeneral() : onSelect(sectionKeys[index - 1])}>{index === 0 ? "Back to General Information" : "Previous Section"}</button>
          {index === sectionKeys.length - 1
            ? <button type="button" className={buttonClass} onClick={onSEO}>Continue to SEO Settings</button>
            : <button type="button" className={buttonClass} onClick={() => onSelect(sectionKeys[index + 1])}>Next Section</button>}
        </div>
      </>}
    </div>
  </div>;
}

function OrderedItems<T>({ items, onChange, make, max, label, title, render }: {
  items: T[]; onChange: (items: T[]) => void; make: () => T; max: number; label: string; title?: (item: T) => string; render: (item: T, update: (item: T) => void) => React.ReactNode;
}) {
  function move(index: number, offset: number) {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return <div className="grid min-w-0 gap-3">{items.map((item, index) => <details key={index} data-item={`${label}-${index + 1}`} className="min-w-0 rounded-lg border border-slate-200 p-3">
    <summary className="cursor-pointer break-words text-sm font-semibold">{label} {String(index + 1).padStart(2, "0")}{title?.(item) ? ` — ${title(item)}` : ""}</summary>
    <div className="mt-3 grid gap-3">
    <div className="flex flex-wrap items-center gap-2">
      <button className={buttonClass} type="button" disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
      <button className={buttonClass} type="button" disabled={index === items.length - 1} onClick={() => move(index, 1)}>Move down</button>
      <button className={buttonClass} type="button" onClick={() => onChange(items.filter((_, position) => position !== index))}>Remove {label}</button>
    </div>
    {render(item, (value) => onChange(items.map((old, position) => position === index ? value : old)))}
    </div>
  </details>)}
  <button type="button" className={`${buttonClass} justify-self-start`} disabled={items.length >= max} onClick={() => onChange([...items, make()])}>Add {label.toLowerCase()}</button></div>;
}

function FixedPanels({ panels, onChange }: { panels: AccordionPanel[]; onChange: (panels: AccordionPanel[]) => void }) {
  const [keep, setKeep] = useState<number[]>([]);
  const [initialPanel] = useState(() => Math.max(0, panels.findIndex((panel) =>
    !panel.title.trim() || !hasText(panel.content) || (visibleCTA(panel.show_cta, panel.cta_label) && (!panel.cta_label?.trim() || !validNavigationLink(panel.cta_destination)))
  )));
  if (panels.length > 4) return <fieldset data-field="Exactly four panels" className="grid gap-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
    <legend className="px-1 font-semibold">Resolve extra legacy panels</legend>
    <p>Select four panels to keep. The other panels will be removed from the draft only when you save it.</p>
    {panels.map((panel, index) => <label key={index} className="flex items-center gap-2">
      <input type="checkbox" checked={keep.includes(index)} disabled={keep.length >= 4 && !keep.includes(index)}
        onChange={(event) => setKeep(event.target.checked ? [...keep, index] : keep.filter((item) => item !== index))} />
      Panel {index + 1} — {panel.title || panel.expanded_heading || "Untitled"}
    </label>)}
    <button type="button" className={`${buttonClass} justify-self-start`} disabled={keep.length !== 4} onClick={() => {
      if (window.confirm("Keep these four panels and remove the remaining panels from this draft?")) {
        onChange(panels.filter((_, index) => keep.includes(index)));
        setKeep([]);
      }
    }}>Keep selected four</button>
  </fieldset>;
  return <div className="grid gap-3">{panels.map((panel, index) => {
    const update = (patch: Partial<AccordionPanel>) => onChange(panels.map((item, position) => position === index ? { ...item, ...patch } : item));
    return <details key={index} data-panel={index + 1} open={initialPanel === index} className="min-w-0 rounded-lg border border-slate-200 p-3">
      <summary className="cursor-pointer break-words text-sm font-semibold">Panel {String(index + 1).padStart(2, "0")}{panel.title ? ` — ${panel.title}` : ""}</summary>
      <div className="mt-3 grid gap-3">
        <TextField label="Vertical display title" value={panel.title} onChange={(title) => update({ title })} />
        <TextField label="Expanded heading (optional)" value={panel.expanded_heading ?? null} onChange={(expanded_heading) => update({ expanded_heading: expanded_heading || null })} />
        <Rich label="Item content" value={panel.content} onChange={(content) => update({ content })} />
        <CTAFields destination={panel.cta_destination} onDestination={(value) => update({ cta_destination: value || null })} show={panel.show_cta} label={panel.cta_label} onToggle={(show_cta) => update({ show_cta })} onLabel={(cta_label) => update({ cta_label })} />
      </div>
    </details>;
  })}</div>;
}

function SectionFields({ selected, sections, onChange }: { selected: keyof Sections; sections: Sections; onChange: (sections: Sections) => void }) {
  const h = sections.hero, a = sections.accordion, g = sections.getting_started, f = sections.faq, c = sections.final_cta;
  const panels = [...a.items].sort((first, second) => first.display_order - second.display_order);
  const questions = [...f.items].sort((first, second) => first.display_order - second.display_order);
  const set = <K extends keyof Sections>(key: K, patch: Partial<Sections[K]>) => onChange({ ...sections, [key]: { ...sections[key], ...patch } });
  const text = (label: string, value: string | null, change: (value: string | null) => void, max = 200, multiline = false) =>
    <TextField label={label} value={value} onChange={(value) => change(value || null)} max={max} multiline={multiline} />;
  const area = (key: keyof Sections, children: React.ReactNode) => selected === key && <div className="grid min-w-0 gap-4">{children}</div>;
  const editorial = (key: "overview" | "details") => {
    const section = sections[key];
    return area(key, <>
      {text("Heading", section.heading, (heading) => set(key, { heading }))}
      <Rich label="Content" value={section.content} onChange={(content) => set(key, { content })} />
      <ImageField label="Section image" id={section.image_id} customAlt={section.image_alt ?? null} onChange={(image_id) => set(key, { image_id })} />
      {text("Image Alternative Text (Optional)", section.image_alt, (image_alt) => set(key, { image_alt }), 255)}
      <CTAFields destination={section.cta_destination} onDestination={(value) => set(key, { cta_destination: value || null })} show={section.show_cta} label={section.cta_label} onToggle={(show_cta) => set(key, { show_cta })} onLabel={(cta_label) => set(key, { cta_label })} />
    </>);
  };
  return <div className="grid min-w-0 gap-5">
    {area("hero", <>
      {text("Heading", h.heading, (heading) => set("hero", { heading }))}
      {text("Description", h.description, (description) => set("hero", { description }), 4000, true)}
      <div className="grid gap-3 md:grid-cols-2">
        <ImageField label="Desktop image" id={h.desktop_image_id} onChange={(desktop_image_id) => set("hero", { desktop_image_id })} />
        <ImageField label="Mobile image" id={h.mobile_image_id} onChange={(mobile_image_id) => set("hero", { mobile_image_id })} />
      </div>
      <CTAFields destination={h.cta_destination} onDestination={(value) => set("hero", { cta_destination: value || null })} show={h.show_cta} label={h.cta_label} onToggle={(show_cta) => set("hero", { show_cta })} onLabel={(cta_label) => set("hero", { cta_label })} />
    </>)}
    {editorial("overview")}
    {area("accordion", <>
      <ImageField label="Accordion background" id={a.background_image_id} onChange={(background_image_id) => set("accordion", { background_image_id })} />
      {panels.length === 4 && <div className="relative isolate overflow-hidden rounded-lg bg-[#0B253B] text-white">
        {a.background_image_id && <Image src={getMediaPreviewUrl(a.background_image_id)} alt="" fill unoptimized className="-z-10 object-cover opacity-40" />}
        <div className="grid grid-cols-4">{panels.map((item, index) => <div key={index} className="grid min-h-24 min-w-0 place-items-center border border-white/35 p-2 text-center text-xs [overflow-wrap:anywhere]">{item.title || `Panel ${String(index + 1).padStart(2, "0")}`}</div>)}</div>
      </div>}
      <FixedPanels panels={panels} onChange={(items) => set("accordion", { items: items.map((item, display_order) => ({ ...item, display_order })) })} />
    </>)}
    {editorial("details")}
    {area("getting_started", <>
      {text("Heading", g.heading, (heading) => set("getting_started", { heading }))}
      {text("Supporting description (optional)", g.content, (content) => set("getting_started", { content }), 4000, true)}
      <OrderedItems label="Step" max={10} items={orderedSteps(g.steps)} make={newStep} onChange={(steps) => set("getting_started", { steps: steps.map((step, display_order) => ({ ...step, display_order })) })}
        render={(step, update) => <><TextField label="Step title" value={step.title} onChange={(title) => update({ ...step, title })} />
          <TextField label="Step description" value={step.description} max={4000} multiline onChange={(description) => update({ ...step, description })} /></>} />
      <aside className="rounded-lg bg-teal-50 p-4 text-sm"><p className="font-semibold">Shared Enquiry Form</p><p className="mt-1">The enquiry form is shared across treatment pages. Form configuration and email integration will be managed through Global Settings in a later phase.</p></aside>
    </>)}
    {area("faq", <>
      {text("Section heading", f.heading, (heading) => set("faq", { heading }))}
      <OrderedItems label="FAQ" title={(item) => item.question} max={30} items={questions} make={() => ({ question: "", answer: "", display_order: 0 })}
        onChange={(items) => set("faq", { items: items.map((item, display_order) => ({ ...item, display_order })) })}
        render={(item, update) => <><TextField label="Question" value={item.question} onChange={(question) => update({ ...item, question })} />
          <TextField label="Answer" value={item.answer} max={4000} multiline onChange={(answer) => update({ ...item, answer })} /></>} />
    </>)}
    {area("final_cta", <>
      {text("Heading", c.heading, (heading) => set("final_cta", { heading }))}
      {text("Description", c.description, (description) => set("final_cta", { description }), 4000, true)}
      <CTAFields destination={c.button_destination} onDestination={(value) => set("final_cta", { button_destination: value || null })} show={c.show_cta} label={c.button_label} onToggle={(show_cta) => set("final_cta", { show_cta })} onLabel={(button_label) => set("final_cta", { button_label })} />
    </>)}
  </div>;
}
