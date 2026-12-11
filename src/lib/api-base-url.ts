import "server-only";

export function getApiBaseUrl(): string {
  const value = process.env.API_BASE_URL?.trim();

  if (!value) {
    throw new Error("API_BASE_URL is not configured");
  }

  return value.replace(/\/+$/, ""); 
}
