export type LinkSetting = { id: string; label: string; href: string | null; visible: boolean; order: number };
export type HeaderLink = LinkSetting & { category_slug?: string | null; category_id?: number | null };
export type ColumnSetting = Omit<LinkSetting, "href"> & { links: LinkSetting[] };

type Brand = { logo: string | null; logo_alt: string };
export type HeaderSettings = Brand & {
  logo_href: string; top_visible: boolean; top_heading: string; social_visible: boolean;
  cta_visible: boolean; cta_label: string; cta_href?: string | null; navigation: HeaderLink[];
  locations_visible?: boolean; email?: string | null; email_visible?: boolean; phone?: string | null; phone_visible?: boolean;
};
export type FooterSettings = Brand & {
  logo_href?: string | null;
  description: string; columns: ColumnSetting[]; copyright_visible: boolean; copyright: string;
  credit_visible: boolean; credit_label: string; credit_href: string | null;
  social_visible?: boolean;
};
export const socialPlatforms = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", youtube: "YouTube", tiktok: "TikTok", x: "X", pinterest: "Pinterest" } as const;
export type SocialPlatform = keyof typeof socialPlatforms;
export type SocialSettings = {
  links: { platform: SocialPlatform; href: string | null; visible: boolean; order?: number }[];
};
export const validEmail = (value: string) => /^[\w.+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value);
export const validPhone = (value: string) => /^\+?[0-9(). -]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""));

export function visibleSocial(settings?: SocialSettings) {
  return (settings?.links ?? []).filter(link => {
    if (!link.visible || !link.href || !/^https:\/\/[^/]/i.test(link.href) || /[\s\\]/.test(link.href)) return false;
    try { const url = new URL(link.href); return Boolean(url.hostname) && !url.username && !url.password && url.port !== "0"; }
    catch { return false; }
  }).sort((a,b) => (a.order ?? 0) - (b.order ?? 0));
}
export type WebsiteChrome = { header: HeaderSettings; footer: FooterSettings; social: SocialSettings };
export type ChromeSection = keyof WebsiteChrome;
export type Snapshot<T> = {
  draft_content: T; published_content: T; version: number; published_version: number;
  saved_at: string | null; published_at: string | null;
};

export const systemHeaderItems = ["aesthetics", "wellness", "concerns", "about", "membership", "blogs", "locations"];
export const MAX_FOOTER_COLUMNS = 4;

export function visibleInOrder<T extends { visible: boolean; order: number }>(items: T[]) {
  return items.filter(({ visible }) => visible).sort((first, second) => first.order - second.order);
}
