
import type { NextRequest } from "next/server";

import {
  isValidMediaId,
  proxyMediaRequest,
} from "@/lib/admin/media-proxy";


// ==========================================
// MEDIA PREVIEW ROUTE CONTEXT
// ==========================================

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};


// ==========================================
// GET AUTHENTICATED IMAGE PREVIEW
// ==========================================

export async function GET(
  request: NextRequest,
  context: RouteContext
) {

  const { id } = await context.params;

  if (!isValidMediaId(id)) {

    return Response.json(
      {
        detail: "Invalid media ID.",
      },
      {
        status: 400,
      }
    );

  }

  return proxyMediaRequest(
    request,
    `/${id}/preview`
  );

}
