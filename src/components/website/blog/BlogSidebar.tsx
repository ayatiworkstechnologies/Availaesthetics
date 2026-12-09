import Link from "next/link";
import type { PublicBlogArchive, PublicBlogCategorySummary } from "@/lib/cms/blog-types";

const monthName = (year: number, month: number) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));

function SidebarSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-xl bg-white p-6 shadow-[0_8px_24px_rgba(11,37,59,0.06)] ring-1 ring-[#0B253B]/5"><h2 className="font-serif text-2xl font-normal text-[#0B253B]">{title}</h2><div className="mt-4">{children}</div></section>;
}

export default function BlogSidebar({ categories, archives }: { categories: PublicBlogCategorySummary[]; archives: PublicBlogArchive[] }) {
  return <aside aria-label="Blog navigation" className="space-y-6">
    <SidebarSection title="Categories"><ul className="divide-y divide-slate-100">{categories.map((item) => <li key={item.slug}><Link href={`/blog?category=${encodeURIComponent(item.slug)}`} className="flex justify-between gap-3 py-3 text-sm text-slate-700 hover:text-[#0B5963]"><span>{item.name}</span><span aria-label={`${item.post_count} articles`} className="text-slate-400">{item.post_count}</span></Link></li>)}</ul></SidebarSection>
    <SidebarSection title="Archives"><ul className="divide-y divide-slate-100">{archives.map((item) => <li key={`${item.year}-${item.month}`}><Link href={`/blog?archive=${item.year}-${String(item.month).padStart(2, "0")}`} className="flex justify-between gap-3 py-3 text-sm text-slate-700 hover:text-[#0B5963]"><span>{monthName(item.year, item.month)}</span><span className="text-slate-400">{item.count}</span></Link></li>)}</ul></SidebarSection>
  </aside>;
}
