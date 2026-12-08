import type { NextRequest } from "next/server";
import { proxyBlogRequest } from "@/lib/admin/blogs-proxy";
export function POST(request: NextRequest) {
  return proxyBlogRequest({ request, path: "/admin/blog-settings/publish", method: "POST" });
}
