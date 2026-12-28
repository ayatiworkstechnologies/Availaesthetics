
import type { NextRequest } from "next/server";

import {
  isValidMediaId,
  proxyMediaRequest,
} from "@/lib/admin/media-proxy";


type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};


// ==========================================
// GET MEDIA DETAILS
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
    `/${id}`
  );

}


// ==========================================
// PATCH MEDIA METADATA
// ==========================================

export async function PATCH(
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
    `/${id}`
  );

}


export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return isValidMediaId(id)
    ? proxyMediaRequest(request, `/${id}`)
    : Response.json({ detail: "Invalid media ID." }, { status: 400 });
}
