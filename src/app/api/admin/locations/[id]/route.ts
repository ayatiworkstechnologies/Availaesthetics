import { NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api-base-url";

const COOKIE_NAME = "avail_admin_session";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PUT(
  request: NextRequest,
  { params }: RouteContext
) {
  const origin = request.headers.get("origin");

  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json(
      { detail: "Invalid request origin" },
      { status: 403 }
    );
  }

  const sessionToken =
    request.cookies.get(COOKIE_NAME)?.value;

  if (!sessionToken) {
    return NextResponse.json(
      { detail: "Authentication required" },
      { status: 401 }
    );
  }

  const { id } = await params;
  const locationId = Number(id);

  if (
    !/^[1-9]\d*$/.test(id) ||
    !Number.isSafeInteger(locationId)
  ) {
    return NextResponse.json(
      { detail: "Invalid clinic ID" },
      { status: 400 }
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { detail: "Invalid JSON request" },
      { status: 400 }
    );
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    !("name" in payload) ||
    !("slug" in payload) ||
    typeof payload.name !== "string" ||
    typeof payload.slug !== "string"
  ) {
    return NextResponse.json(
      { detail: "Clinic name and slug are required" },
      { status: 400 }
    );
  }

  const apiUrl = getApiBaseUrl();

  try {
    const backendResponse = await fetch(
      `${apiUrl}/api/v1/admin/locations/${locationId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: `${COOKIE_NAME}=${sessionToken}`,
          Origin: origin,
        },
        body: JSON.stringify({
          name: payload.name,
          slug: payload.slug,
        }),
        cache: "no-store",
      }
    );

    const data = await backendResponse.json();

    return NextResponse.json(data, {
      status: backendResponse.status,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { detail: "Backend service unavailable" },
      { status: 502 }
    );
  }
}
