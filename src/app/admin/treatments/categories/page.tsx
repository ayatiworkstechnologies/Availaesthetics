import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import CategoryManager from "./category-manager";

export const metadata = { title: "Treatment Categories | Avail Aesthetics MD", robots: { index: false } };

async function ProtectedCategories() {
  const session = (await cookies()).get("avail_admin_session")?.value;
  if (!session) redirect("/admin/login");
  const url = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!url) throw new Error("API_BASE_URL is not configured");
  const response = await fetch(`${url}/api/v1/auth/me`, {
    headers: { Cookie: `avail_admin_session=${encodeURIComponent(session)}` },
    cache: "no-store",
  });
  if (response.status === 401) redirect("/admin/login");
  if (response.status !== 403 && !response.ok) throw new Error("Could not verify administrator session");
  const allowed = response.ok && (await response.json()).role === "super_admin";
  return <main className="min-h-screen bg-[#F5F7F9] px-4 py-8 text-[#0B253B] sm:px-6">
    <div className="mx-auto max-w-6xl">
      <Link href="/admin/dashboard" className="text-sm font-semibold underline">Back to dashboard</Link>
      {allowed ? <CategoryManager /> : <h1 className="mt-6 text-xl">Super Admin access is required.</h1>}
    </div>
  </main>;
}

export default function Page() {
  return <Suspense fallback={<p role="status" className="p-6">Loading treatment categories…</p>}><ProtectedCategories /></Suspense>;
}
