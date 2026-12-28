import { Suspense } from "react";
import { ChromeEditor } from "./editor";
import { loadChromeAdmin, loadHeaderCategories } from "./server";
import { loadPublicNavigation } from "@/components/website/layout/PublicSiteNavigation";

async function Content({ section }: { section: "header" | "footer" }) {
  const [initial, social, navigation, categories] = await Promise.all([
    loadChromeAdmin(section), loadChromeAdmin("social"), loadPublicNavigation(),
    section === "header" ? loadHeaderCategories() : [],
  ]);
  return <ChromeEditor section={section} initial={initial} initialSocial={social}
    navigation={{ treatments: navigation.treatments, locations: navigation.locations }} categories={categories} />;
}

export default function Management({ section }: { section: "header" | "footer" }) {
  return <Suspense fallback={<p role="status" className="p-6">Loading website settings…</p>}>
    <Content section={section} />
  </Suspense>;
}
