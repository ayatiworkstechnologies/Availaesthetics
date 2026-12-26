import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { treatmentPublicEndpoint } from "@/lib/cms/public-treatments";

const BLOG_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function blogNotFoundResponse(): Response {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Article Not Found | Avail Aesthetics MD</title></head>
<body style="margin:0;background:#f5f6f5;color:#0b253b;font-family:Arial,Helvetica,sans-serif"><main style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center"><div><p style="font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#0b5963">404</p><h1 style="margin:12px 0 0;font-family:Georgia,serif;font-size:42px;font-weight:400">Article not found</h1><p style="margin:16px auto 0;max-width:520px;line-height:1.7;color:#52606d">This article may be unavailable or no longer published.</p><a href="/blog" style="display:inline-block;margin-top:28px;border-radius:999px;background:#0b253b;padding:12px 24px;color:white;font-size:14px;font-weight:700;text-decoration:none">View all blogs</a></div></main></body></html>`, {
    status: 404,
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  if (!request.nextUrl.pathname.startsWith("/blog/")) {
    const segments = request.nextUrl.pathname.split("/").filter(Boolean);
    try {
      const url = treatmentPublicEndpoint(segments);
      const response = url && await fetch(url, {
        cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(5_000),
      });
      if (response) await response.body?.cancel();
      if (!url || (response && response.status === 404)) {
        return new Response("Treatment not found.", {
          status: 404,
          headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
        });
      }
    } catch {
      // Let the page handle upstream service errors.
    }
    return NextResponse.next();
  }
  const segments = request.nextUrl.pathname.slice("/blog/".length).split("/");
  if (segments.length > 2 || segments.some((segment) => !BLOG_SLUG.test(segment))) return blogNotFoundResponse();
  const slug = segments.at(-1)!;

  const baseUrl = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) return NextResponse.next();
  try {
    const response = await fetch(`${baseUrl}/api/v1/public/blogs/${encodeURIComponent(slug)}`, {
      method: "GET",
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(5_000),
      headers: { Accept: "application/json" },
    });
    await response.body?.cancel();
    if (response.status === 404) return blogNotFoundResponse();
  } catch {
    // Let the page render its normal service error state when the backend is unavailable.
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/blog/:slug",
    "/blog/:slug/:articleSlug",
    "/((?!api/|admin/|avail/|dev/|blog/|locations/|_next/)[^/]+/[^/]+/[^/]+)",
  ],
};
