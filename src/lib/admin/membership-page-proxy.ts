
import "server-only";

import {
  NextRequest,
  NextResponse,
} from "next/server";

type CmsMethod = "GET" | "PUT" | "POST";

type CmsSuffix =
  | ""
  | "/draft"
  | "/publish";

export async function proxyMembershipPage(
  request: NextRequest,
  method: CmsMethod,
  suffix: CmsSuffix,
): Promise<NextResponse> {
  const session = request.cookies.get(
    "avail_admin_session",
  )?.value;

  if (!session) {
    return NextResponse.json(
      { detail: "Authentication required" },
      { status: 401 },
    );
  }

  const baseUrl = process.env.API_BASE_URL;

  if (!baseUrl) {
    return NextResponse.json(
      { detail: "Backend API is not configured" },
      { status: 503 },
    );
  }

  // Cookie-authenticated writes must
  // originate from the current website.
  const origin = request.headers.get("origin");

  if (
    method !== "GET" &&
    (!origin || origin !== request.nextUrl.origin)
  ) {
    return NextResponse.json(
      { detail: "Invalid request origin" },
      { status: 403 },
    );
  }

  try {
    let body: string | undefined;

    if (method !== "GET") {
      body = await request.text();

      if (body.length > 100_000) {
        return NextResponse.json(
          { detail: "Request body too large" },
          { status: 413 },
        );
      }
    }

    const upstream = await fetch(
      `${baseUrl.replace(/\/+$/, "")}/api/v1/admin/membership-page${suffix}`,
      {
        method,

        headers: {
          Cookie: `avail_admin_session=${session}`,
          Accept: "application/json",

          ...(method === "GET"
            ? {}
            : {
                "Content-Type": "application/json",
                Origin: origin!,
              }),
        },

        body,
        cache: "no-store",
        redirect: "manual",
      },
    );

    // Do not forward unexpected redirects
    // or authentication cookies.
    if (
      upstream.status >= 300 &&
      upstream.status < 400
    ) {
      return NextResponse.json(
        {
          detail: "Unexpected backend redirect",
        },
        { status: 502 },
      );
    }

    return new NextResponse(
      await upstream.text(),
      {
        status: upstream.status,

        headers: {
          "Content-Type":
            upstream.headers.get(
              "content-type",
            ) ?? "application/json",

          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        detail:
          "Membership CMS backend unavailable",
      },
      { status: 502 },
    );
  }
}
