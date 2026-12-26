import { Suspense } from "react";
import { TreatmentShell, treatmentAdmin } from "./server";
import TreatmentListing from "./listing";

export const metadata = { title: "Treatment Management | Avail Aesthetics MD", robots: { index: false, follow: false } };

async function Content() {
  const admin = await treatmentAdmin();
  return <TreatmentShell><TreatmentListing categories={await admin.categories()} /></TreatmentShell>;
}

export default function Page() {
  return <Suspense fallback={<p role="status" className="p-6">Loading treatments…</p>}><Content /></Suspense>;
}
