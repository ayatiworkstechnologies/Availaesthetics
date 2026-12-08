import "server-only";

import type {
  PublicBlogArchive,
  PublicBlogCategorySummary,
  PublicBlogCommentList,
  PublicBlogDetail,
  PublicBlogListResponse,
  PublicBlogSettings,
  PublicRecentComment,
} from "./blog-types";

const BLOG_PATH = "/api/v1/public/blogs";

export class PublicBlogApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function apiBaseUrl(): string {
  const value = process.env.API_BASE_URL;
  if (!value) throw new Error("API_BASE_URL is not configured");
  return value.replace(/\/+$/, "");
}

async function publicBlogFetch<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl()}${BLOG_PATH}${path}`, {
    method: "GET",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new PublicBlogApiError(`Public Blogs request failed (HTTP ${response.status})`, response.status);
  }
  return response.json() as Promise<T>;
}

export async function getPublicBlogSettings(): Promise<PublicBlogSettings | null> {
  try { return await publicBlogFetch<PublicBlogSettings>("/settings"); }
  catch (error) {
    if (error instanceof PublicBlogApiError && error.status === 404) return null;
    throw error;
  }
}

export function getPublicBlogs(options: { page: number; category?: string; archive?: string }): Promise<PublicBlogListResponse> {
  const query = new URLSearchParams({ page: String(options.page), page_size: "6" });
  if (options.category) query.set("category", options.category);
  if (options.archive) {
    const [year, month] = options.archive.split("-");
    query.set("year", year);
    query.set("month", String(Number(month)));
  }
  return publicBlogFetch<PublicBlogListResponse>(`?${query}`);
}

export async function getPublicBlog(slug: string): Promise<PublicBlogDetail | null> {
  try { return await publicBlogFetch<PublicBlogDetail>(`/${encodeURIComponent(slug)}`); }
  catch (error) {
    if (error instanceof PublicBlogApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getPublicBlogSidebar(): Promise<{
  categories: PublicBlogCategorySummary[];
  archives: PublicBlogArchive[];
  recentComments: PublicRecentComment[];
}> {
  const [categories, archives, recentComments] = await Promise.all([
    publicBlogFetch<{ items: PublicBlogCategorySummary[] }>("/categories"),
    publicBlogFetch<{ items: PublicBlogArchive[] }>("/archives"),
    publicBlogFetch<{ items: PublicRecentComment[] }>("/recent-comments?limit=5"),
  ]);
  return { categories: categories.items, archives: archives.items, recentComments: recentComments.items };
}

export function getPublicBlogComments(slug: string): Promise<PublicBlogCommentList> {
  return publicBlogFetch<PublicBlogCommentList>(`/${encodeURIComponent(slug)}/comments?page=1&page_size=100`);
}

export const BLOG_SITE_URL = "https://availaestheticsmd.com";

export function canonicalBlogUrl(slug: string, configured: string | null): string {
  if (configured?.startsWith("/")) return new URL(configured, BLOG_SITE_URL).toString();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:") return url.toString();
    } catch { /* fall through to the verified public route */ }
  }
  return new URL(`/blog/${slug}`, BLOG_SITE_URL).toString();
}
