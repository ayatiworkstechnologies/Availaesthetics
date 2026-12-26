import { Suspense } from "react";
import Link from "next/link";
import TreatmentTemplate from "@/components/website/treatment/TreatmentTemplate";
import { treatmentAdmin } from "../../server";
import { sectionKeys } from "../../treatment-types";

export const metadata = { title: "Treatment Draft Preview | Avail Aesthetics MD", robots: { index: false, follow: false } };

async function Content({ params }: Pick<PageProps<"/admin/treatments/[id]/preview">, "params">) {
  const [admin, { id }] = await Promise.all([treatmentAdmin(), params]);
  const { version, content } = await admin.preview(id);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B253B] px-4 py-3 text-sm text-white">
      <p className="break-words">Draft preview · {content.name} · Version {version}</p>
      <div className="flex flex-wrap gap-4"><Link href="/admin/treatments" className="underline">All treatments</Link><Link href={`/admin/treatments/${id}/edit`} className="underline">Back to editor</Link></div>
    </div>
    {!sectionKeys.some((key) => content.sections[key].enabled) && <p className="bg-teal-50 px-4 py-3 text-sm text-[#0B253B]">This draft has no enabled sections.</p>}
    <TreatmentTemplate content={content} mode="draft" />
  </>;
}

export default function Page({ params }: PageProps<"/admin/treatments/[id]/preview">) {
  return <Suspense fallback={<p role="status" className="p-6">Loading draft preview…</p>}><Content params={params} /></Suspense>;
}
