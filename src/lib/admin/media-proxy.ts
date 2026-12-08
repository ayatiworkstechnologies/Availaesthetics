
import type { NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";


// ==========================================
// CONFIGURATION
// ==========================================

const SESSION_COOKIE = "avail_admin_session";

const MAX_UPLOAD_REQUEST_SIZE =
  11 * 1024 * 1024;

const MAX_JSON_REQUEST_SIZE =
  32 * 1024;


// ==========================================
// CUSTOM ERROR
// ==========================================

class RequestTooLargeError extends Error {}


// ==========================================
// BACKEND URL
// ==========================================

export function getBackendMediaUrl(): string {

  const baseUrl =
    process.env.MEDIA_BACKEND_BASE_URL ||
    (process.env.API_BASE_URL
      ? `${process.env.API_BASE_URL.replace(/\/+$/, "")}/api/v1`
      : undefined);

  if (!baseUrl) {
    throw new Error(
      "MEDIA_BACKEND_BASE_URL is not configured."
    );
  }

  return `${baseUrl.replace(/\/+$/, "")}/admin/media`;

}

export function getBackendApiBaseUrl(): string {
  const mediaUrl = getBackendMediaUrl();
  return mediaUrl.replace(/\/admin\/media$/, "");
}


// ==========================================
// ERROR RESPONSE
// ==========================================

function errorResponse(
  message: string,
  status: number
): Response {

  return Response.json(
    {
      detail: message,
    },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );

}


// ==========================================
// VALIDATE MEDIA ID
// ==========================================

export function isValidMediaId(
  id: string
): boolean {

  return (
    /^[1-9]\d*$/.test(id) &&
    Number.isSafeInteger(Number(id))
  );

}


// ==========================================
// READ REQUEST WITH SIZE LIMIT
// ==========================================

async function readLimitedBody(
  request: NextRequest,
  maxBytes: number
): Promise<ArrayBuffer> {

  const contentLength =
    request.headers.get("content-length");

  if (
    contentLength &&
    Number(contentLength) > maxBytes
  ) {
    throw new RequestTooLargeError();
  }

  if (!request.body) {
    return new ArrayBuffer(0);
  }

  const reader = request.body.getReader();

  const chunks: Uint8Array[] = [];

  let totalBytes = 0;

  try {

    while (true) {

      const { done, value } =
        await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {

        await reader.cancel().catch(() => {});

        throw new RequestTooLargeError();

      }

      chunks.push(value);

    }

  } finally {

    reader.releaseLock();

  }

  const buffer = new ArrayBuffer(totalBytes);

  const result = new Uint8Array(buffer);

  let offset = 0;

  for (const chunk of chunks) {

    result.set(chunk, offset);

    offset += chunk.byteLength;

  }

  return buffer;

}


// ==========================================
// MEDIA API PROXY
// ==========================================

export async function proxyMediaRequest(
  request: NextRequest,
  path = "",
  forwardQuery = false
): Promise<Response> {

  try {

    const method = request.method;

    const session =
      request.cookies.get(SESSION_COOKIE)?.value;

    const headers = new Headers();

    headers.set("Accept", "*/*");


    // Forward only the existing admin session.

    if (session) {

      headers.set(
        "Cookie",
        `${SESSION_COOKIE}=${encodeURIComponent(session)}`
      );

    }


    // Preserve the real browser request origin.
    // FastAPI performs the trusted-origin check.

    const origin =
      request.headers.get("origin");

    if (origin) {

      headers.set(
        "Origin",
        origin
      );

    }


    // Prepare mutation request body.

    let body: ArrayBuffer | undefined;

    if (
      method === "POST" ||
      method === "PATCH"
    ) {

      const contentType =
        request.headers.get("content-type");

      if (!contentType) {

        return errorResponse(
          "Content-Type is required.",
          415
        );

      }

      if (
        method === "POST" &&
        !contentType
          .toLowerCase()
          .startsWith("multipart/form-data;")
      ) {

        return errorResponse(
          "Multipart form data is required.",
          415
        );

      }

      if (
        method === "PATCH" &&
        contentType
          .split(";")[0]
          .trim()
          .toLowerCase() !== "application/json"
      ) {

        return errorResponse(
          "JSON request body is required.",
          415
        );

      }

      headers.set(
        "Content-Type",
        contentType
      );

      body = await readLimitedBody(
        request,
        method === "POST"
          ? MAX_UPLOAD_REQUEST_SIZE
          : MAX_JSON_REQUEST_SIZE
      );

    }


    // Construct backend URL.

    const queryString = forwardQuery
      ? request.nextUrl.search
      : "";

    const backendUrl =
      `${getBackendMediaUrl()}${path}${queryString}`;


    // Forward request to FastAPI.

    const backendResponse = await fetch(
      backendUrl,
      {
        method,
        headers,
        body,
        cache: "no-store",
        redirect: "manual",
        signal: request.signal,
      }
    );


    // Do not follow unexpected backend redirects.

    if (
      backendResponse.status >= 300 &&
      backendResponse.status < 400
    ) {

      return errorResponse(
        "Unexpected backend redirect.",
        502
      );

    }


    // Preserve relevant response headers.

    const responseHeaders = new Headers();

    responseHeaders.set(
      "Cache-Control",
      "private, no-store"
    );

    responseHeaders.set(
      "X-Content-Type-Options",
      "nosniff"
    );

    const responseContentType =
      backendResponse.headers.get("content-type");

    if (responseContentType) {

      responseHeaders.set(
        "Content-Type",
        responseContentType
      );

    }

    const contentDisposition =
      backendResponse.headers.get(
        "content-disposition"
      );

    if (contentDisposition) {

      responseHeaders.set(
        "Content-Disposition",
        contentDisposition
      );

    }


    // Supports both JSON and binary image responses.

    return new Response(
      backendResponse.body,
      {
        status: backendResponse.status,
        headers: responseHeaders,
      }
    );

  } catch (error) {

    // Let request-time and Partial Prerendering control-flow signals reach
    // Next.js. Treat only genuine upstream failures as proxy errors.
    unstable_rethrow(error);

    if (error instanceof RequestTooLargeError) {

      return errorResponse(
        "Request exceeds the permitted size.",
        413
      );

    }

    console.error(
      "Media Library proxy request failed.",
      error
    );

    return errorResponse(
      "Unable to connect to the media service.",
      502
    );

  }

}
