import type { NextRequest } from "next/server";
import { proxyBlogRequest, validPositiveId } from "@/lib/admin/blogs-proxy";
export async function POST(request: NextRequest, context: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await context.params;
  if (!validPositiveId(id) || !["approve", "reject", "spam"].includes(action)) return Response.json({ detail: "Invalid comment action" }, { status: 400 });
  return proxyBlogRequest({ request, path: `/admin/blog-comments/${id}/${action}`, method: "POST" });
}
