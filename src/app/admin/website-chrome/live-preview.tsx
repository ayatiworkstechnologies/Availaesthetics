"use client";

import { Laptop, Smartphone } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import SiteHeader from "@/components/website/layout/SiteHeader";
import SiteFooter from "@/components/website/layout/SiteFooter";
import { validNavigationLink } from "@/app/admin/treatments/treatment-types";
import type { MainWebsiteNavigation } from "@/lib/cms/navigation-types";
import type { FooterSettings, HeaderSettings, SocialSettings } from "@/lib/cms/website-chrome";

const frameDocument = "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'></head><body></body></html>";
const safePreviewLink = (href?: string | null) => href && validNavigationLink(href) ? href.trim() : null;

export function LivePreview({ header, footer, social, navigation }: {
  header: HeaderSettings | null; footer: FooterSettings | null; social: SocialSettings; navigation: MainWebsiteNavigation;
}) {
  const [mobileSelection, setMobile] = useState<boolean | null>(null);
  const [frameBody, setFrameBody] = useState<HTMLElement | null>(null);
  const [available, setAvailable] = useState(0);
  const [headerSize, setHeaderSize] = useState({ height: 125, expanded: false });
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const mobile = mobileSelection ?? (available > 0 && available < 600);
  const isHeader = Boolean(header);
  const width = mobile ? 390 : 1440;
  const height = isHeader ? (headerSize.expanded ? (mobile ? 480 : 460) : headerSize.height + 4) : (mobile ? 660 : 450);
  const scale = available ? Math.min(1, available / width) : 0;
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const resize = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    resize.observe(node);
    return () => resize.disconnect();
  }, []);

  const initialize = useCallback((frame: HTMLIFrameElement) => {
    const doc = frame.contentDocument;
    if (!doc?.body || doc.getElementById("preview-overrides")) return;
    doc.documentElement.className = document.documentElement.className;
    doc.body.className = document.body.className;
    for (const css of document.head.querySelectorAll('link[rel="stylesheet"], style')) {
      doc.head.append(css.cloneNode(true));
    }
    const overrides = doc.createElement("style");
    overrides.id = "preview-overrides";
    overrides.textContent = "body { margin: 0; } header { position: relative !important; } html { overflow-x: hidden; }";
    doc.head.append(overrides);
    setFrameBody(doc.body);
  }, []);

  useEffect(() => {
    // The iframe can finish loading before React hydrates the editor.
    const ready = requestAnimationFrame(() => {
      if (frame.current) initialize(frame.current);
    });
    return () => cancelAnimationFrame(ready);
  }, [initialize]);

  useEffect(() => {
    if (!isHeader || !frameBody) return;
    const node = frameBody.querySelector("header");
    if (!node) return;
    const measure = () => {
      const expanded = Array.from(node.querySelectorAll("[data-preview-panel]")).some(panel =>
        panel.getAttribute("aria-hidden") !== "true" && panel.getClientRects().length > 0);
      const height = Math.ceil(node.getBoundingClientRect().height);
      if (height > 0) setHeaderSize(previous => previous.height === height && previous.expanded === expanded ? previous : { height, expanded });
    };
    const resize = new ResizeObserver(measure);
    const mutation = new MutationObserver(measure);
    resize.observe(node);
    mutation.observe(node, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-hidden"] });
    const raf = requestAnimationFrame(measure);
    return () => { resize.disconnect(); mutation.disconnect(); cancelAnimationFrame(raf); };
  }, [frameBody, isHeader, mobile]);

  const safeSocial = { links: social.links.map(link => ({ ...link, href: safePreviewLink(link.href) })) };
  const headerSettings = header && {
    ...header,
    logo_href: safePreviewLink(header.logo_href) ?? "/",
    cta_href: safePreviewLink(header.cta_href),
    navigation: header.navigation.map(link => ({ ...link, href: safePreviewLink(link.href) })),
  };
  const footerSettings = footer && {
    ...footer,
    logo_href: safePreviewLink(footer.logo_href),
    credit_href: safePreviewLink(footer.credit_href),
    columns: footer.columns.map(column => ({
      ...column, links: column.links.map(link => ({ ...link, href: safePreviewLink(link.href) })),
    })),
  };

  return <section aria-label="Live preview" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
      <div><h2 className="text-lg font-semibold">Live preview</h2><p className="text-xs text-slate-600">Updates as you edit.</p></div>
      <div role="group" aria-label="Preview size" className="flex gap-1 rounded-xl bg-[#F5F7F9] p-1">
        {[{ label: "Desktop", value: false, Icon: Laptop }, { label: "Mobile", value: true, Icon: Smartphone }].map(({ label, value, Icon }) =>
          <button type="button" key={label} aria-pressed={mobile === value} onClick={() => setMobile(value)}
            className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#287979] ${mobile === value ? "bg-white text-[#0B253B] shadow-sm" : "text-slate-600 hover:text-[#0B253B]"}`}>
            <Icon size={16} aria-hidden="true" />{label}
          </button>)}
      </div>
    </div>
    <div className="bg-[#F5F7F9] p-3 sm:p-5">
      <div ref={stage} className="relative mx-auto w-full max-w-full overflow-hidden rounded-xl" style={{ height: Math.max(100, height * scale) }}>
        <iframe ref={frame} title={`Live ${header ? "header" : "footer"} preview`} srcDoc={frameDocument} sandbox="allow-same-origin"
          onLoad={event => initialize(event.currentTarget)}
          className="absolute top-0 border-0 bg-white shadow-sm" style={{ width, height, left: Math.max(0, (available - width * scale) / 2), transform: `scale(${scale})`, transformOrigin: "top left" }} />
        {frameBody && createPortal(<div onClickCapture={event => {
          if ((event.target as HTMLElement).closest("a")) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}>
          {headerSettings && <SiteHeader data={navigation} settings={headerSettings} social={safeSocial} />}
          {footerSettings && <SiteFooter locations={navigation.locations} settings={footerSettings} social={safeSocial} />}
        </div>, frameBody)}
      </div>
    </div>
  </section>;
}
