import type { NextRequest } from "next/server";
import { proxyBlogRequest } from "@/lib/admin/blogs-proxy";
export function GET(request: NextRequest) {
  return proxyBlogRequest({ request, path: "/admin/blog-categories", forwardQuery: true });
}
export function POST(request: NextRequest) {
  return proxyBlogRequest({ request, path: "/admin/blog-categories", method: "POST" });
}
