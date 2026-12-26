import type { BlogDocument } from "@/lib/cms/blog-types";

export type Status = "draft" | "published" | "unpublished" | "archived";
export type Category = { id: number; name: string; slug: string; parent_id: number | null; is_active: boolean };
type Enabled = { enabled: boolean };
type CTA = { show_cta?: boolean | null; cta_label?: string | null; cta_destination?: string | null };
type Editorial = Enabled & CTA & { heading: string | null; content: BlogDocument | null; image_id: number | null; image_alt: string | null };
export type AccordionPanel = CTA & { title: string; expanded_heading?: string | null; content: BlogDocument | null; display_order: number };
export type TreatmentStep = { title: string; description: string; display_order: number };
export const newPanel = (): AccordionPanel => ({ title: "", expanded_heading: null, content: null, display_order: 0, show_cta: false, cta_label: null });
export function visibleCTA(show: boolean | null | undefined, label: string | null | undefined): boolean {
  return show ?? Boolean(label?.trim());
}
export function validNavigationLink(value: string | null | undefined): boolean {
  let current = value?.trim() ?? "";
  if (!current || current.length > 2000 || /\s|%(?![\da-f]{2})/i.test(current)) return false;
  for (let depth = 0; depth < 4; depth++) {
    if ([...current].some((char) => char === "\\" || char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return false;
    if (current.startsWith("/")) {
      if (current.startsWith("//") || current.split("/").some((part) => part === "." || part === "..")) return false;
    } else {
      try {
        if (!/^https:\/\/[^/]/i.test(current)) return false;
        const url = new URL(current);
        if (!url.hostname || url.username || url.password || url.port === "0") return false;
      } catch { return false; }
    }
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) return true;
      current = decoded;
    } catch { return false; }
  }
  return false;
}
export function normalizeTreatment(content: TreatmentContent): TreatmentContent {
  const { hero, overview, details, accordion, final_cta } = content.sections;
  const panels = [...accordion.items].sort((a, b) => a.display_order - b.display_order);
  while (panels.length < 4) panels.push(newPanel());
  return { ...content, sections: {
    ...content.sections,
    hero: { ...hero, show_cta: visibleCTA(hero.show_cta, hero.cta_label) },
    overview: { ...overview, show_cta: visibleCTA(overview.show_cta, overview.cta_label), cta_label: overview.cta_label ?? null },
    details: { ...details, show_cta: visibleCTA(details.show_cta, details.cta_label), cta_label: details.cta_label ?? null },
    accordion: { ...accordion, items: panels.map((panel, display_order) => ({
      ...panel, display_order, show_cta: visibleCTA(panel.show_cta, panel.cta_label), cta_label: panel.cta_label ?? null,
    })) },
    final_cta: { ...final_cta, show_cta: visibleCTA(final_cta.show_cta, final_cta.button_label) },
  } };
}
export const newStep = (): TreatmentStep => ({ title: "", description: "", display_order: 0 });
export function orderedSteps(steps: (TreatmentStep | string)[]): TreatmentStep[] {
  return steps.map((step, index) => typeof step === "string" ? {
    title: `Step ${index + 1}`, description: step, display_order: index,
  } : step).sort((a, b) => a.display_order - b.display_order);
}
export type Sections = {
  hero: Enabled & CTA & { heading: string | null; description: string | null; desktop_image_id: number | null; mobile_image_id: number | null; cta_label: string | null; cta_destination: string | null };
  overview: Editorial;
  accordion: Enabled & { background_image_id: number | null; items: AccordionPanel[] };
  details: Editorial;
  getting_started: Enabled & { heading: string | null; content: string | null; steps: (TreatmentStep | string)[]; form_heading: string | null; form_text: string | null; cta_label: string | null };
  faq: Enabled & { heading: string | null; items: { question: string; answer: string; display_order: number }[] };
  final_cta: Enabled & { show_cta?: boolean | null; heading: string | null; description: string | null; button_label: string | null; button_destination: string | null };
};
export type TreatmentContent = {
  name: string; slug: string; subcategory_id: number; short_description?: string; display_order: number; is_active: boolean;
  sections: Sections;
  seo: { meta_title: string | null; meta_description: string | null; canonical_url?: string | null; social_title: string | null; social_description: string | null; social_image_id: number | null; allow_indexing: boolean };
};
export type PublishedTreatmentContent = Omit<TreatmentContent, "sections"> & { sections: Partial<Sections> };
export type Treatment = { id: number; status: Status; version: number; published_version: number | null; updated_at: string; draft_content: TreatmentContent; published_content: Pick<TreatmentContent, "slug" | "is_active" | "subcategory_id"> | null };
export type TreatmentList = { items: Treatment[]; total: number; page: number; page_size: number };

export const sectionLabels = {
  hero: "Hero Banner", overview: "Treatment Overview", accordion: "Horizontal Accordion", details: "Treatment Details",
  getting_started: "Getting Started and Enquiry Form", faq: "FAQ", final_cta: "Final CTA",
} satisfies Record<keyof Sections, string>;
export const sectionKeys = Object.keys(sectionLabels) as (keyof Sections)[];
const editorial: Editorial = { enabled: false, heading: null, content: null, image_id: null, image_alt: null };
export const emptyTreatment: TreatmentContent = {
  name: "", slug: "", subcategory_id: 0, short_description: "", display_order: 0, is_active: true,
  sections: {
    hero: { enabled: true, heading: null, description: null, desktop_image_id: null, mobile_image_id: null, cta_label: null, cta_destination: null },
    overview: { ...editorial }, accordion: { enabled: false, background_image_id: null, items: Array.from({ length: 4 }, (_, display_order) => ({ ...newPanel(), display_order })) }, details: { ...editorial },
    getting_started: { enabled: false, heading: null, content: null, steps: Array.from({ length: 3 }, (_, display_order) => ({ ...newStep(), display_order })), form_heading: null, form_text: null, cta_label: null },
    faq: { enabled: false, heading: null, items: [] },
    final_cta: { enabled: false, heading: null, description: null, button_label: null, button_destination: null },
  },
  seo: { meta_title: null, meta_description: null, social_title: null, social_description: null, social_image_id: null, allow_indexing: true },
};

export function actionsFor(row: Treatment) {
  if (row.status === "archived") return ["restore"];
  if (row.status !== "published") return ["publish", "archive"];
  const hasDraftChanges = row.published_version !== null && row.version > row.published_version + 1;
  return hasDraftChanges ? ["publish", "unpublish", "archive"] : ["unpublish", "archive"];
}
