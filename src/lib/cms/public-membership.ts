
import "server-only";
import { io } from "next/cache";

import type {
  MembershipPageContent,
} from "@/lib/cms/membership-types";

// ==========================================
// GET PUBLISHED MEMBERSHIP PAGE
// ==========================================

export async function getPublicMembershipPage():
  Promise<MembershipPageContent | null> {
  await io();

  const apiUrl = process.env.API_BASE_URL;

  if (!apiUrl) {
    throw new Error(
      "API_BASE_URL is not configured",
    );
  }

  const response = await fetch(
    `${apiUrl.replace(/\/+$/, "")}/api/v1/public/membership-page`,
    {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    },
  );

  // Membership has not been published.
  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      `Unable to load published Membership CMS (HTTP ${response.status})`,
    );
  }

  return response.json() as Promise<MembershipPageContent>;
}
