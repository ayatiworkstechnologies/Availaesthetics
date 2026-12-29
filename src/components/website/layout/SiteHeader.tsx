"use client";

import {
    useEffect,
    useRef,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import Image from "next/image";
import Link from "next/link";
import { SocialIcon } from "./SocialIcon";

import { socialPlatforms, validEmail, validPhone, visibleSocial, visibleInOrder, type HeaderSettings, type SocialSettings } from "@/lib/cms/website-chrome";
import { footerLocationLinks } from "@/lib/cms/footer-preview";
import type { MainWebsiteNavigation, NavigationLink, TreatmentSubcategory } from "@/lib/cms/navigation-types";

// ----------------------------------------
// Types and navigation configuration
// ----------------------------------------

type MenuKey = string;

type NavigationItem = {
    id?: string;
    label: string;
    href?: string | null;
    menu?: MenuKey;
};

const defaultNavigation: NavigationItem[] = [
    { label: "AESTHETICS", menu: "aesthetics" },
    { label: "WELLNESS", menu: "wellness" },
    { label: "CONCERNS", href: null },
    { label: "ABOUT", href: "/about-us" },
    { label: "MEMBERSHIP", href: "/membership" },
    { label: "BLOGS", href: "/blog" },
    { label: "LOCATIONS", menu: "locations" },
];

// ----------------------------------------
// SVG Icons
// ----------------------------------------

function ChevronIcon({ open = false }: { open?: boolean }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-in-out motion-reduce:transition-none ${open ? "rotate-180" : "rotate-0"
                }`}
        >
            <path d="m6 9 6 6 6-6" />
        </svg>
    );
}

function ArrowRightIcon() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
        >
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
        </svg>
    );
}

function MenuIcon() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="h-6 w-6"
        >
            <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="h-6 w-6"
        >
            <path d="M5 5l14 14M19 5 5 19" />
        </svg>
    );
}

function TreatmentMegaMenu({
    categories,
    label,
    selectedCategory,
    onCategoryChange,
    onNavigate,
}: {
    categories: TreatmentSubcategory[];
    label: string;
    onNavigate: () => void;
    selectedCategory: number;
    onCategoryChange: (index: number) => void;
}) {
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const activeCategory =
        categories[selectedCategory] ??
        categories[0];

    if (!activeCategory) return <p className="px-9 py-8 text-sm text-slate-500">No published treatments available.</p>;

    function handleCategoryKeyDown(
        event: ReactKeyboardEvent<HTMLButtonElement>,
        index: number
    ) {
        let nextIndex = index;

        if (event.key === "ArrowRight") {
            nextIndex = (index + 1) % categories.length;
        } else if (event.key === "ArrowLeft") {
            nextIndex =
                (index - 1 + categories.length) %
                categories.length;
        } else if (event.key === "Home") {
            nextIndex = 0;
        } else if (event.key === "End") {
            nextIndex = categories.length - 1;
        } else {
            return;
        }

        event.preventDefault();

        onCategoryChange(nextIndex);
        tabRefs.current[nextIndex]?.focus();
    }

    return (
        <div className="px-6 pb-7 pt-3 lg:px-9">
            {/* CATEGORY TABS */}
            <div
                role="tablist"
                aria-label={`${label} treatment categories`}
                className="grid grid-cols-4 gap-x-4 2xl:grid-cols-5 border-b border-[#0B253B]/10 xl:gap-x-6"
            >
                {categories.map((category, index) => {
                    const isActive = selectedCategory === index;

                    return (
                        <button
                            key={category.label}
                            ref={(node) => {
                                tabRefs.current[index] = node;
                            }}
                            id={`avail-category-tab-${index}`}
                            type="button"
                            role="tab"
                            tabIndex={isActive ? 0 : -1}
                            aria-selected={isActive}
                            aria-controls="avail-category-panel"
                            onMouseEnter={() =>
                                onCategoryChange(index)
                            }
                            onFocus={() =>
                                onCategoryChange(index)
                            }
                            onClick={() =>
                                onCategoryChange(index)
                            }
                            onKeyDown={(event) =>
                                handleCategoryKeyDown(event, index)
                            }
                            className="group flex min-h-[58px] min-w-0 cursor-pointer items-center justify-start text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#0B253B]"
                        >
                            {/* Label-sized active underline */}
                            <span
                                className={`relative inline-flex h-full max-w-full items-center text-[10px] font-semibold uppercase tracking-[0.03em] transition-colors duration-200 xl:text-[12px] ${isActive
                                    ? "text-[#0B253B]"
                                    : "text-[#64748B] group-hover:text-[#0B253B]"
                                    }`}
                            >
                                <span className="break-words [overflow-wrap:anywhere]">{category.label}</span>

                                <span
                                    aria-hidden="true"
                                    className={`absolute bottom-0 left-1/2 h-[3px] w-full -translate-x-1/2 rounded-full bg-[#0B253B] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${isActive
                                        ? "scale-x-100 opacity-100"
                                        : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                                        }`}
                                />
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* SELECTED CATEGORY CONTENT */}
            <div
                id="avail-category-panel"
                role="tabpanel"
                aria-labelledby={`avail-category-tab-${selectedCategory}`}
                tabIndex={0}
                className="min-h-[155px] pt-5 focus-visible:outline-2 focus-visible:outline-[#0B253B]"
            >
                <div
                    key={activeCategory.label}
                    className="grid w-full max-w-[510px] grid-cols-2 gap-x-9 gap-y-3 motion-safe:animate-[availMenuReveal_250ms_ease-out]"
                >
                    {activeCategory.treatments.map((treatment) => (
                        <Link
                            key={treatment.href}
                            href={treatment.href}
                            prefetch={false}
                            onClick={onNavigate}
                            className="inline-flex min-h-8 w-fit items-center text-[12px] leading-5 text-[#222222] [overflow-wrap:anywhere] hover:underline focus-visible:outline-2 xl:text-[13px]"
                        >
                            {treatment.label}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ----------------------------------------
// Mobile Aesthetics Category Accordion
// ----------------------------------------

function MobileTreatmentMenu({ categories, onNavigate }: { categories: TreatmentSubcategory[]; onNavigate: () => void }) {
    const [activeCategory, setActiveCategory] =
        useState<number | null>(0);

    return (
        <div className="pb-4 pl-3">
            {categories.length === 0 && <p className="py-3 text-sm text-slate-500">No published treatments available.</p>}
            {categories.map((category, index) => {
                const expanded = activeCategory === index;

                return (
                    <div
                        key={category.label}
                        className="border-b border-[#0B253B]/10 last:border-0"
                    >
                        <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={`avail-mobile-category-${index}`}
                            onClick={() =>
                                setActiveCategory(expanded ? null : index)
                            }
                            className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 py-3 text-left text-xs font-semibold transition-colors duration-200 ${expanded
                                ? "text-[#0B253B]"
                                : "text-slate-500 hover:text-[#0B253B]"
                                }`}
                        >
                            <span className="break-words [overflow-wrap:anywhere]">{category.label}</span>
                            <ChevronIcon open={expanded} />
                        </button>

                        {expanded && (
                            <div
                                id={`avail-mobile-category-${index}`}
                                className="space-y-1 pb-4 pl-3 motion-safe:animate-[availMenuReveal_250ms_ease-out]"
                            >
                                {category.treatments.map((treatment) => (
                                    <Link
                                        key={treatment.href}
                                        href={treatment.href}
                                        prefetch={false}
                                        onClick={onNavigate}
                                        className="flex min-h-11 items-center py-2 text-sm text-[#222222] [overflow-wrap:anywhere] hover:underline focus-visible:outline-2"
                                    >
                                        {treatment.label}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

// ----------------------------------------
// Main Site Header
// ----------------------------------------

function LocationLink({ location, className, onClick, children }: {
    location: NavigationLink;
    className: string;
    onClick?: () => void;
    children: React.ReactNode;
}) {
    return location.href
        ? <Link href={location.href} onClick={onClick} className={className}>{children}</Link>
        : <span className={className}>{children}</span>;
}

function TopBarSeparator() {
    return <span aria-hidden="true" className="font-normal text-white/50">|</span>;
}

const approvedNavigation: MainWebsiteNavigation = { treatments: [], locations: footerLocationLinks };

export default function SiteHeader({ data = approvedNavigation, loading = false, settings, social }: {
    settings?: HeaderSettings;
    social?: SocialSettings;
    data?: MainWebsiteNavigation;
    loading?: boolean;
}) {
    const headerRef = useRef<HTMLElement>(null);

    const [desktopMenu, setDesktopMenu] =
        useState<MenuKey | null>(null);

    const [renderedDesktopMenu, setRenderedDesktopMenu] =
        useState<MenuKey>("aesthetics");

    const [selectedCategory, setSelectedCategory] =
        useState(0);

    const [mobileOpen, setMobileOpen] =
        useState(false);

    const [mobileSection, setMobileSection] =
        useState<MenuKey | null>(null);

    const isDesktopMenuOpen = desktopMenu !== null;
    const desktopBranch = data.treatments.find(({ slug }) => slug === renderedDesktopMenu);
    const locations = data.locations;
    const navigation: NavigationItem[] = settings ? visibleInOrder(settings.navigation).map(item => {
        const legacySlug = item.category_slug ?? (item.id === "aesthetics" || item.id === "wellness" ? item.id : undefined);
        const branch = data.treatments.find(category => item.category_id ? category.id === item.category_id : category.slug === legacySlug);
        return { ...item, menu: item.id === "locations" ? "locations" : branch?.slug };
    }) : defaultNavigation;
    const socialLinks = settings?.social_visible === false ? [] : visibleSocial(social);
    const email = settings?.email_visible && settings.email && validEmail(settings.email) ? settings.email : null;
    const phone = settings?.phone_visible && settings.phone && validPhone(settings.phone) ? settings.phone : null;
    const ctaHref = settings?.cta_href || undefined;
    const HeaderButton = ctaHref ? "a" : "span";

    function openDesktopMenu(menu: MenuKey) {
        if (loading) return;
        if (menu !== renderedDesktopMenu) {
            setSelectedCategory(0);
        }

        setRenderedDesktopMenu(menu);
        setDesktopMenu(menu);
    }

    function toggleMobileSection(menu: MenuKey) {
        setMobileSection((current) =>
            current === menu ? null : menu
        );
    }

    function closeMenus() {
        setDesktopMenu(null);
        setMobileSection(null);
        setMobileOpen(false);
    }

    // Close navigation on Escape and outside clicks
    useEffect(() => {
        const ownerDocument = headerRef.current?.ownerDocument ?? document;
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                headerRef.current?.querySelector<HTMLButtonElement>(
                    'button[aria-expanded="true"][aria-controls="avail-desktop-megamenu"], button[aria-expanded="true"][aria-controls="avail-mobile-menu"]'
                )?.focus();
                setDesktopMenu(null);
                setMobileSection(null);
                setMobileOpen(false);
            }
        }

        function onPointerDown(event: PointerEvent) {
            if (
                headerRef.current &&
                !headerRef.current.contains(
                    event.target as Node
                )
            ) {
                setDesktopMenu(null);
                setMobileSection(null);
                setMobileOpen(false);
            }
        }

        ownerDocument.addEventListener("keydown", onKeyDown);
        ownerDocument.addEventListener("pointerdown", onPointerDown);

        return () => {
            ownerDocument.removeEventListener(
                "keydown",
                onKeyDown
            );

            ownerDocument.removeEventListener(
                "pointerdown",
                onPointerDown
            );
        };
    }, []);

    return (

        <header
            ref={headerRef}
            aria-busy={loading}
            className="sticky top-0 z-[100] w-full bg-white text-[#0B253B] shadow-[0_2px_12px_rgba(11,37,59,0.06)]"
        >

            {/* Smooth category-change animation */}
            <style>{`
        @keyframes availMenuReveal {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

            {/* TOP NAVY LOCATION BAR */}
            {settings?.top_visible !== false && (settings?.locations_visible !== false || email || phone || socialLinks.length > 0) && <div className="bg-[#0B253B] text-white">
                <div className="mx-auto flex min-h-12 max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-0 px-4 text-[10px] font-semibold leading-4 tracking-[0.03em] sm:px-6 sm:text-[11px] lg:px-8">
                    {settings?.locations_visible !== false && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1 py-2 uppercase [overflow-wrap:anywhere]">
                        <span>{settings?.top_heading ?? "LOCATIONS:"}</span>

                        {locations.map((location, index) => (
                            <span
                                key={location.label}
                                className="inline-flex items-center gap-2"
                            >
                                <LocationLink
                                    location={location}
                                    className="cursor-pointer transition-colors duration-200 hover:text-[#9AEFF0] hover:underline"
                                >
                                    {location.label.toUpperCase()}
                                </LocationLink>

                                {index < locations.length - 1 && <TopBarSeparator />}
                            </span>
                        ))}
                    </div>}

                    {(email || phone) && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1 py-2 md:flex-1 md:justify-center">
                        {email && <a href={`mailto:${email}`} className="break-all hover:underline hover:text-[#9AEFF0]">{email}</a>}
                        {phone && <span className="inline-flex items-center gap-2">
                            {email && <TopBarSeparator />}
                            <a href={`tel:${phone.replace(/[^+0-9]/g, "")}`} className="hover:underline hover:text-[#9AEFF0]">{phone}</a>
                        </span>}
                    </div>}
                    {socialLinks.length > 0 && <div className="ml-auto flex shrink-0 items-center gap-2 py-2">
                        {socialLinks.map(item => <a key={item.platform} href={item.href ?? undefined} aria-label={socialPlatforms[item.platform]} target="_blank" rel="noopener noreferrer"
                            className="grid size-6 shrink-0 place-items-center rounded-full border border-white/35 hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2">
                            <SocialIcon platform={item.platform} />
                        </a>)}
                    </div>}
                </div>
            </div>}

            {/* MAIN WHITE HEADER */}
            <div
                className="relative border-b border-[#0B253B]/10 bg-white"
                onMouseLeave={() => setDesktopMenu(null)}
                onBlurCapture={(event) => {
                    if (
                        !event.currentTarget.contains(
                            event.relatedTarget as Node | null
                        )
                    ) {
                        setDesktopMenu(null);
                    }
                }}
            >
                <div className="mx-auto flex min-h-[78px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

                    {/* ORIGINAL LOGO */}
                    <Link
                        href={settings?.logo_href ?? "/"}
                        aria-label="Avail Aesthetics MD home"
                        onMouseEnter={() => setDesktopMenu(null)}
                        className="shrink-0 cursor-pointer"
                    >
                        <Image
                            src={settings?.logo ?? "/avail/brand/logo.svg"}
                            unoptimized={Boolean(settings?.logo)}
                            alt={settings?.logo_alt ?? "Avail Aesthetics MD"}
                            width={140}
                            height={55}
                            priority
                            className="h-auto max-h-[55px] w-[112px] object-contain sm:w-[135px]"
                        />
                    </Link>

                    {/* DESKTOP NAVIGATION */}
                    <nav
                        aria-label="Main navigation"
                        className="hidden min-w-0 flex-wrap items-center justify-center gap-x-4 xl:flex xl:gap-x-6"
                    >
                        {navigation.map((item) => {
                            // Dropdown navigation
                            if (item.menu) {
                                const menu = item.menu;
                                const expanded = desktopMenu === menu;

                                return (
                                    <button
                                        key={item.id ?? item.label}
                                        type="button"
                                        disabled={loading}
                                        aria-expanded={expanded}
                                        aria-controls="avail-desktop-megamenu"
                                        onMouseEnter={() =>
                                            openDesktopMenu(menu)
                                        }
                                        onFocus={() =>
                                            openDesktopMenu(menu)
                                        }
                                        onClick={() =>
                                            openDesktopMenu(menu)
                                        }
                                        className="group relative inline-flex min-h-12 cursor-pointer items-center max-w-full text-xs font-semibold [overflow-wrap:anywhere] tracking-[0.025em] text-[#0B253B] transition-colors duration-200 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]"
                                    >
                                        <span className="relative inline-flex items-center gap-1.5 py-3">
                                            {item.label}

                                            <ChevronIcon open={expanded} />

                                            {/* Animated navigation underline */}
                                            <span
                                                aria-hidden="true"
                                                className={`absolute bottom-0 left-1/2 h-[2px] w-full -translate-x-1/2 rounded-full bg-[#0B253B] transition-transform duration-300 ease-out ${expanded
                                                    ? "scale-x-100"
                                                    : "scale-x-0 group-hover:scale-x-100"
                                                    }`}
                                            />
                                        </span>
                                    </button>
                                );
                            }

                            // Standard navigation links
                            if (!item.href) {
                                return (
                                    <span
                                        key={item.id ?? item.label}
                                        title={`${item.label} page pending CMS URL`}
                                        className="inline-flex min-h-12 items-center max-w-full text-xs font-semibold [overflow-wrap:anywhere] tracking-[0.025em] text-[#0B253B]"
                                    >
                                        {item.label}
                                    </span>
                                );
                            }

                            return (
                                <Link
                                    key={item.id ?? item.label}
                                    href={item.href}
                                    onMouseEnter={() => setDesktopMenu(null)}
                                    className="group relative inline-flex min-h-12 cursor-pointer items-center max-w-full text-xs font-semibold [overflow-wrap:anywhere] tracking-[0.025em] text-[#0B253B] transition-colors duration-200 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]"
                                >
                                    {item.label}

                                    <span
                                        aria-hidden="true"
                                        className="absolute bottom-1 left-1/2 h-[2px] w-full -translate-x-1/2 scale-x-0 rounded-full bg-[#0B253B] transition-transform duration-300 group-hover:scale-x-100"
                                    />
                                </Link>
                            );
                        })}
                    </nav>

                    {/* HEADER ACTIONS */}
                    <div className="flex shrink-0 items-center gap-3">
                        {settings?.cta_visible !== false && <HeaderButton
                            href={ctaHref}
                            title={ctaHref ? undefined : "Booking URL is not configured yet"}
                            target={ctaHref?.toLowerCase().startsWith("https://") ? "_blank" : undefined}
                            rel={ctaHref?.toLowerCase().startsWith("https://") ? "noopener noreferrer" : undefined}
                            className="hidden min-h-11 items-center justify-center rounded-full bg-[#0B253B] px-6 text-center text-xs font-semibold text-white [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 sm:inline-flex xl:max-w-48"
                        >
                            {settings?.cta_label ?? "Book Now"}
                        </HeaderButton>}

                        {/* MOBILE MENU TOGGLE */}
                        <button
                            type="button"
                            disabled={loading}
                            aria-label={
                                mobileOpen
                                    ? "Close navigation"
                                    : "Open navigation"
                            }
                            aria-expanded={mobileOpen}
                            aria-controls="avail-mobile-menu"
                            onClick={() => {
                                setMobileOpen((current) => !current);
                                setDesktopMenu(null);
                            }}
                            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#0B253B]/15 transition-colors duration-200 hover:bg-[#0B253B]/5 focus-visible:outline-2 focus-visible:outline-[#0B253B] xl:hidden"
                        >
                            {mobileOpen ? (
                                <CloseIcon />
                            ) : (
                                <MenuIcon />
                            )}
                        </button>
                    </div>
                </div>

                {/* DESKTOP FLOATING MEGA-MENU */}
                <div
                    id="avail-desktop-megamenu" data-preview-panel=""
                    aria-hidden={!isDesktopMenuOpen}
                    inert={!isDesktopMenuOpen}
                    className={`absolute inset-x-0 top-full z-50 hidden px-4 pt-2 transition-[opacity,transform,visibility] duration-300 ease-out motion-reduce:transition-none sm:px-6 xl:block xl:px-8 ${isDesktopMenuOpen
                        ? "visible pointer-events-auto translate-y-0 opacity-100"
                        : "invisible pointer-events-none -translate-y-2 opacity-0"
                        }`}
                >
                    <div className="mx-auto max-w-[1440px] max-h-[calc(100dvh-145px)] overflow-y-auto overscroll-contain rounded-xl border border-[#0B253B]/10 bg-white shadow-[0_20px_55px_rgba(11,37,59,0.16)]">
                        {renderedDesktopMenu && renderedDesktopMenu !== "locations" && (
                            <TreatmentMegaMenu
                                key={renderedDesktopMenu}
                                label={desktopBranch?.label ?? renderedDesktopMenu}
                                categories={desktopBranch?.subcategories ?? []}
                                selectedCategory={selectedCategory}
                                onCategoryChange={setSelectedCategory}
                                onNavigate={closeMenus}
                            />
                        )}

                        {renderedDesktopMenu === "locations" && (
                            <div className="px-9 py-8">
                                <h3 className="text-xs font-semibold tracking-wide text-[#0B253B]">
                                    OUR LOCATIONS
                                </h3>

                                <div className="mt-5 grid grid-cols-3 gap-4">
                                    {locations.map((location) => (
                                        <LocationLink
                                            key={location.label}
                                            location={location}
                                            onClick={closeMenus}
                                            className="group flex cursor-pointer items-center justify-between rounded-lg border border-[#0B253B]/10 px-5 py-4 text-sm font-medium text-[#0B253B] transition-colors duration-200 hover:bg-[#0B253B]/5"
                                        >
                                            {location.label}

                                            {location.href && <ArrowRightIcon />}
                                        </LocationLink>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* RESPONSIVE MOBILE NAVIGATION */}
                {mobileOpen && (
                    <div
                        id="avail-mobile-menu" data-preview-panel=""
                        className="border-t border-[#0B253B]/10 bg-white motion-safe:animate-[availMenuReveal_250ms_ease-out] xl:hidden"
                    >
                        <nav
                            aria-label="Mobile navigation"
                            className="max-h-[calc(100dvh-120px)] overflow-y-auto px-5 pb-7"
                        >
                            {navigation.map((item) => {
                                // Standard mobile links
                                if (!item.menu && item.href) {
                                    return (
                                        <Link
                                            key={item.id ?? item.label}
                                            href={item.href}
                                            onClick={closeMenus}
                                            className="flex min-h-14 cursor-pointer items-center border-b border-[#0B253B]/10 text-sm font-semibold transition-colors duration-200 hover:text-slate-500"
                                        >
                                            {item.label}
                                        </Link>
                                    );
                                }

                                if (!item.menu) {
                                    return (
                                        <span
                                            key={item.id ?? item.label}
                                            title={`${item.label} page pending CMS URL`}
                                            className="flex min-h-14 items-center border-b border-[#0B253B]/10 text-sm font-semibold"
                                        >
                                            {item.label}
                                        </span>
                                    );
                                }

                                const menu = item.menu;
                                const expanded = mobileSection === menu;

                                return (
                                    <div
                                        key={item.id ?? item.label}
                                        className="border-b border-[#0B253B]/10"
                                    >
                                        {/* MOBILE DROPDOWN BUTTON */}
                                        <button
                                            type="button"
                                            aria-expanded={expanded}
                                            aria-controls={`avail-mobile-section-${menu}`}
                                            onClick={() =>
                                                toggleMobileSection(menu)
                                            }
                                            className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 text-left text-sm font-semibold transition-colors duration-200 hover:text-slate-500"
                                        >
                                            <span>{item.label}</span>
                                            <ChevronIcon open={expanded} />
                                        </button>

                                        {expanded && (
                                            <div
                                                id={`avail-mobile-section-${menu}`}
                                                className="motion-safe:animate-[availMenuReveal_250ms_ease-out]"
                                            >
                                                {menu !== "locations" && (
                                                    <MobileTreatmentMenu
                                                        categories={data.treatments.find(({ slug }) => slug === menu)?.subcategories ?? []}
                                                        onNavigate={closeMenus}
                                                    />
                                                )}

                                                {/* LOCATIONS */}
                                                {menu === "locations" && (
                                                    <div className="space-y-1 pb-4 pl-3">
                                                        {locations.map((location) => (
                                                            <LocationLink
                                                                key={location.label}
                                                                location={location}
                                                                onClick={closeMenus}
                                                                className="block cursor-pointer py-2 text-sm text-[#222222] transition-colors hover:text-[#0B253B] hover:underline"
                                                            >
                                                                {location.label}
                                                            </LocationLink>
                                                        ))}
                                                    </div>
                                                )}

                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {settings?.cta_visible !== false && <HeaderButton
                                href={ctaHref}
                                title={ctaHref ? undefined : "Booking URL is not configured yet"}
                                target={ctaHref?.toLowerCase().startsWith("https://") ? "_blank" : undefined}
                                rel={ctaHref?.toLowerCase().startsWith("https://") ? "noopener noreferrer" : undefined}
                                className="mt-6 flex min-h-12 w-full items-center justify-center rounded-full bg-[#0B253B] px-6 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2"
                            >
                                {settings?.cta_label ?? "Book Now"}
                            </HeaderButton>}
                        </nav>
                    </div>
                )}
            </div>
        </header>
    );
}
