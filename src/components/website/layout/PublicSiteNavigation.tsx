import { cache, Suspense } from "react";
import { footerLocationLinks } from "@/lib/cms/footer-preview";
import type { MainWebsiteNavigation, TreatmentNavigationCategory } from "@/lib/cms/navigation-types";
import type { WebsiteChrome } from "@/lib/cms/website-chrome";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

export const loadPublicNavigation = cache(async () => {
  async function read<T>(path: string): Promise<T | null> {
    const base = process.env.API_BASE_URL?.replace(/\/+$/, "");
    if (!base) return null;
    try {
      const response = await fetch(`${base}/api/v1/public/${path}`, {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(2500),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }
  const [treatments, locations, chrome] = await Promise.all([
    read<TreatmentNavigationCategory[]>("treatments/catalogue/navigation"),
    read<{ name: string }[]>("locations"),
    read<Partial<WebsiteChrome>>("website-chrome"),
  ]);
  return {
    treatments: Array.isArray(treatments) ? treatments : [],
    locations: Array.isArray(locations) && locations.length
      ? locations.map(({ name }) => ({ label: name, href: "/#our-locations" }))
      : footerLocationLinks,
    chrome,
  } satisfies MainWebsiteNavigation & { chrome: Partial<WebsiteChrome> | null };
});

async function Header() {
  const data = await loadPublicNavigation();
  return <SiteHeader data={data} settings={data.chrome?.header} social={data.chrome?.social} />;
}

async function Footer({ homeHref }: { homeHref?: string }) {
  const { locations, chrome } = await loadPublicNavigation();
  return <SiteFooter homeHref={homeHref} locations={locations} settings={chrome?.footer} social={chrome?.social} />;
}

export function PublicSiteHeader() {
  return <Suspense fallback={<SiteHeader loading />}><Header /></Suspense>;
}

export function PublicSiteFooter({ homeHref }: { homeHref?: string }) {
  return <Suspense fallback={<SiteFooter homeHref={homeHref} />}><Footer homeHref={homeHref} /></Suspense>;
}
