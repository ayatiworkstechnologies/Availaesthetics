import "server-only";

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function treatmentPublicEndpoint(segments: string[]): string | null {
  if (segments.length !== 3 || segments.some((segment) => segment.length > 150 || !slug.test(segment))) return null;
  const base = process.env.API_BASE_URL?.replace(/\/+$/, "");
  if (!base) throw new Error("Backend API is not configured.");
  return `${base}/api/v1/public/treatments/${segments.join("/")}`;
}
