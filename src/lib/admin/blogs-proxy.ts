import "server-only";

import type { NextRequest } from "next/server";

const SESSION_COOKIE = "avail_admin_session";
const MAX_JSON_BYTES = 400_000;

type BlogProxyOptions = {
  request: NextRequest;
  path: string;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  forwardQuery?: boolean;
};

function errorResponse(detail: string, status: number): Response {
  return Response.json(
    { detail },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export function validPositiveId(value: string): boolean {
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

export async function proxyBlogRequest({
  request,
  path,
  method = "GET",
  forwardQuery = false,
}: BlogProxyOptions): Promise<Response> {
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (!session) return errorResponse("Authentication required", 401);

  const baseUrl = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) return errorResponse("Backend API is not configured", 503);

  const headers = new Headers({
    Accept: "application/json",
    Cookie: `${SESSION_COOKIE}=${encodeURIComponent(session)}`,
  });

  let body: string | undefined;
  if (method !== "GET") {
    const origin = request.headers.get("origin");
    if (!origin || origin !== request.nextUrl.origin) {
      return errorResponse("Invalid request origin", 403);
    }
    const contentType = request.headers.get("content-type")?.split(";")[0].trim();
    if (contentType !== "application/json") {
      return errorResponse("JSON request body is required", 415);
    }
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BYTES) {
      return errorResponse("Request body too large", 413);
    }
    body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_JSON_BYTES) {
      return errorResponse("Request body too large", 413);
    }
    headers.set("Content-Type", "application/json");
    headers.set("Origin", origin);
  }

  const query = forwardQuery ? request.nextUrl.search : "";
  try {
    const upstream = await fetch(`${baseUrl}/api/v1${path}${query}`, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      return errorResponse("Unexpected backend redirect", 502);
    }
    const responseHeaders = new Headers({
      "Cache-Control": "private, no-store",
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
      "X-Content-Type-Options": "nosniff",
    });
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return errorResponse("Blogs CMS backend unavailable", 502);
  }
}
