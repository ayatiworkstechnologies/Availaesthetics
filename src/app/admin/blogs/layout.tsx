import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import ProtectedBlogArea from "@/components/admin/blogs/ProtectedBlogArea";

export const metadata: Metadata = {
  title: "Blogs CMS | Avail Aesthetics MD",
  robots: { index: false, follow: false },
};

function Loading() {
  return <main className="min-h-screen bg-slate-50 p-10 text-sm text-slate-600">Checking your session and loading Blogs CMS…</main>;
}

export default function BlogsAdminLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Loading />}><ProtectedBlogArea>{children}</ProtectedBlogArea></Suspense>;
}
