import type { NextRequest } from "next/server";
import { proxyBlogRequest } from "@/lib/admin/blogs-proxy";
export function PUT(request: NextRequest) {
  return proxyBlogRequest({ request, path: "/admin/blog-settings/draft", method: "PUT" });
}
