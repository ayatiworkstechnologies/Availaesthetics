import type {
  ApiErrorBody,
  BlogContentNode,
  BlogDocument,
  BlogPostContent,
} from "./blog-types";

export const EMPTY_BLOG_DOCUMENT: BlogDocument = {
  type: "doc",
  content: [{ type: "paragraph", content: [] }],
};

export const EMPTY_BLOG_CONTENT: BlogPostContent = {
  title: "",
  slug: "",
  category_id: 0,
  author_id: 0,
  short_description: "",
  cover_image: "",
  cover_image_alt: "",
  article_content: EMPTY_BLOG_DOCUMENT,
  is_featured: false,
  show_on_homepage: false,
  homepage_sort_order: null,
  seo_title: null,
  meta_description: null,
  canonical_url: null,
  original_legacy_url: null,
  social_image: null,
  social_links: [],
  comments_enabled: false,
};

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}

export function mediaIdFromPath(value: string | null): number | null {
  const match = value?.match(/^\/api\/media\/([1-9]\d*)$/);
  return match ? Number(match[1]) : null;
}

export function formatAdminDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value.endsWith("Z") ? value : `${value}Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function isSafeEditorLink(value: string): boolean {
  try {
    const parsed = new URL(value);
    return ["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function cleanMarks(node: BlogContentNode): BlogContentNode["marks"] {
  if (!node.marks) return undefined;
  const result: NonNullable<BlogContentNode["marks"]> = [];
  for (const mark of node.marks) {
    if (mark.type === "bold" || mark.type === "italic") {
      result.push({ type: mark.type });
      continue;
    }
    const href = typeof mark.attrs?.href === "string" ? mark.attrs.href : "";
    if (mark.type === "link" && isSafeEditorLink(href)) {
      result.push({ type: "link", attrs: { href } });
    }
  }
  return result;
}

export function normalizeBlogDocument(value: BlogContentNode): BlogDocument {
  function clean(node: BlogContentNode): BlogContentNode {
    const result: BlogContentNode = { type: node.type };
    if (typeof node.text === "string") result.text = node.text;
    const marks = cleanMarks(node);
    if (marks?.length) result.marks = marks;

    if (node.type === "heading") {
      result.attrs = { level: node.attrs?.level === 3 ? 3 : 2 };
    } else if (node.type === "image") {
      result.attrs = {
        src: typeof node.attrs?.src === "string" ? node.attrs.src : "",
        alt: typeof node.attrs?.alt === "string" ? node.attrs.alt : "",
        ...(typeof node.attrs?.title === "string" && node.attrs.title
          ? { title: node.attrs.title }
          : {}),
      };
    } else if (node.type === "faqItem") {
      result.attrs = {
        question: typeof node.attrs?.question === "string" ? node.attrs.question : "Question",
      };
    }

    if (Array.isArray(node.content)) result.content = node.content.map(clean);
    return result;
  }

  const cleaned = clean(value);
  return {
    type: "doc",
    content: cleaned.type === "doc" && cleaned.content?.length
      ? cleaned.content
      : [{ type: "paragraph", content: [] }],
  };
}

export function readApiError(body: ApiErrorBody | null, fallback: string): string {
  const detail = body?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail.map((item) => item.msg).filter(Boolean);
    if (messages.length) return messages.join(" ");
  }
  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    if (detail.issues?.length) return detail.issues.join(" ");
    if (detail.message) return detail.message;
  }
  return fallback;
}

export async function apiJson<T>(response: Response, fallback: string): Promise<T> {
  const body = await response.json().catch(() => null) as T | ApiErrorBody | null;
  if (response.status === 401 && typeof window !== "undefined") {
    window.location.replace("/admin/login");
    throw new Error("Authentication required");
  }
  if (!response.ok) throw new Error(readApiError(body as ApiErrorBody | null, fallback));
  return body as T;
}
