import type { BlogSocialLink, BlogSocialPlatform } from "@/lib/cms/blog-types";

const itemClass = "inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#0B253B]/20 text-[#0B253B] transition-colors hover:border-[#0B253B] hover:bg-[#0B253B] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]";

const platformName: Record<BlogSocialPlatform, string> = {
  facebook: "Facebook",
  x: "X",
  pinterest: "Pinterest",
  linkedin: "LinkedIn",
  telegram: "Telegram",
};

function BrandIcon({ platform }: { platform: BlogSocialPlatform }) {
  if (platform === "facebook") return <span aria-hidden="true" className="text-lg font-bold">f</span>;
  if (platform === "x") return <span aria-hidden="true" className="text-base font-semibold">X</span>;
  if (platform === "pinterest") return <span aria-hidden="true" className="text-lg font-bold">P</span>;
  if (platform === "linkedin") return <span aria-hidden="true" className="text-sm font-bold">in</span>;
  return <span aria-hidden="true" className="text-lg">➤</span>;
}

export default function BlogSocialShare({ url, title, image, links }: {
  url: string;
  title: string;
  image: string;
  links: BlogSocialLink[];
}) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const encodedImage = encodeURIComponent(image);
  const fallbackLinks: BlogSocialLink[] = [
    { platform: "facebook", url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { platform: "x", url: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}` },
    { platform: "pinterest", url: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&media=${encodedImage}&description=${encodedTitle}` },
    { platform: "linkedin", url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
    { platform: "telegram", url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}` },
  ];
  const visibleLinks = links.length > 0 ? links : fallbackLinks;

  return <section aria-labelledby="share-heading" className="my-9 border-y border-slate-200 py-5"><div className="flex flex-wrap items-center gap-3"><h2 id="share-heading" className="mr-2 text-sm font-semibold uppercase tracking-[0.09em] text-[#0B253B]">Share</h2>{visibleLinks.map((link) => <a key={link.platform} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${platformName[link.platform]}`} className={itemClass}><BrandIcon platform={link.platform} /></a>)}</div></section>;
}
