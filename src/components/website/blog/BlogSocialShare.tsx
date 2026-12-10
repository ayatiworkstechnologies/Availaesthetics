import Image from "next/image";
import type { BlogSocialLink, BlogSocialPlatform } from "@/lib/cms/blog-types";

const itemClass = "inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-[#0B253B] shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]";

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
  const fallbackLinks: Array<BlogSocialLink & { platform: BlogSocialPlatform }> = [
    { platform: "facebook", logo: "", logo_alt: "Facebook", url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { platform: "x", logo: "", logo_alt: "X", url: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}` },
    { platform: "pinterest", logo: "", logo_alt: "Pinterest", url: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&media=${encodedImage}&description=${encodedTitle}` },
    { platform: "linkedin", logo: "", logo_alt: "LinkedIn", url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
    { platform: "telegram", logo: "", logo_alt: "Telegram", url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}` },
  ];
  const visibleLinks: Array<BlogSocialLink & { platform?: BlogSocialPlatform }> = links.length > 0 ? links : fallbackLinks;

  return <section aria-labelledby="share-heading" className="my-9 border-y border-slate-200 py-5"><div className="flex flex-wrap items-center gap-3"><h2 id="share-heading" className="mr-2 text-sm font-semibold uppercase tracking-[0.09em] text-[#0B253B]">Share</h2>{visibleLinks.map((link, index) => {
    const label = link.logo_alt || (link.platform ? platformName[link.platform] : `Social link ${index + 1}`);
    return <a key={`${link.logo || link.platform || "social"}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${label}`} className={`${itemClass} ${link.logo ? "bg-transparent" : "border border-[#0B253B]/15 bg-white"}`}>{link.logo ? <span className="relative block h-full w-full"><Image src={link.logo} alt="" fill unoptimized sizes="48px" className="object-cover" /></span> : link.platform ? <BrandIcon platform={link.platform} /> : null}</a>;
  })}</div></section>;
}
