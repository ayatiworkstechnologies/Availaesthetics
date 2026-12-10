import Image from "next/image";
import type { BlogContentNode, BlogMark } from "@/lib/cms/blog-types";
import { isSafeEditorLink } from "@/lib/cms/blog-utils";

function isSafeImage(value: string): boolean {
  return /^\/api\/media\/[1-9]\d*$/.test(value) || /^\/avail\/(?!.*(?:^|\/)\.\.?(?:\/|$))[^?#\\%]+$/.test(value);
}

function markedText(text: string, marks: BlogMark[] = []) {
  return marks.reduce<React.ReactNode>((child, mark, index) => {
    if (mark.type === "bold") return <strong key={index}>{child}</strong>;
    if (mark.type === "italic") return <em key={index}>{child}</em>;
    const href = mark.attrs?.href ?? "";
    if (mark.type !== "link" || !isSafeEditorLink(href)) return child;
    const external = /^https?:/i.test(href);
    return <a key={index} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className="font-medium text-[#7194D0] no-underline transition-colors hover:text-[#5279B8]">{child}</a>;
  }, text);
}

function NodeView({ node, showFaqHeading = true, compact = false }: { node: BlogContentNode; showFaqHeading?: boolean; compact?: boolean }) {
  const compactChildren = compact || node.type === "tableHeader" || node.type === "tableCell";
  const children = node.content?.map((child, index) => <NodeView key={index} node={child} compact={compactChildren} />);
  switch (node.type) {
    case "text": return <>{markedText(node.text ?? "", node.marks)}</>;
    case "hardBreak": return <br />;
    case "paragraph": return <p className={compact ? "m-0 text-[15px] leading-6 text-slate-600 sm:text-[16px]" : "my-4 text-[16px] leading-8 text-slate-700 sm:text-[17px]"}>{children}</p>;
    case "heading": return node.attrs?.level === 3
      ? <h3 className="mb-3 mt-8 font-serif text-[1.45rem] font-normal leading-tight text-[#0B253B] sm:text-[1.7rem]">{children}</h3>
      : <h2 className="mb-4 mt-11 font-serif text-[1.8rem] font-normal leading-tight text-[#0B253B] sm:text-[2.2rem]">{children}</h2>;
    case "bulletList": return <ul className="my-5 list-disc space-y-2 pl-7 text-[16px] leading-8 text-slate-700 marker:text-[#0B5963] sm:text-[17px]">{children}</ul>;
    case "orderedList": return <ol className="my-5 list-decimal space-y-2 pl-7 text-[16px] leading-8 text-slate-700 marker:font-semibold marker:text-[#0B5963] sm:text-[17px]">{children}</ol>;
    case "listItem": return <li>{children}</li>;
    case "blockquote": return <blockquote className="my-7 border-l-4 border-[#83DCE5] bg-[#F3F7F7] px-5 py-2 italic text-[#0B253B] sm:px-7">{children}</blockquote>;
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : "";
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      if (!src || !alt || !isSafeImage(src)) return null;
      return <figure className="relative my-8 aspect-[16/9] overflow-hidden rounded-xl bg-slate-100"><Image src={src} alt={alt} title={typeof node.attrs?.title === "string" ? node.attrs.title : undefined} fill unoptimized sizes="(max-width: 1024px) 100vw, 70vw" className="object-contain" /></figure>;
    }
    case "table": return <div className="my-6 overflow-x-auto"><table className="w-full min-w-[560px] border-collapse border border-slate-400 text-left"><tbody>{children}</tbody></table></div>;
    case "tableRow": return <tr>{children}</tr>;
    case "tableHeader": return <th className="border border-slate-400 bg-transparent px-3 py-2 align-middle font-semibold text-slate-600 [&_strong]:font-semibold">{children}</th>;
    case "tableCell": return <td className="border border-slate-400 px-3 py-2 align-middle font-normal text-slate-600 [&_strong]:font-normal">{children}</td>;
    case "quickSummary": return <section className="my-8 rounded-xl border border-[#83DCE5]/60 bg-[#EFF8F8] p-5 sm:p-7"><h2 className="font-serif text-2xl font-normal text-[#0B253B]">Quick Summary</h2>{children}</section>;
    case "keyTakeaways": return <section className="my-8 rounded-xl border border-[#A7D8C9] bg-[#F1F8F5] p-5 sm:p-7"><h2 className="font-serif text-2xl font-normal text-[#0B253B]">Key Takeaways</h2>{children}</section>;
    case "faq": return <section className="my-10">{showFaqHeading && <h2 className="font-serif text-[1.8rem] font-normal text-[#0B253B] sm:text-[2.2rem]">Frequently Asked Questions</h2>}<div className={showFaqHeading ? "mt-5 space-y-4" : "space-y-4"}>{children}</div></section>;
    case "faqItem": return <article className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"><h3 className="font-serif text-xl font-normal text-[#0B253B]">{typeof node.attrs?.question === "string" ? node.attrs.question : "Question"}</h3>{children}</article>;
    case "doc": return <>{children}</>;
    default: return null;
  }
}

export default function BlogContentRenderer({ document }: { document: BlogContentNode }) {
  if (document.type !== "doc" || !Array.isArray(document.content)) return null;
  const firstFaqIndex = document.content.findIndex((node) => node.type === "faq");
  return <div className="blog-content">{document.content.map((node, index) => {
    const showFaqHeading = node.type !== "faq" || index === firstFaqIndex;
    return <NodeView key={index} node={node} showFaqHeading={showFaqHeading} />;
  })}</div>;
}
