
import { NextRequest } from "next/server";

import { aboutPageProxy } from
  "@/lib/admin/about-page-proxy";

export async function POST(
  request: NextRequest
) {
  return aboutPageProxy({
    request,
    method: "POST",
    path: "/admin/about-page/publish",
  });
}
