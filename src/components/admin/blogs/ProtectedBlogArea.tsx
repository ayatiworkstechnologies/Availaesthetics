import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";

export default async function ProtectedBlogArea({ children }: { children: ReactNode }) {
  await connection();
  const session = (await cookies()).get("avail_admin_session")?.value;
  if (!session) redirect("/admin/login");

  const baseUrl = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) throw new Error("API_BASE_URL is not configured");
  const response = await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { Cookie: `avail_admin_session=${encodeURIComponent(session)}` },
    cache: "no-store",
  });
  if (response.status === 401) redirect("/admin/login");
  if (!response.ok) throw new Error("Could not verify administrator session");
  const admin = await response.json() as { role: string };
  if (admin.role !== "super_admin") {
    return (
      <main className="min-h-screen bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8">
          <h1 className="text-2xl font-semibold text-[#0B253B]">Access denied</h1>
          <p className="mt-3 text-sm text-slate-600">Super Admin access is required to manage Blogs.</p>
          <Link href="/admin/dashboard" className="mt-5 inline-flex text-sm font-medium text-[#0B253B] underline">Back to dashboard</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#356B63]">Global Website Content</p>
              <h1 className="mt-2 text-3xl font-semibold text-[#0B253B]">Blogs CMS</h1>
            </div>
            <Link href="/admin/dashboard" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Dashboard</Link>
          </div>
          <nav aria-label="Blogs CMS" className="flex flex-wrap gap-2 text-sm font-medium">
            {[
              ["All Articles", "/admin/blogs"],
              ["Create Article", "/admin/blogs/new"],
              ["Categories", "/admin/blogs/categories"],
              // ["Authors", "/admin/blogs/authors"],
              ["Blog Settings", "/admin/blogs/settings"],
              // ["Comments", "/admin/blogs/comments"],
            ].map(([label, href]) => (
              <Link key={href} href={href} className="rounded-lg bg-slate-100 px-4 py-2 text-[#0B253B] hover:bg-slate-200">{label}</Link>
            ))}
          </nav>
        </header>
        {children}
      </div>
    </main>
  );
}
