import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import DashboardView from "./dashboard-view";

// =====================================
// TYPES
// =====================================

type Admin = {
  id: number;
  full_name: string;
  email: string;
  role: string;
};

type Summary = {
  total_locations: number;
  published_locations: number;
  draft_locations: number;
  total_location_admins: number;
};

type Location = {
  id: number;
  name: string;
  slug: string;
};

// =====================================
// DASHBOARD LOADING SKELETON
// =====================================

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className="flex min-h-dvh bg-[#F5F7F9]"
    >
      {/* Sidebar */}

      <aside className="hidden min-h-dvh w-[248px] shrink-0 bg-[#0B253B] p-5 lg:block">
        <div className="motion-safe:animate-pulse">
          <div className="mb-10 h-14 w-40 rounded-lg bg-white/10" />

          <div className="space-y-4">
            {Array.from({ length: 7 }).map((_, index) => (
              <div
                key={index}
                className="h-11 rounded-xl bg-white/10"
              />
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}

      <div className="min-w-0 flex-1">
        <div className="motion-safe:animate-pulse">

          {/* Header */}

          <header className="flex min-h-[76px] items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
            <div className="h-9 w-32 rounded-lg bg-slate-100" />

            <div className="hidden h-12 w-72 rounded-xl bg-slate-100 md:block" />

            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-[#DCEFED]" />
              <div className="hidden h-9 w-24 rounded-lg bg-slate-100 sm:block" />
            </div>
          </header>

          <main className="space-y-5 p-4 xl:p-6">

            {/* Welcome Banner */}

            <div className="flex min-h-[156px] flex-col justify-center rounded-2xl bg-[#E7EFEE] p-6">
              <div className="mb-4 h-5 w-28 rounded-full bg-white/70" />

              <div className="h-9 w-full max-w-[420px] rounded-lg bg-white/70" />

              <div className="mt-4 h-4 w-full max-w-[500px] rounded bg-white/60" />
            </div>

            {/* Statistics */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="flex min-h-[104px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="size-12 shrink-0 rounded-full bg-[#E5F2F1]" />

                  <div className="flex-1 space-y-3">
                    <div className="h-3 w-24 rounded bg-slate-100" />
                    <div className="h-7 w-12 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>

            {/* CMS Cards */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-5 space-y-3">
                <div className="h-6 w-40 rounded bg-slate-100" />
                <div className="h-3 w-56 max-w-full rounded bg-slate-100" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[1600px]:grid-cols-5">
                {Array.from({ length: 10 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex min-h-[96px] items-center gap-3 rounded-xl border border-slate-100 p-3"
                  >
                    <div className="size-[60px] shrink-0 rounded-lg bg-[#E5F2F1]" />

                    <div className="flex-1 space-y-3">
                      <div className="h-4 w-3/4 rounded bg-slate-100" />
                      <div className="h-3 w-full rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Bottom Panels */}

            <div className="grid gap-4 md:grid-cols-2 min-[1440px]:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="min-h-[220px] rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="mb-5 h-5 w-40 rounded bg-slate-100" />

                  <div className="space-y-4">
                    <div className="h-10 rounded-lg bg-slate-50" />
                    <div className="h-10 rounded-lg bg-slate-50" />
                    <div className="h-10 rounded-lg bg-slate-50" />
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

// =====================================
// ACCESS DENIED
// =====================================

function AccessDenied() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F5F7F9] p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-red-50 text-xl font-semibold text-red-600">
          !
        </div>

        <h1 className="text-2xl font-semibold text-[#0B253B]">
          Access Denied
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          Super Admin permission is required to access
          this dashboard.
        </p>

        <a
          href="/admin/login"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0B253B] px-6 text-sm font-medium text-white transition-colors hover:bg-[#164052]"
        >
          Return to Login
        </a>
      </div>
    </main>
  );
}

// =====================================
// AUTHENTICATED DASHBOARD
// =====================================

async function DashboardContent() {
  await connection();

  const session = (await cookies()).get(
    "avail_admin_session"
  )?.value;

  if (!session) {
    redirect("/admin/login");
  }

  const apiUrl = process.env.API_BASE_URL;

  if (!apiUrl) {
    throw new Error(
      "API_BASE_URL is not configured in .env.local"
    );
  }

  const headers = {
    Cookie: `avail_admin_session=${session}`,
  };

  // Verify authenticated admin.

  const adminResponse = await fetch(
    `${apiUrl}/api/v1/auth/me`,
    {
      headers,
      cache: "no-store",
    }
  );

  if (adminResponse.status === 401) {
    redirect("/admin/login");
  }

  if (adminResponse.status === 403) {
    return <AccessDenied />;
  }

  if (!adminResponse.ok) {
    throw new Error("Unable to verify admin session");
  }

  const admin: Admin = await adminResponse.json();

  if (admin.role !== "super_admin") {
    return <AccessDenied />;
  }

  // Fetch dashboard data after role verification.

  const [summaryResponse, locationsResponse] =
    await Promise.all([
      fetch(
        `${apiUrl}/api/v1/admin/dashboard/summary`,
        {
          headers,
          cache: "no-store",
        }
      ),

      fetch(
        `${apiUrl}/api/v1/admin/locations`,
        {
          headers,
          cache: "no-store",
        }
      ),
    ]);

  if (
    summaryResponse.status === 401 ||
    locationsResponse.status === 401
  ) {
    redirect("/admin/login");
  }

  if (
    summaryResponse.status === 403 ||
    locationsResponse.status === 403
  ) {
    return <AccessDenied />;
  }

  if (!summaryResponse.ok) {
    throw new Error(
      "Unable to load dashboard statistics"
    );
  }

  if (!locationsResponse.ok) {
    throw new Error(
      "Unable to load clinic workspaces"
    );
  }

  const summary: Summary =
    await summaryResponse.json();

  const locations: Location[] =
    await locationsResponse.json();

  return (
    <DashboardView
      name={admin.full_name}
      email={admin.email}
      summary={summary}
      locations={locations}
    />
  );
}

// =====================================
// PAGE EXPORT
// =====================================

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}