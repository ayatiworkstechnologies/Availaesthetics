
"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { SocialIcon } from "./SocialIcon";
import { MAX_FOOTER_COLUMNS, socialPlatforms, visibleSocial, visibleInOrder, type FooterSettings, type SocialSettings } from "@/lib/cms/website-chrome";

import {
  footerBrandDescription,
  footerLocationLinks,
  footerGroups,
  type FooterLink,
} from "@/lib/cms/footer-preview";

// =====================================
// FOOTER LOGO
// =====================================

function FooterLogo({ homeHref, settings }: { homeHref: string; settings?: FooterSettings }) {
  return (
    <Link
      href={settings?.logo_href || homeHref}
      aria-label="Avail Aesthetics MD homepage"
      className="
        group relative block
        h-[74px] w-[195px]
        cursor-pointer
        transition-opacity duration-300
        hover:opacity-90
        focus-visible:rounded
        focus-visible:outline-2
        focus-visible:outline-offset-4
        focus-visible:outline-white
        sm:w-[205px]
      "
    >
      {/* Original footer logo */}
      <Image
        src={settings?.logo ?? "/avail/brand/footer-logo.svg"}
        unoptimized={Boolean(settings?.logo)}
        alt={settings?.logo_alt ?? "Avail Aesthetics MD"}
        fill
        sizes="205px"
        className="object-contain object-left"
      />

      {/* White wordmark overlay */}
      {!settings?.logo && <Image
        src="/avail/brand/logo.svg"
        alt=""
        aria-hidden="true"
        fill
        sizes="205px"
        className="
          pointer-events-none
          object-contain object-left
          brightness-0 invert
        "
        style={{
          clipPath: "inset(0 0 0 34%)",
        }}
      />}
    </Link>
  );
}

// =====================================
// SOCIAL MEDIA ICONS
// =====================================

// =====================================
// SOCIAL LINK
// =====================================

function SocialLink({
  social,
}: {
  social: SocialSettings["links"][number];
}) {
  const label = socialPlatforms[social.platform];

  const commonStyles = `
    inline-grid size-[30px] shrink-0
    place-items-center
    rounded-full
    border border-white/30
    text-white/75
    transition-all duration-300 ease-out
    sm:size-8
  `;

  if (!social.href) return null;

  return (
    <a
      href={social.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Avail Aesthetics MD on ${label}`}
      className={`
        ${commonStyles}
        cursor-pointer

        hover:-translate-y-0.5
        hover:border-[#83DCE5]
        hover:bg-[#83DCE5]
        hover:text-[#0B253B]
        hover:shadow-[0_5px_14px_rgba(0,0,0,0.15)]

        focus-visible:outline-2
        focus-visible:outline-offset-3
        focus-visible:outline-white

        motion-reduce:transform-none
      `}
    >
      <SocialIcon platform={social.platform} />
    </a>
  );
}

// =====================================
// FOOTER NAVIGATION LINK
// =====================================

function FooterNavLink({
  link,
}: {
  link: FooterLink;
}) {
  const baseStyles = `
    relative inline-block
    max-w-full [overflow-wrap:anywhere]
    text-[12px]
    font-normal
    leading-[1.65]
    tracking-[0.005em]
    sm:text-[12.5px]
  `;

  // Pages without configured URLs
  // will not navigate to broken routes.
  if (!link.href) {
    return (
      <span
        className={`
          ${baseStyles}
          cursor-default
          text-[#A4B4C1]
        `}
      >
        {link.label}
      </span>
    );
  }

  return (
    <Link
      href={link.href}
      className={`
        ${baseStyles}
        group cursor-pointer
        text-[#A4B4C1]

        transition-all duration-300 ease-out

        hover:translate-x-1
        hover:text-white

        focus-visible:rounded-sm
        focus-visible:text-white
        focus-visible:outline-2
        focus-visible:outline-offset-3
        focus-visible:outline-[#83DCE5]

        motion-reduce:transform-none

        after:absolute
        after:bottom-[-3px]
        after:left-0
        after:h-[1px]
        after:w-0
        after:bg-[#83DCE5]
        after:transition-[width]
        after:duration-300
        after:ease-out

        hover:after:w-full
        focus-visible:after:w-full
      `}
    >
      {link.label}
    </Link>
  );
}

// =====================================
// FOOTER COLUMN
// =====================================

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: FooterLink[];
}) {
  return (
    <nav
      aria-label={`${title} footer links`}
      className="
        min-w-0
        lg:border-l
        lg:border-white/15
        lg:pl-5
        xl:pl-6
      "
    >
      {/* COLUMN HEADING */}
      <h3
        className="
          mb-5
          text-[10px]
          font-semibold
          uppercase
          tracking-[0.13em]
          [overflow-wrap:anywhere]
          text-white
          sm:text-[11px]
        "
      >
        {title}
      </h3>

      {/* NAVIGATION LINKS */}
      <ul className="space-y-2.5">
        {links.map((link, index) => (
          <li
            key={`${link.label}-${index}`}
            className="min-w-0"
          >
            <FooterNavLink link={link} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

// =====================================
// MAIN SITE FOOTER
// =====================================

type SiteFooterProps = {
  homeHref?: string;
  locations?: FooterLink[];
  settings?: FooterSettings;
  social?: SocialSettings;
};

const subscribeToYear = () => () => {};

export default function SiteFooter({
  homeHref = "/",
  locations = footerLocationLinks,
  settings,
  social,
}: SiteFooterProps) {
  // Keep server output deterministic while reading the browser year after
  // hydration. useSyncExternalStore avoids a state update inside an effect.
  const currentYear = useSyncExternalStore(
    subscribeToYear,
    () => new Date().getFullYear(),
    () => 2026
  );

  const groups = settings
    ? visibleInOrder(settings.columns).slice(0, MAX_FOOTER_COLUMNS).map(column => ({
      key: column.id, title: column.label, links: column.id === "locations" ? locations : visibleInOrder(column.links),
    }))
    : [{ key: "locations", title: "LOCATIONS", links: locations }, ...footerGroups.map(group => ({ key: group.title, ...group }))];
  const socialLinks = settings?.social_visible === false ? [] : visibleSocial(social);
  const creditHref = settings ? settings.credit_href : "https://ayatiworks.com/";
  const Credit = creditHref ? "a" : "span";
  const desktopGrid = [
    "lg:grid-cols-1",
    "lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]",
    "lg:grid-cols-[minmax(0,1.45fr)_repeat(2,minmax(0,1fr))]",
    "lg:grid-cols-[minmax(0,1.45fr)_repeat(3,minmax(0,1fr))]",
    "lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(0,0.65fr)_minmax(0,0.75fr)_minmax(0,1.1fr)] xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.65fr)_minmax(0,0.75fr)_minmax(0,1.1fr)]",
  ][groups.length];

  return (
    <footer
      aria-label="Avail Aesthetics MD footer"
      className="w-full bg-[#0B253B] text-white"
    >
      {/* MAIN FOOTER CONTAINER */}
      <div
        className="
          mx-auto w-full
          max-w-[1600px]

          px-5
          pb-10 pt-11

          sm:px-7
          sm:pb-12 sm:pt-12

          lg:px-10
          lg:pb-14 lg:pt-12

          xl:px-12
        "
      >
        {/* =================================
            FOOTER CONTENT GRID
        ================================= */}

        <div
          className={`
            grid grid-cols-2
            gap-x-8 gap-y-10

            sm:gap-x-10
            sm:gap-y-12

            lg:gap-x-4
            lg:gap-y-0

            xl:gap-x-5
            ${desktopGrid}
          `}
        >
          {/* =================================
              BRAND COLUMN
          ================================= */}

          <div
            className="
              col-span-2 min-w-0
              lg:col-span-1
              lg:pr-5
            "
          >
            <FooterLogo homeHref={homeHref} settings={settings} />

            <p
              className="
                mt-5
                max-w-[245px]
                text-[12px]
                font-normal
                leading-[1.75]
                text-[#A4B4C1]
                sm:text-[12.5px]
              "
            >
              {settings?.description ?? footerBrandDescription}
            </p>
          </div>

          {groups.map((group) => (
            <FooterColumn
              key={group.key}
              title={group.title}
              links={group.links}
            />
          ))}
        </div>

        {/* =================================
            COPYRIGHT AND SOCIAL LINKS
        ================================= */}

        <div
          className="
            mt-12
            flex flex-col gap-5

            sm:mt-14
            sm:flex-row
            sm:items-center
            sm:justify-between

            lg:mt-11
          "
        >
          {/* COPYRIGHT */}
          <p
            className="
              text-[10px]
              font-normal
              leading-[1.8]
              tracking-[0.005em]
              text-[#8FA3B3]
              sm:text-[11px]
            "
          >
            {settings?.copyright_visible !== false && (
              (settings?.copyright ?? "Copyright ? {year} Avail Aesthetics MD ? All rights reserved.")
                .replaceAll("{year}", String(currentYear))
            )}
            {settings?.credit_visible !== false && <>
            {settings?.copyright_visible !== false && <span className="hidden sm:inline">{" | "}</span>}
            <span className="block sm:inline">
              Designed by{" "}
              <Credit
                href={creditHref ?? undefined}
                target={creditHref?.startsWith("https://") ? "_blank" : undefined}
                rel={creditHref?.startsWith("https://") ? "noopener noreferrer" : undefined}
                className="
      inline-block
      cursor-pointer
      font-semibold
      uppercase
      tracking-[0.05em]
      text-[#A4B4C1]
      transition-all
      duration-300
      ease-out
      hover:text-[#83DCE5]
      hover:underline
      hover:underline-offset-4
      focus-visible:rounded-sm
      focus-visible:outline-2
      focus-visible:outline-offset-2
      focus-visible:outline-[#83DCE5]
    "
              >
                {settings?.credit_label ?? "AYATIWORKS"}
              </Credit>
            </span>
            </>}
          </p>

          {/* SOCIAL ICONS */}
          <div
            className="
              flex shrink-0
              items-center gap-2
            "
          >
            {socialLinks.map((social) => (
              <SocialLink
                key={social.platform}
                social={social}
              />
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
