import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ChromeSection, Snapshot, WebsiteChrome } from "@/lib/cms/website-chrome";

async function requestAdmin<T>(path: string): Promise<T> {
  const session = (await cookies()).get("avail_admin_session")?.value;
  if (!session) redirect("/admin/login");
  const base = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!base) throw new Error("Backend API is not configured.");
  const response = await fetch(`${base}/api/v1/admin/${path}`, {
    headers: { Cookie: `avail_admin_session=${encodeURIComponent(session)}` },
    cache: "no-store",
    redirect: "manual",
  });
  if (response.status === 401) redirect("/admin/login");
  if (response.status === 403) notFound();
  if (!response.ok) throw new Error("Could not load website settings.");
  return response.json();
}

export function loadChromeAdmin<T extends ChromeSection>(section: T) {
  return requestAdmin<Snapshot<WebsiteChrome[T]>>(`website-chrome/${section}`);
}

export async function loadHeaderCategories() {
  const reserved = new Set(["admin", "api", "avail", "_next", "blog", "about-us", "membership", "concerns", "locations", "dev"]);
  const categories = await requestAdmin<{ id: number; name: string; slug: string; parent_id: number | null; is_active: boolean }[]>("treatment-categories");
  return categories.filter(category => category.parent_id === null && category.is_active && !reserved.has(category.slug))
    .map(({ id, name, slug }) => ({ id, label: name, slug }));
}
