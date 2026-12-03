
import { NextRequest } from "next/server";

import {
  proxyMembershipPage,
} from "@/lib/admin/membership-page-proxy";

// ==========================================
// PUBLISH MEMBERSHIP CONTENT
// ==========================================

export async function POST(
  request: NextRequest,
) {
  return proxyMembershipPage(
    request,
    "POST",
    "/publish",
  );
}
