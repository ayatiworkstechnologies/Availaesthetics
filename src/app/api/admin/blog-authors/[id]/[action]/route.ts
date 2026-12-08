import type { NextRequest } from "next/server";
import { proxyBlogRequest, validPositiveId } from "@/lib/admin/blogs-proxy";
export async function POST(request: NextRequest, context: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await context.params;
  if (!validPositiveId(id) || !["activate", "deactivate"].includes(action)) return Response.json({ detail: "Invalid author action" }, { status: 400 });
  return proxyBlogRequest({ request, path: `/admin/blog-authors/${id}/${action}`, method: "POST" });
}
