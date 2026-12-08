import Link from "next/link";

type Adjacent = { slug: string; title: string } | null;
export default function BlogArticleNavigation({ newer, older }: { newer: Adjacent; older: Adjacent }) {
  return <nav aria-label="Article navigation" className="my-10 grid gap-4 border-y border-slate-200 py-6 sm:grid-cols-2">
    <div>{newer && <Link href={`/blog/${newer.slug}`} className="group block"><span className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">← Newer article</span><span className="mt-2 block font-serif text-xl text-[#0B253B] group-hover:text-[#0B5963]">{newer.title}</span></Link>}</div>
    <div className="sm:text-right">{older && <Link href={`/blog/${older.slug}`} className="group block"><span className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">Older article →</span><span className="mt-2 block font-serif text-xl text-[#0B253B] group-hover:text-[#0B5963]">{older.title}</span></Link>}</div>
    <div className="sm:col-span-2 sm:text-center"><Link href="/blog" className="text-sm font-semibold text-[#0B5963] underline underline-offset-4">Back to all blogs</Link></div>
  </nav>;
}
