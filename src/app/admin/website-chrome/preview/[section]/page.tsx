import { Suspense } from "react";
import { notFound } from "next/navigation";
import { loadPublicNavigation } from "@/components/website/layout/PublicSiteNavigation";
import SiteHeader from "@/components/website/layout/SiteHeader";
import SiteFooter from "@/components/website/layout/SiteFooter";
import type { WebsiteChrome } from "@/lib/cms/website-chrome";
import { loadChromeAdmin } from "../../server";

export const metadata = { title: "Website Settings Preview | Avail Aesthetics MD", robots: { index: false, follow: false } };

type Props = PageProps<"/admin/website-chrome/preview/[section]">;

async function Preview({ params }: Pick<Props, "params">) {
  const { section } = await params;
  if (section !== "header" && section !== "footer" && section !== "social") notFound();
  const [snapshot, navigation, social] = await Promise.all([
    loadChromeAdmin(section), loadPublicNavigation(), loadChromeAdmin("social"),
  ]);
  const chrome: Partial<WebsiteChrome> = { ...navigation.chrome, [section]: snapshot.draft_content, social: social.draft_content };
  return <>
    <p className="bg-amber-50 px-5 py-3 text-sm text-[#0B253B]">Draft preview · {section} settings</p>
    <SiteHeader data={navigation} settings={chrome.header} social={chrome.social} />
    <main className="min-h-[45vh]" aria-label="Page content area" />
    <SiteFooter locations={navigation.locations} settings={chrome.footer} social={chrome.social} />
  </>;
}

export default function Page({ params }: Props) {
  return <Suspense fallback={<p role="status" className="p-6">Loading preview…</p>}>
    <Preview params={params} />
  </Suspense>;
}
