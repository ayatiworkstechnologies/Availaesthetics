
import type { NextRequest } from "next/server";

import {
  proxyMediaRequest,
} from "@/lib/admin/media-proxy";


// ==========================================
// GET MEDIA LIBRARY
// ==========================================

export async function GET(
  request: NextRequest
) {

  return proxyMediaRequest(
    request,
    "",
    true
  );

}
