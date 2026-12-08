const itemClass = "inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-[#0B253B]/20 px-3 text-xs font-bold text-[#0B253B] hover:border-[#0B253B] hover:bg-[#0B253B] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]";

export default function BlogSocialShare({ url, title, image }: { url: string; title: string; image: string }) {
  const encodedUrl = encodeURIComponent(url); const encodedTitle = encodeURIComponent(title); const encodedImage = encodeURIComponent(image);
  const links = [
    ["Facebook", "f", `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
    ["X", "X", `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`],
    ["Pinterest", "P", `https://pinterest.com/pin/create/button/?url=${encodedUrl}&media=${encodedImage}&description=${encodedTitle}`],
    ["LinkedIn", "in", `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`],
    ["Telegram", "T", `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`],
  ];
  return <section aria-labelledby="share-heading" className="my-9 border-y border-slate-200 py-5"><div className="flex flex-wrap items-center gap-3"><h2 id="share-heading" className="mr-2 text-sm font-semibold uppercase tracking-[0.09em] text-[#0B253B]">Share</h2>{links.map(([label, text, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${label}`} className={itemClass}>{text}</a>)}</div></section>;
}
