import "server-only";
import { io } from "next/cache";

import type {
  PublicBlogArchive,
  PublicBlogCategorySummary,
  PublicBlogCommentList,
  PublicBlogCard,
  PublicBlogDetail,
  PublicBlogListResponse,
  PublicBlogSettings,
} from "./blog-types";

const BLOG_PATH = "/api/v1/public/blogs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isSafePublishedImage(value: unknown): value is string {
  return typeof value === "string" && (
    /^\/api\/media\/[1-9]\d*$/.test(value) ||
    /^\/avail\/(?!.*(?:^|\/)\.\.?(?:\/|$))[^?#\\%]+$/.test(value)
  );
}

function isPublicBlogCard(value: unknown): value is PublicBlogCard {
  if (!isRecord(value) || !isRecord(value.category) || !isRecord(value.author)) return false;
  return (
    typeof value.slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug) &&
    typeof value.title === "string" && Boolean(value.title.trim()) &&
    typeof value.short_description === "string" && Boolean(value.short_description.trim()) &&
    isSafePublishedImage(value.cover_image) &&
    typeof value.cover_image_alt === "string" && Boolean(value.cover_image_alt.trim()) &&
    typeof value.is_featured === "boolean" &&
    typeof value.published_at === "string" && !Number.isNaN(Date.parse(value.published_at)) &&
    typeof value.approved_comment_count === "number" && Number.isInteger(value.approved_comment_count) && value.approved_comment_count >= 0 &&
    typeof value.category.id === "number" && Number.isInteger(value.category.id) &&
    typeof value.category.name === "string" && Boolean(value.category.name.trim()) &&
    typeof value.category.slug === "string" &&
    isNullableString(value.category.description) &&
    typeof value.author.id === "number" && Number.isInteger(value.author.id) &&
    typeof value.author.name === "string" && Boolean(value.author.name.trim()) &&
    typeof value.author.slug === "string" &&
    isNullableString(value.author.designation) &&
    isNullableString(value.author.biography) &&
    (value.author.profile_image === null || isSafePublishedImage(value.author.profile_image)) &&
    isNullableString(value.author.profile_image_alt)
  );
}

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
  await io();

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

export async function getFeaturedPublicBlogs(): Promise<PublicBlogCard[]> {
  const response = await publicBlogFetch<unknown>("/featured");
  if (!isRecord(response) || !Array.isArray(response.items) || response.items.length > 3) {
    throw new Error("Invalid featured Blogs response");
  }
  if (!response.items.every(isPublicBlogCard)) {
    throw new Error("Invalid featured Blog article");
  }
  return response.items;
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
}> {
  const [categories, archives] = await Promise.all([
    publicBlogFetch<{ items: PublicBlogCategorySummary[] }>("/categories"),
    publicBlogFetch<{ items: PublicBlogArchive[] }>("/archives"),
  ]);
  return { categories: categories.items, archives: archives.items };
}

export function getPublicBlogComments(slug: string): Promise<PublicBlogCommentList> {
  return publicBlogFetch<PublicBlogCommentList>(`/${encodeURIComponent(slug)}/comments?page=1&page_size=100`);
}

export const BLOG_SITE_URL = "https://availaestheticsmd.com";

export function publicBlogPath(categorySlug: string, slug: string): string {
  return `/blog/${encodeURIComponent(categorySlug)}/${encodeURIComponent(slug)}`;
}

export function canonicalBlogUrl(categorySlug: string, slug: string, configured: string | null): string {
  if (configured?.startsWith("/")) return new URL(configured, BLOG_SITE_URL).toString();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:") return url.toString();
    } catch { /* fall through to the verified public route */ }
  }
  return new URL(publicBlogPath(categorySlug, slug), BLOG_SITE_URL).toString();
}
