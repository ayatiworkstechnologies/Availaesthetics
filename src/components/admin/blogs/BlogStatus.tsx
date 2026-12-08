import type { BlogStatus as Status } from "@/lib/cms/blog-types";

const styles: Record<Status, string> = {
  draft: "bg-amber-50 text-amber-700",
  published: "bg-green-50 text-green-700",
  unpublished: "bg-blue-50 text-blue-700",
  archived: "bg-slate-200 text-slate-700",
};

export default function BlogStatus({ status }: { status: Status }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles[status]}`}>{status}</span>;
}
