import type { PublicBlogCommentList } from "@/lib/cms/blog-types";
import BlogCommentForm from "./BlogCommentForm";

const decodeText = (value: string) => value.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value.endsWith("Z") ? value : `${value}Z`));

export default function BlogComments({ slug, comments, enabled }: { slug: string; comments: PublicBlogCommentList; enabled: boolean }) {
  return <section id="comments" aria-labelledby="comments-heading" className="mt-12 scroll-mt-28">
    <h2 id="comments-heading" className="font-serif text-[1.8rem] font-normal text-[#0B253B] sm:text-[2.2rem]">Comments ({comments.total})</h2>
    {comments.items.length > 0 ? <ol className="mt-6 space-y-5">{comments.items.map((comment) => <li key={comment.id} className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold text-[#0B253B]">{comment.website_url ? <a href={comment.website_url} target="_blank" rel="nofollow noopener noreferrer" className="hover:underline">{comment.visitor_name}</a> : comment.visitor_name}</p><time dateTime={comment.created_at} className="text-xs text-slate-500">{dateLabel(comment.created_at)}</time></div><p className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-slate-700">{decodeText(comment.comment)}</p></li>)}</ol> : <p className="mt-4 text-sm text-slate-500">No approved comments yet.</p>}
    {enabled && <div className="mt-10 rounded-xl bg-[#F3F6F5] p-6 sm:p-8"><h2 className="font-serif text-[1.7rem] font-normal text-[#0B253B]">Leave a Reply</h2><p className="mt-2 text-sm text-slate-600">Required fields are marked with an asterisk. Comments are reviewed before publication.</p><BlogCommentForm slug={slug} /></div>}
  </section>;
}
