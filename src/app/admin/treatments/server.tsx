import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { validPositiveId } from "@/lib/admin/blogs-proxy";
import type { Category, Treatment, TreatmentContent } from "./treatment-types";

export async function treatmentAdmin() {
  const session = (await cookies()).get("avail_admin_session")?.value;
  if (!session) redirect("/admin/login");
  const base = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!base) throw new Error("Backend API is not configured.");
  const headers = { Cookie: `avail_admin_session=${encodeURIComponent(session)}` };
  async function request<T>(path: string): Promise<T> {
    const response = await fetch(`${base}/api/v1${path}`, { headers, cache: "no-store", redirect: "manual" });
    if (response.status === 401) redirect("/admin/login");
    if (response.status === 403 || response.status === 404) notFound();
    if (!response.ok) throw new Error("Could not load treatment information.");
    return response.json();
  }
  const admin = await request<{ role: string }>("/auth/me");
  if (admin.role !== "super_admin") notFound();
  return {
    categories: () => request<Category[]>("/admin/treatment-categories"),
    detail: (id: string) => request<Treatment>(`/admin/treatments/${checkedId(id)}`),
    preview: (id: string) => request<{ version: number; content: TreatmentContent }>(`/admin/treatments/${checkedId(id)}/preview`),
  };
}

function checkedId(id: string) {
  if (!validPositiveId(id)) notFound();
  return id;
}

export function TreatmentShell({ children }: { children: ReactNode }) {
  return <main className="min-h-screen bg-[#F5F7F9] px-4 py-8 text-[#0B253B] sm:px-6">
    <div className="mx-auto max-w-7xl space-y-5">{children}</div>
  </main>;
}
