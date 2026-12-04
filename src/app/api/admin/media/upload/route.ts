
import type { NextRequest } from "next/server";

import {
  proxyMediaRequest,
} from "@/lib/admin/media-proxy";


// ==========================================
// POST MEDIA UPLOAD
// ==========================================

export async function POST(
  request: NextRequest
) {

  return proxyMediaRequest(
    request,
    "/upload"
  );

}
