import { Suspense } from "react";
import { TreatmentShell, treatmentAdmin } from "../../server";
import TreatmentEditor from "../../editor";

async function Content({ params }: Pick<PageProps<"/admin/treatments/[id]/edit">, "params">) {
  const [admin, { id }] = await Promise.all([treatmentAdmin(), params]);
  const [categories, record] = await Promise.all([admin.categories(), admin.detail(id)]);
  return <TreatmentShell><TreatmentEditor categories={categories} record={record} /></TreatmentShell>;
}

export default function Page({ params }: PageProps<"/admin/treatments/[id]/edit">) {
  return <Suspense fallback={<p role="status" className="p-6">Loading editor…</p>}><Content params={params} /></Suspense>;
}
