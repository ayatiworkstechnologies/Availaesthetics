
import type { Metadata } from "next";

import { cookies } from "next/headers";

import { redirect } from "next/navigation";
import { connection } from "next/server";

import Link from "next/link";

import { Suspense } from "react";

import {
  getBackendMediaUrl,
} from "@/lib/admin/media-proxy";

import {
  MEDIA_DEFAULT_PAGE_SIZE,
  type MediaListResponse,
} from "@/lib/cms/media-types";

import MediaLibrary from "./media-library";


export const metadata: Metadata = {
  title: "Media Library | Avail Aesthetics MD",
  description: "Manage website media assets.",
  robots: {
    index: false,
    follow: false,
  },
};


type PageProps = {
  searchParams: Promise<{
    page?: string | string[];
  }>;
};


// ==========================================
// PAGE NOTICE
// ==========================================

function MediaPageNotice({
  title,
  description,
}: {
  title: string;
  description: string;
}) {

  return (
    <main className="min-h-screen bg-slate-50 p-6">

      <div className="mx-auto max-w-2xl rounded-xl border
        border-slate-200 bg-white p-8">

        <h1 className="text-2xl font-semibold text-[#0B253B]">
          {title}
        </h1>

        <p className="mt-3 text-sm text-slate-600">
          {description}
        </p>

        <Link
          href="/admin/dashboard"
          className="mt-6 inline-flex rounded-lg
            bg-[#0B253B] px-5 py-3 text-sm
            font-medium text-white"
        >
          Back to Dashboard
        </Link>

      </div>

    </main>
  );

}


// ==========================================
// PROTECTED MEDIA LIBRARY PAGE
// ==========================================

async function MediaLibraryContent({
  searchParams,
}: PageProps) {

  // Session validation and the private media request depend on the current
  // request (including session-expiry time), so they must not run while the
  // Cache Components shell is being prerendered.
  await connection();

  const cookieStore = await cookies();

  const session = cookieStore.get(
    "avail_admin_session"
  )?.value;


  // Redirect unauthenticated administrators.

  if (!session) {
    redirect("/admin/login");
  }


  // Validate the current page number.

  const params = await searchParams;

  const requestedPage = Number(params.page ?? 1);

  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage > 0 &&
    requestedPage <= 100000
      ? requestedPage
      : 1;


  const query = new URLSearchParams({
    page: String(page),
    page_size: String(
      MEDIA_DEFAULT_PAGE_SIZE
    ),
    status: "active",
    sort_order: "newest",
  });


  let response: Response;


  // Fetch from the protected FastAPI endpoint.

  try {

    response = await fetch(
      `${getBackendMediaUrl()}?${query}`,
      {
        method: "GET",

        headers: {
          Cookie:
            `avail_admin_session=${encodeURIComponent(session)}`,

          Accept: "application/json",
        },

        cache: "no-store",

        redirect: "manual",
      }
    );

  } catch {

    return (
      <MediaPageNotice
        title="Media Library unavailable"
        description="Unable to connect to the media service.
          Please ensure the backend server is running."
      />
    );

  }


  // Handle expired or invalid sessions.

  if (response.status === 401) {

    redirect("/admin/login");

  }


  // Handle insufficient permissions.

  if (response.status === 403) {

    return (
      <MediaPageNotice
        title="Access denied"
        description="Only Super Admin users can access
          the Media Library."
      />
    );

  }


  // Handle unexpected backend responses.

  if (!response.ok) {

    return (
      <MediaPageNotice
        title="Unable to load media"
        description="The media service returned an
          unexpected response."
      />
    );

  }


  let initialData: MediaListResponse;

  try {

    initialData =
      await response.json() as MediaListResponse;

  } catch {

    return (
      <MediaPageNotice
        title="Unable to load media"
        description="The media service returned an
          invalid response."
      />
    );

  }


  return (
    <MediaLibrary
      initialData={initialData}
    />
  );

}


export default function MediaLibraryPage(props: PageProps) {

  return (
    <Suspense
      fallback={(
        <MediaPageNotice
          title="Loading Media Library"
          description="Checking your session and loading media assets."
        />
      )}
    >
      <MediaLibraryContent {...props} />
    </Suspense>
  );

}
