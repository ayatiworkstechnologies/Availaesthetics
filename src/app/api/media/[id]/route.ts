import type { NextRequest } from "next/server";
import { getBackendApiBaseUrl, isValidMediaId } from "@/lib/admin/media-proxy";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidMediaId(id)) {
    return Response.json({ detail: "Invalid media ID." }, { status: 400 });
  }
  try {
    const session = request.cookies.get("avail_admin_session")?.value;
    const endpoint = session
      ? `${getBackendApiBaseUrl()}/admin/media/${id}/preview`
      : `${getBackendApiBaseUrl()}/media/${id}`;
    const headers = new Headers({ Accept: "image/*" });
    if (session) headers.set("Cookie", `avail_admin_session=${encodeURIComponent(session)}`);
    const response = await fetch(endpoint, {
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    });
    const responseHeaders = new Headers();
    responseHeaders.set("Content-Type", response.headers.get("content-type") ?? "application/octet-stream");
    responseHeaders.set("Cache-Control", session ? "private, no-store" : (response.headers.get("cache-control") ?? "public, max-age=300, must-revalidate"));
    responseHeaders.set("X-Content-Type-Options", "nosniff");
    return new Response(response.body, { status: response.status, headers: responseHeaders });
  } catch {
    return Response.json({ detail: "Media service unavailable." }, { status: 502 });
  }
}
