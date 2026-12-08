import type { NextRequest } from "next/server";
import { proxyBlogRequest, validPositiveId } from "@/lib/admin/blogs-proxy";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!validPositiveId(id)) return Response.json({ detail: "Invalid blog ID" }, { status: 400 });
  return proxyBlogRequest({ request, path: `/admin/blogs/${id}` });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!validPositiveId(id)) return Response.json({ detail: "Invalid blog ID" }, { status: 400 });
  return proxyBlogRequest({ request, path: `/admin/blogs/${id}`, method: "DELETE" });
}
