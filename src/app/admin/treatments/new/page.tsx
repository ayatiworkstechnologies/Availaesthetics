import { Suspense } from "react";
import { TreatmentShell, treatmentAdmin } from "../server";
import TreatmentEditor from "../editor";

async function Content() {
  const admin = await treatmentAdmin();
  return <TreatmentShell><TreatmentEditor categories={await admin.categories()} /></TreatmentShell>;
}

export default function Page() {
  return <Suspense fallback={<p role="status" className="p-6">Loading editor…</p>}><Content /></Suspense>;
}
