
import { NextRequest } from "next/server";

import {
  proxyMembershipPage,
} from "@/lib/admin/membership-page-proxy";

// ==========================================
// GET MEMBERSHIP CMS
// ==========================================

export async function GET(
  request: NextRequest,
) {
  return proxyMembershipPage(
    request,
    "GET",
    "",
  );
}
