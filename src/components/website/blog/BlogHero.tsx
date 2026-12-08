import Image from "next/image";
import type { PublicBlogSettings } from "@/lib/cms/blog-types";

export default function BlogHero({ settings }: { settings: PublicBlogSettings | null }) {
  return <section aria-labelledby="blog-hero-heading" className="relative isolate flex h-[260px] items-center overflow-hidden bg-[#0B253B] sm:h-[340px] lg:h-[410px]">
    {settings && <>
      <Image src={settings.mobile_hero_image} alt={settings.hero_image_alt} fill preload unoptimized sizes="100vw" className="object-cover sm:hidden" />
      <Image src={settings.desktop_hero_image} alt="" fill preload unoptimized sizes="100vw" className="hidden object-cover sm:block" />
    </>}
    <div aria-hidden="true" className="absolute inset-0 bg-[#0B253B]/35" />
    <div className="relative z-10 mx-auto w-full max-w-[1700px] px-5 sm:px-8 lg:px-20 xl:px-28">
      <h1 id="blog-hero-heading" className="font-serif text-[clamp(2.7rem,5vw,4.4rem)] font-normal leading-none text-white">{settings?.page_heading ?? "Blogs"}</h1>
    </div>
  </section>;
}
