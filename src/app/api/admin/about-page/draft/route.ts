
import { NextRequest } from "next/server";

import { aboutPageProxy } from
  "@/lib/admin/about-page-proxy";

export async function PUT(
  request: NextRequest
) {
  return aboutPageProxy({
    request,
    method: "PUT",
    path: "/admin/about-page/draft",
  });
}
