import type { NextRequest } from "next/server";
import { proxyBlogRequest, validPositiveId } from "@/lib/admin/blogs-proxy";

async function forward(request: NextRequest, context: RouteContext<"/api/admin/treatment-categories/[[...parts]]">, method: "GET" | "POST" | "PUT" | "DELETE") {
  const { parts = [] } = await context.params;
  const [id, action] = parts;
  const valid = method === "DELETE" ? parts.length === 1 && validPositiveId(id) : method === "GET"
    ? parts.length === 0 || (parts.length === 1 && (id === "tree" || validPositiveId(id)))
    : method === "PUT"
      ? parts.length === 1 && validPositiveId(id)
      : parts.length === 0 || (parts.length === 2 && validPositiveId(id) && ["activate", "deactivate"].includes(action));
  if (!valid) return Response.json({ detail: "Unknown category route." }, { status: 404 });
  const path = ["/admin/treatment-categories", ...parts].join("/");
  return proxyBlogRequest({ request, path, method, forwardQuery: method === "GET" });
}

export function GET(request: NextRequest, context: RouteContext<"/api/admin/treatment-categories/[[...parts]]">) {
  return forward(request, context, "GET");
}
export function POST(request: NextRequest, context: RouteContext<"/api/admin/treatment-categories/[[...parts]]">) {
  return forward(request, context, "POST");
}
export function PUT(request: NextRequest, context: RouteContext<"/api/admin/treatment-categories/[[...parts]]">) {
  return forward(request, context, "PUT");
}

export function DELETE(request: NextRequest, context: RouteContext<"/api/admin/treatment-categories/[[...parts]]">) {
  return forward(request, context, "DELETE");
}
