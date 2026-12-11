
import {
  NextRequest,
  NextResponse,
} from "next/server";
import { getApiBaseUrl } from "@/lib/api-base-url";

type ApiMethod = "GET" | "PUT" | "POST";

type ProxyOptions = {
  request: NextRequest;
  method: ApiMethod;
  path: string;
};

function jsonError(
  message: string,
  status: number
) {
  return NextResponse.json(
    { detail: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function aboutPageProxy({
  request,
  method,
  path,
}: ProxyOptions) {
  // 1. Check session cookie.
  const session = request.cookies.get(
    "avail_admin_session"
  )?.value;

  if (!session) {
    return jsonError(
      "Admin authentication required.",
      401
    );
  }

  // 2. Check origin for modifying requests.
  if (method !== "GET") {
    const origin = request.headers.get("origin");

    if (!origin) {
      return jsonError(
        "Origin header is required.",
        403
      );
    }

    try {
      if (
        new URL(origin).origin !==
        new URL(request.url).origin
      ) {
        return jsonError(
          "Cross-origin request rejected.",
          403
        );
      }
    } catch {
      return jsonError(
        "Invalid origin header.",
        403
      );
    }
  }

  // 3. Prepare FastAPI request headers.
  const headers = new Headers({
    Accept: "application/json",
  });

  headers.set(
    "Cookie",
    `avail_admin_session=${session}`
  );

  const origin = request.headers.get("origin");

  if (origin) {
    headers.set("Origin", origin);
  }

  const referer = request.headers.get("referer");

  if (referer) {
    headers.set("Referer", referer);
  }

  // 4. Prepare JSON body for write requests.
  let body: string | undefined;

  if (method !== "GET") {
    try {
      const payload: unknown = await request.json();

      body = JSON.stringify(payload);

      headers.set(
        "Content-Type",
        "application/json"
      );
    } catch {
      return jsonError(
        "Invalid JSON request body.",
        400
      );
    }
  }

  // 5. Resolve configuration only when an authenticated request reaches the backend.
  const backendUrl = getApiBaseUrl();

  // 6. Call existing FastAPI endpoint.
  try {
    const response = await fetch(
      `${backendUrl}/api/v1${path}`,
      {
        method,
        headers,
        body,
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
      }
    );

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      return jsonError(
        "Unexpected FastAPI response.",
        502
      );
    }

    const result: unknown = await response.json();

    return NextResponse.json(result, {
      status: response.status,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return jsonError(
      "Unable to connect to FastAPI.",
      502
    );
  }
}
