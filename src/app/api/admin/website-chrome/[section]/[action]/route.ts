import type { NextRequest } from "next/server";
import { proxyBlogRequest } from "@/lib/admin/blogs-proxy";

type Context = RouteContext<"/api/admin/website-chrome/[section]/[action]">;

async function forward(request: NextRequest, context: Context, method: "PUT" | "POST") {
  const { section, action } = await context.params;
  if (!["header", "footer", "social"].includes(section) || action !== (method === "PUT" ? "draft" : "publish")) {
    return Response.json({ detail: "Unknown website settings action." }, { status: 404 });
  }
  return proxyBlogRequest({ request, path: `/admin/website-chrome/${section}/${action}`, method });
}

export function PUT(request: NextRequest, context: Context) {
  return forward(request, context, "PUT");
}

export function POST(request: NextRequest, context: Context) {
  return forward(request, context, "POST");
}
