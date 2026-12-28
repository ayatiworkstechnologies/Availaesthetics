import type { NextRequest } from "next/server";
import { proxyBlogRequest, validPositiveId } from "@/lib/admin/blogs-proxy";
async function path(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return validPositiveId(id) ? `/admin/blog-authors/${id}` : null;
}
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const value = await path(context);
  return value ? proxyBlogRequest({ request, path: value }) : Response.json({ detail: "Invalid author ID" }, { status: 400 });
}
export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const value = await path(context);
  return value ? proxyBlogRequest({ request, path: value, method: "PUT" }) : Response.json({ detail: "Invalid author ID" }, { status: 400 });
}


export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const value = await path(context);
  return value ? proxyBlogRequest({ request, path: value, method: "DELETE" }) : Response.json({ detail: "Invalid record ID" }, { status: 400 });
}
