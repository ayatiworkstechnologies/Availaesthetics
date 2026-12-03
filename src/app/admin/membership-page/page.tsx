
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import MembershipPageEditor from "./membership-page-editor";

// Authentication depends on request-time cookies and an uncached session
// check, so this protected admin route is intentionally allowed to block.
export const instant = false;

// ==========================================
// SUPER ADMIN MEMBERSHIP CMS PAGE
// ==========================================

export default async function MembershipAdminPage() {
  const session = (await cookies()).get(
    "avail_admin_session",
  )?.value;

  if (!session) {
    redirect("/admin/login");
  }

  const baseUrl = process.env.API_BASE_URL;

  if (!baseUrl) {
    throw new Error(
      "API_BASE_URL is not configured",
    );
  }

  // ========================================
  // VERIFY ADMINISTRATOR SESSION
  // ========================================

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/api/v1/auth/me`,
    {
      headers: {
        Cookie: `avail_admin_session=${session}`,
      },

      cache: "no-store",
    },
  );

  if (response.status === 401) {
    redirect("/admin/login");
  }

  if (!response.ok) {
    throw new Error(
      "Could not verify administrator session",
    );
  }

  const admin: {
    role: string;
  } = await response.json();

  // ========================================
  // SUPER ADMIN PERMISSION CHECK
  // ========================================

  if (admin.role !== "super_admin") {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-serif text-3xl text-[#0B253B]">
          Access denied
        </h1>

        <p className="mt-3 text-sm text-slate-600">
          Super Admin access is required
          to manage the global Membership page.
        </p>

        <Link
          href="/admin/dashboard"
          className="mt-5 inline-block text-sm underline"
        >
          Back to dashboard
        </Link>
      </main>
    );
  }

  // ========================================
  // RENDER MEMBERSHIP CMS EDITOR
  // ========================================

  return <MembershipPageEditor />;
}
