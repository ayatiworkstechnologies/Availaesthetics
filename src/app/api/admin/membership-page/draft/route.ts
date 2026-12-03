
import { NextRequest } from "next/server";

import {
  proxyMembershipPage,
} from "@/lib/admin/membership-page-proxy";

// ==========================================
// SAVE MEMBERSHIP DRAFT
// ==========================================

export async function PUT(
  request: NextRequest,
) {
  return proxyMembershipPage(
    request,
    "PUT",
    "/draft",
  );
}
