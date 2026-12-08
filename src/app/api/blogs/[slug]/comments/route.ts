import type { NextRequest } from "next/server";

const MAX_BODY_BYTES = 8_000;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function jsonError(detail: string, status: number) {
  return Response.json({ detail }, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!SLUG_PATTERN.test(slug)) return jsonError("Invalid article slug", 400);

  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) return jsonError("Invalid request origin", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return jsonError("JSON request body is required", 415);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonError("Request body too large", 413);
  }
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
    return jsonError("Request body too large", 413);
  }

  const baseUrl = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) return jsonError("Backend API is not configured", 503);

  try {
    const upstream = await fetch(`${baseUrl}/api/v1/public/blogs/${encodeURIComponent(slug)}/comments`, {
      method: "POST",
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body,
    });
    if (upstream.status >= 300 && upstream.status < 400) return jsonError("Unexpected backend redirect", 502);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return jsonError("Comments service unavailable", 502);
  }
}
