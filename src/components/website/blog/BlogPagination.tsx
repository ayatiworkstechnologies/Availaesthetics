import Link from "next/link";

function pages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const selected = new Set([1, total, current - 1, current, current + 1].filter((page) => page > 0 && page <= total));
  const result: Array<number | "ellipsis"> = [];
  let previous = 0;
  for (const page of [...selected].sort((a, b) => a - b)) {
    if (page - previous > 1) result.push("ellipsis");
    result.push(page); previous = page;
  }
  return result;
}

export default function BlogPagination({ current, total, category, archive }: { current: number; total: number; category?: string; archive?: string }) {
  if (total <= 1) return null;
  const href = (page: number) => {
    const query = new URLSearchParams();
    if (page > 1) query.set("page", String(page));
    if (category) query.set("category", category);
    if (archive) query.set("archive", archive);
    const value = query.toString();
    return value ? `/blog?${value}` : "/blog";
  };
  const linkClass = "inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-[#0B253B]/25 px-3 text-sm font-semibold text-[#0B253B] hover:border-[#0B253B] hover:bg-[#0B253B] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]";
  return <nav aria-label="Blog pagination" className="mt-12 flex flex-wrap items-center justify-center gap-2">
    {current > 1 && <Link href={href(current - 1)} className={linkClass}>Previous</Link>}
    {pages(current, total).map((page, index) => page === "ellipsis" ? <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-slate-500">…</span> : <Link key={page} href={href(page)} aria-current={page === current ? "page" : undefined} className={`${linkClass} ${page === current ? "border-[#0B253B] bg-[#0B253B] text-white" : ""}`}>{page}</Link>)}
    {current < total && <Link href={href(current + 1)} className={linkClass}>Next</Link>}
  </nav>;
}
