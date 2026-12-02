
import { NextRequest } from "next/server";

import { aboutPageProxy } from
  "@/lib/admin/about-page-proxy";

export async function GET(
  request: NextRequest
) {
  return aboutPageProxy({
    request,
    method: "GET",
    path: "/admin/about-page",
  });
}
