
import Link from "next/link";
import AboutPageEditor from "./about-page-editor";

export default function AdminAboutPage() {
  return (
    <main className="min-h-screen bg-[#F6F8FA] px-4 py-8 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <nav className="mb-6 text-sm text-slate-500">
          <Link
            href="/admin/dashboard"
            className="hover:text-[#082B40]"
          >
            Dashboard
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[#082B40]">
            About Us CMS
          </span>
        </nav>

        <AboutPageEditor />
      </div>
    </main>
  );
}
