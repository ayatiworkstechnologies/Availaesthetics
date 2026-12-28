
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  ArrowRight,
  Building2,
  CheckCircle,
  ChevronRight,
  ChevronDown,
  FileText,
  Globe,
  Home,
  ImageIcon,
  Layers,
  MapPin,
  Menu,
  Users,
  Zap,
  Clock,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquareQuote,
  CircleHelp,
} from "lucide-react";

import LogoutButton from "./logout-button";

// =====================================
// TYPES
// =====================================

type Location = {
  id: number;
  name: string;
  slug: string;
};

type Props = {
  locations: Location[];
  name: string;
  email: string;
  summary: {
    total_locations: number;
    published_locations: number;
    draft_locations: number;
    total_location_admins: number;
  };
};

// =====================================
// WEBSITE CMS CARDS
// =====================================

const homepageCards = [
  {
    title: "Hero Banner",
    description: "Manage banner and CTA content",
    href: "/admin/homepage/hero",
    image: "/avail/treatments/preview/hero-mobile.jpg",
    icon: ImageIcon,
  },
  {
    title: "Categories",
    description: "Manage homepage categories",
    href: "/admin/homepage/categories",
    image: "/avail/home/categories/face.png",
    icon: Layers,
  },
  {
    title: "Signature Aesthetics",
    description: "Manage featured content",
    href: "/admin/homepage/signature",
    image: "/avail/home/signature/vitamin-injections.png",
    icon: Layers,
  },
  {
    title: "Testimonials",
    description: "Manage customer testimonials",
    href: "/admin/homepage/testimonials",
    image: null,
    icon: MessageSquareQuote,
  },
  {
    title: "Why Avail",
    description: "Manage brand benefits",
    href: "/admin/homepage/why-avail",
    image: "/avail/home/why-avail-profile.png",
    icon: Building2,
  },
  {
    title: "Our Locations",
    description: "Manage clinic highlights",
    href: "/admin/homepage/locations",
    image: "/avail/about/about-hero.jpg",
    icon: MapPin,
  },
  {
    title: "FAQ",
    description: "Manage common questions",
    href: "/admin/homepage/faq",
    image: null,
    icon: CircleHelp,
  },
  {
    title: "Blogs",
    description: "Manage website articles",
    href: "/admin/blogs",
    image: "/avail/home/blogs/skin-texture.png",
    icon: FileText,
  },
  {
    title: "About Us",
    description: "Manage story and mission",
    href: "/admin/about-page",
    image: "/avail/about/our-story.jpg",
    icon: Building2,
  },
  {
    title: "Membership",
    description: "Manage membership content",
    href: "/admin/membership-page",
    image: "/avail/membership/membership-banner.png",
    icon: Users,
  },
];

const websiteManagement = [
  // { title: "Header Management", description: "Manage the shared header and navigation", href: "/admin/header", image: "/avail/brand/logo.svg", icon: Layers },
  // { title: "Footer Management", description: "Manage footer columns, links and credits", href: "/admin/footer", image: "/avail/brand/footer-logo.svg", icon: Layers },
  { title: "Header Management", description: "Manage the shared header and navigation", href: "#", image: "/avail/brand/logo.svg", icon: Layers },
  { title: "Footer Management", description: "Manage footer columns, links and credits", href: "#1", image: "/avail/brand/footer-logo.svg", icon: Layers },
];

// =====================================
// SIDEBAR NAVIGATION
// =====================================

const navigation = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: Home,
  },
  {
    label: "Locations",
    href: "/admin/locations",
    icon: MapPin,
  },
  {
    label: "Homepage CMS",
    href: "#website-cms",
    icon: Layers,
  },
  {
    label: "About Us",
    href: "/admin/about-page",
    icon: Building2,
  },
  {
    label: "Membership",
    href: "/admin/membership-page",
    icon: Users,
  },
  {
    label: "Blogs",
    href: "/admin/blogs",
    icon: FileText,
  },
  {
    label: "Media Library",
    href: "/admin/media",
    icon: ImageIcon,
  },
  // {
  //   label: "Treatment Management",
  //   href: "/admin/treatments",
  //   icon: Layers,
  // },
  // {
  //   label: "Treatment Categories",
  //   href: "/admin/treatments/categories",
  //   icon: Layers,
  // },
];

// =====================================
// LOCATION NAVIGATION
// =====================================

function locationLinks(id: number) {
  const base = `/admin/locations/${id}`;

  return [
    {
      label: "Clinic Configuration",
      href: `${base}/configure`,
      icon: Building2,
    },
    {
      label: "Operating Hours",
      href: `${base}/operating-hours`,
      icon: Clock,
    },
    {
      label: "Publishing Readiness",
      href: `${base}/publishing-readiness`,
      icon: CheckCircle,
    },
  ];
}

// =====================================
// QUICK ACTIONS
// =====================================

const quickActions = [
  {
    label: "Create New Blog",
    href: "/admin/blogs/new",
    icon: FileText,
  },
  {
    label: "Edit Homepage",
    href: "/admin/homepage/hero",
    icon: Layers,
  },
  {
    label: "Manage Locations",
    href: "/admin/locations",
    icon: MapPin,
  },
  {
    label: "Media Library",
    href: "/admin/media",
    icon: ImageIcon,
  },
];

// =====================================
// DASHBOARD COMPONENT
// =====================================

export default function DashboardView({
  name,
  email,
  summary,
  locations,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [selection, setSelection] = useState("");

  const drawerRef = useRef<HTMLDialogElement>(null);

  // =====================================
  // RESTORE WORKSPACE
  // =====================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedWorkspace = localStorage.getItem(
          "avail-dashboard-location"
        );

        setSelection(savedWorkspace ?? "");
      } catch {
        // Storage may be unavailable.
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const location = locations.find(
    (item) => String(item.id) === selection
  );

  const navItems = location
    ? [
        navigation[0],
        navigation[1],
        ...locationLinks(location.id),
      ]
    : navigation;

  function changeWorkspace(value: string) {
    setSelection(value);

    try {
      localStorage.setItem(
        "avail-dashboard-location",
        value
      );
    } catch {
      // Continue without persistence.
    }
  }

  // =====================================
  // DASHBOARD STATISTICS
  // =====================================

  const stats = [
    {
      label: "Total Locations",
      value: summary.total_locations,
      icon: MapPin,
      color: "bg-[#E5F2F1] text-[#287979]",
      description: "Registered clinic locations",
    },
    {
      label: "Published Locations",
      value: summary.published_locations,
      icon: CheckCircle,
      color: "bg-emerald-50 text-emerald-700",
      description: "Currently published",
    },
    {
      label: "Draft Locations",
      value: summary.draft_locations,
      icon: FileText,
      color: "bg-amber-50 text-amber-700",
      description: "Awaiting publication",
    },
    {
      label: "Location Admins",
      value: summary.total_location_admins,
      icon: Users,
      color: "bg-blue-50 text-blue-700",
      description: "Registered administrators",
    },
  ];

  const total =
    summary.published_locations +
    summary.draft_locations;

  const publishedPercentage = total
    ? (summary.published_locations / total) * 100
    : 0;

  const draftPercentage = total
    ? (summary.draft_locations / total) * 100
    : 0;

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "SA";

  const panel =
    "min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(11,37,59,0.035)]";

  // =====================================
  // SIDEBAR CONTENT
  // =====================================

  function renderNavigation(
    compact: boolean,
    mobile = false
  ) {
    return (
      <>
        {/* Brand Logo */}

        <div
          className={`flex min-h-[118px] shrink-0 flex-col justify-center border-b border-white/10 ${
            compact
              ? "items-center px-2"
              : "px-6"
          }`}
        >
          {compact ? (
            <div className="grid size-11 place-items-center rounded-xl bg-white/10 text-lg font-semibold text-[#B5E5E2]">
              A
            </div>
          ) : (
            <>
              <Image
                src="/avail/brand/footer-logo.svg"
                alt="Avail Aesthetics MD"
                width={174}
                height={58}
                priority
                className="h-auto object-contain"
              />

              <p className="mt-3 text-[11px] font-medium tracking-wide text-white/60">
                Super Admin CMS
              </p>
            </>
          )}
        </div>

        {/* Navigation */}

        <nav
          aria-label="Dashboard navigation"
          className="flex flex-col gap-1.5 px-3 py-5"
        >
          {!compact && (
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
              Management
            </p>
          )}

          {navItems.map(
            ({ label, href, icon: Icon }, index) => {
              const active = index === 0;

              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  aria-current={
                    active ? "page" : undefined
                  }
                  title={compact ? label : undefined}
                  onClick={() => {
                    if (mobile) {
                      drawerRef.current?.close();
                    }
                  }}
                  className={`group relative flex min-h-[46px] items-center gap-3 overflow-hidden rounded-xl text-[13px] font-medium motion-safe:transition-all motion-safe:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79B8B9] ${
                    compact
                      ? "justify-center px-2"
                      : "px-3.5"
                  } ${
                    active
                      ? "bg-gradient-to-r from-[#79B8B9] to-[#A0CECB] font-semibold text-[#0B253B] shadow-[0_4px_16px_rgba(121,184,185,0.15)]"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    size={19}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="shrink-0"
                  />

                  {!compact && (
                    <span className="flex-1 whitespace-nowrap">
                      {label}
                    </span>
                  )}

                  {!compact && active && (
                    <ChevronRight
                      size={15}
                      className="shrink-0"
                    />
                  )}
                </Link>
              );
            }
          )}
          {!location && (
            <div className="mt-3 border-t border-white/10 pt-3" aria-label="Website Management" role="group">
              {!compact && <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">Website Management</p>}
              {websiteManagement.map(({ title, href, icon: Icon }) => (
                <Link key={href} href={href} title={title} aria-label={title}
                  onClick={() => { if (mobile) drawerRef.current?.close(); }}
                  className={`flex min-h-[46px] items-center gap-3 rounded-xl text-[13px] font-medium text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#79B8B9] ${compact ? "justify-center px-2" : "px-3.5"}`}>
                  <Icon size={19} aria-hidden="true" className="shrink-0" />
                  {!compact && title}
                </Link>
              ))}
            </div>
          )}
        </nav>
      </>
    );
  }

  // =====================================
  // MAIN DASHBOARD LAYOUT
  // =====================================

  return (
    <div
      className="flex min-h-dvh w-full items-start bg-[#F5F7F9] text-[#0B253B]"
      style={{ display: "flex" }}
    >
      {/* =====================================
          DESKTOP SIDEBAR
      ===================================== */}

      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r border-white/5 bg-gradient-to-b from-[#0B253B] via-[#102E42] to-[#081D2D] motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-in-out lg:flex ${
          collapsed
            ? "w-[76px]"
            : "w-[248px]"
        }`}
      >
        {renderNavigation(collapsed)}

        {/* Sidebar Footer */}

        <div className="mt-auto p-3">
          {!collapsed && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Globe
                  size={15}
                  className="text-[#A0CECB]"
                />

                <span className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  Current Workspace
                </span>
              </div>

              <p className="text-[13px] font-medium text-white">
                {location
                  ? location.name
                  : "Avail Aesthetics MD"}
              </p>

              <p className="mt-1 text-[11px] text-white/60">
                {location
                  ? "Clinic Website"
                  : "Main Website"}
              </p>
            </div>
          )}

          <p className="mt-4 border-t border-white/10 pt-4 text-center text-[10px] text-white/50">
            {collapsed ? "CMS" : "Avail Aesthetics MD · CMS"}
          </p>
        </div>
      </aside>

      {/* =====================================
          MOBILE SIDEBAR
      ===================================== */}

      <dialog
        ref={drawerRef}
        aria-label="Mobile dashboard navigation"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[280px] max-w-[88vw] overflow-y-auto border-0 bg-[#0B253B] p-0 text-white shadow-2xl backdrop:bg-[#0B253B]/60 backdrop:backdrop-blur-sm"
      >
        <form
          method="dialog"
          className="flex justify-end p-3"
        >
          <button
            type="submit"
            aria-label="Close navigation"
            className="grid size-10 place-items-center rounded-xl border border-white/10 transition-colors hover:bg-white/10"
          >
            <X size={21} />
          </button>
        </form>

        {renderNavigation(false, true)}
      </dialog>

      {/* =====================================
          MAIN CONTENT WRAPPER
      ===================================== */}

      <div className="min-w-0 flex-1">

        {/* =====================================
            TOP HEADER
        ===================================== */}

        <header className="sticky top-0 z-30 flex min-h-[76px] flex-wrap items-center gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xl xl:px-6">

          {/* Header Left */}

          <div className="flex min-w-0 items-center gap-3">

            {/* Desktop Sidebar Toggle */}

            <button
              type="button"
              aria-label={
                collapsed
                  ? "Expand sidebar"
                  : "Collapse sidebar"
              }
              aria-expanded={!collapsed}
              onClick={() =>
                setCollapsed((previous) => !previous)
              }
              className="hidden size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-[#0B253B] transition-colors duration-200 hover:border-[#79B8B9] hover:bg-[#F0F8F7] lg:grid"
            >
              {collapsed ? (
                <PanelLeftOpen size={19} />
              ) : (
                <PanelLeftClose size={19} />
              )}
            </button>

            {/* Mobile Sidebar Toggle */}

            <button
              type="button"
              aria-label="Open navigation"
              onClick={() =>
                drawerRef.current?.showModal()
              }
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <p className="text-[17px] font-semibold leading-tight">
                Dashboard
              </p>

              <p className="mt-1 hidden text-[11px] text-slate-500 xl:block">
                Website and clinic operations
              </p>
            </div>
          </div>

          {/* =====================================
              WORKSPACE SWITCHER
          ===================================== */}

          <div className="order-last w-full min-w-0 sm:order-none sm:flex-1 xl:ml-5">
            <label
              htmlFor="website-workspace"
              className="group flex w-full max-w-[380px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 transition-all duration-200 hover:border-[#79B8B9] hover:bg-white focus-within:border-[#79B8B9] focus-within:ring-2 focus-within:ring-[#79B8B9]/15"
            >
              <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#E5F2F1] text-[#287979]">
                {location ? (
                  <MapPin size={19} />
                ) : (
                  <Globe size={19} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  Website Workspace
                </span>

                <div className="relative mt-0.5">
                  <select
                    id="website-workspace"
                    value={location ? selection : ""}
                    onChange={(event) =>
                      changeWorkspace(event.target.value)
                    }
                    className="block w-full min-w-0 cursor-pointer appearance-none truncate border-0 bg-transparent pr-5 text-[12px] font-semibold text-[#0B253B] outline-none sm:text-[13px]"
                  >
                    <optgroup label="Global Website">
                      <option value="">
                        Avail Aesthetics MD — Main Website
                      </option>
                    </optgroup>

                    <optgroup label="Clinic Locations">
                      {locations.map((item) => (
                        <option
                          key={item.id}
                          value={String(item.id)}
                        >
                          {item.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                </div>
              </div>
            </label>
          </div>

          {/* =====================================
              ADMIN PROFILE
          ===================================== */}

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <div className="hidden size-11 shrink-0 place-items-center rounded-full border border-[#D1E5E3] bg-gradient-to-br from-[#E5F2F1] to-[#C9E4E1] text-sm font-bold text-[#0B5963] md:grid">
              {initials}
            </div>

            <div className="hidden text-right xl:block">
              <p className="max-w-[160px] truncate text-[13px] font-semibold">
                {name}
              </p>

              <p className="mt-0.5 max-w-[160px] truncate text-[11px] text-slate-500">
                {email}
              </p>
            </div>

            <div className="hidden h-9 w-px bg-slate-200 xl:block" />

            <LogoutButton />
          </div>
        </header>

        {/* =====================================
            DASHBOARD BODY
        ===================================== */}

        <main className="mx-auto w-full max-w-[1920px] space-y-5 p-4 sm:p-5 xl:p-6">

          {/* =====================================
              WELCOME BANNER
          ===================================== */}

          <section className="relative isolate flex min-h-[168px] items-center overflow-hidden rounded-2xl border border-[#DCE8E7] bg-gradient-to-r from-[#EDF5F4] to-[#E4EFED] px-5 py-7 sm:px-7 xl:min-h-[180px] xl:px-9">

            {/* Banner Image */}

            <div className="absolute inset-y-0 right-0 -z-10 hidden w-[48%] md:block">
              <Image
                src="/avail/about/about-hero.jpg"
                alt=""
                fill
                sizes="(min-width: 1024px) 40vw, 48vw"
                className="object-cover object-center"
              />

              <div className="absolute inset-0 bg-gradient-to-r from-[#EDF5F4] via-[#EDF5F4]/60 to-transparent" />
            </div>

            {/* Banner Content */}

            <div className="relative max-w-[680px]">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#287979]">
                {location ? (
                  <MapPin size={12} />
                ) : (
                  <Globe size={12} />
                )}

                {location
                  ? `${location.name} Workspace`
                  : "Main Website"}
              </div>

              <h1 className="font-serif text-[27px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[32px] xl:text-[38px]">
                {location
                  ? `${location.name} Dashboard`
                  : "Super Admin Dashboard"}
              </h1>

              <p className="mt-3 max-w-[560px] text-[13px] leading-6 text-slate-600 sm:text-[14px]">
                {location
                  ? "Manage clinic configuration, operating hours and publishing readiness."
                  : "Manage global website content and clinic operations across all locations."}
              </p>
            </div>
          </section>

          {/* =====================================
              LOCATION WORKSPACE
          ===================================== */}

          {location ? (
            <section className={`${panel} p-5 xl:p-6`}>
              <div className="mb-6 flex items-start gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#E5F2F1] text-[#287979]">
                  <Building2 size={22} />
                </div>

                <div>
                  <h2 className="font-serif text-[23px] font-semibold">
                    Clinic Management
                  </h2>

                  <p className="mt-1 text-[13px] text-slate-500">
                    Manage existing settings for{" "}
                    {location.name}.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {locationLinks(location.id).map(
                  ({ label, href, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      className="group flex min-h-[100px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 hover:border-[#79B8B9] hover:bg-[#F7FBFA] hover:shadow-md"
                    >
                      <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#E5F2F1] text-[#287979]">
                        <Icon size={23} />
                      </div>

                      <span className="flex-1 text-[14px] font-semibold">
                        {label}
                      </span>

                      <ChevronRight
                        size={17}
                        className="shrink-0 text-slate-400 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                      />
                    </Link>
                  )
                )}
              </div>

              <div className="mt-6 rounded-xl border border-[#DCE8E7] bg-[#F3F8F7] p-4">
                <p className="text-[12px] leading-6 text-slate-600">
                  Location-specific website CMS modules
                  will be available in a future development
                  phase.
                </p>
              </div>
            </section>
          ) : (
            <>
              {/* =====================================
                  STATISTICS CARDS
              ===================================== */}

              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map(
                  ({
                    label,
                    value,
                    icon: Icon,
                    color,
                    description,
                  }) => (
                    <div
                      key={label}
                      className={`${panel} group flex min-h-[116px] items-start gap-3 p-4 motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 hover:border-[#C2DCD9] hover:shadow-[0_8px_24px_rgba(11,37,59,0.06)]`}
                    >
                      <div
                        className={`grid size-12 shrink-0 place-items-center rounded-xl ${color}`}
                      >
                        <Icon
                          size={23}
                          strokeWidth={1.8}
                        />
                      </div>

                      <div className="min-w-0">
                        <dt className="text-[12px] font-medium leading-5 text-slate-600">
                          {label}
                        </dt>

                        <dd className="mt-1 text-[30px] font-semibold leading-none tracking-tight tabular-nums">
                          {value}
                        </dd>

                        <p className="mt-2 text-[10px] leading-4 text-slate-500">
                          {description}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </dl>

              {/* =====================================
                  WEBSITE CMS SECTION
              ===================================== */}

              <section
                id="website-cms"
                className={`${panel} scroll-mt-32 p-4 xl:p-5`}
              >
                {/* Section Heading */}

                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#E5F2F1] text-[#287979]">
                      <Layers
                        size={23}
                        strokeWidth={1.8}
                      />
                    </div>

                    <div>
                      <h2 className="font-serif text-[23px] font-semibold leading-tight">
                        Website CMS
                      </h2>

                      <p className="mt-1 text-[12px] leading-5 text-slate-500">
                        Quickly access and manage your
                        website content.
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/admin/homepage/hero"
                    className="group inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#DCE8E7] bg-[#F5FAF9] px-3 text-[12px] font-semibold text-[#287979] transition-colors hover:bg-[#E5F2F1]"
                  >
                    Manage Homepage

                    <ArrowRight
                      size={15}
                      className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>

                {/* CMS Cards */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[1700px]:grid-cols-5">
                  {[...homepageCards, ...websiteManagement].map((card) => {
                    const Icon = card.icon;

                    return (
                      <Link
                        key={card.href}
                        href={card.href}
                        className="group flex min-h-[104px] min-w-0 items-center gap-3 rounded-xl border border-slate-200/90 bg-white p-2.5 motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 hover:border-[#79B8B9] hover:bg-[#FAFDFC] hover:shadow-[0_6px_20px_rgba(11,37,59,0.06)] focus-visible:outline-2 focus-visible:outline-[#79B8B9]"
                      >
                        {/* Thumbnail */}

                        <div className="relative grid size-[76px] shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-[#EDF5F4] to-[#DCEBE8]">
                          {card.image ? (
                            <Image
                              src={card.image}
                              alt=""
                              fill
                              sizes="76px"
                              className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                            />
                          ) : (
                            <Icon
                              size={30}
                              strokeWidth={1.5}
                              className="text-[#287979]"
                            />
                          )}
                        </div>

                        {/* Card Content */}

                        <div className="min-w-0 flex-1">
                          <h3 className="text-[13px] font-semibold leading-[1.4]">
                            {card.title}
                          </h3>

                          <p className="mt-1.5 text-[11px] leading-[1.6] text-slate-500">
                            {card.description}
                          </p>
                        </div>

                        <ChevronRight
                          size={16}
                          className="shrink-0 text-slate-400 motion-safe:transition-all motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5 group-hover:text-[#287979]"
                        />
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* =====================================
                  LOWER DASHBOARD PANELS
              ===================================== */}

              <div className="grid min-w-0 gap-4 md:grid-cols-2 min-[1500px]:grid-cols-3">

                {/* =====================================
                    RECENT PUBLISHING ACTIVITY
                ===================================== */}

                <section className={`${panel} p-5`}>
                  <div className="mb-5 flex items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#E5F2F1] text-[#287979]">
                      <Clock size={19} />
                    </div>

                    <h2 className="text-[15px] font-semibold">
                      Recent Publishing Activity
                    </h2>
                  </div>

                  <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-5 text-center">
                    <div className="mb-3 grid size-12 place-items-center rounded-full border border-slate-200 bg-white text-slate-400">
                      <Clock
                        size={23}
                        strokeWidth={1.5}
                      />
                    </div>

                    <p className="text-[13px] font-semibold">
                      Publishing history unavailable
                    </p>

                    <p className="mt-2 max-w-[250px] text-[11px] leading-5 text-slate-500">
                      Review individual clinic publishing
                      readiness from Location Management.
                    </p>

                    <Link
                      href="/admin/locations"
                      className="mt-4 inline-flex items-center gap-2 text-[12px] font-semibold text-[#287979] hover:underline"
                    >
                      View Locations
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </section>

                {/* =====================================
                    PUBLISHING OVERVIEW
                ===================================== */}

                <section className={`${panel} p-5`}>
                  <div className="mb-5 flex items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#E5F2F1] text-[#287979]">
                      <Layers size={19} />
                    </div>

                    <h2 className="text-[15px] font-semibold">
                      Location Publishing Overview
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-6 py-5">

                    {/* Donut Chart */}

                    <div
                      aria-hidden="true"
                      className="grid size-[132px] shrink-0 place-items-center rounded-full"
                      style={{
                        background: total
                          ? `conic-gradient(
                              #287979 0%,
                              #287979 ${publishedPercentage}%,
                              #DCE6EA ${publishedPercentage}%,
                              #DCE6EA 100%
                            )`
                          : "#E5E7EB",
                      }}
                    >
                      <div className="flex size-[100px] flex-col items-center justify-center rounded-full bg-white shadow-inner">
                        <span className="text-[32px] font-semibold leading-none tabular-nums">
                          {total}
                        </span>

                        <span className="mt-1.5 text-[10px] text-slate-500">
                          Locations
                        </span>
                      </div>
                    </div>

                    {/* Chart Legend */}

                    <dl className="min-w-[120px] flex-1 space-y-5">
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <dt className="flex items-center gap-2 text-[12px] text-slate-600">
                            <span className="size-2.5 rounded-full bg-[#287979]" />
                            Published
                          </dt>

                          <dd className="text-[13px] font-semibold tabular-nums">
                            {summary.published_locations}
                          </dd>
                        </div>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#287979] motion-safe:transition-[width] motion-safe:duration-500"
                            style={{
                              width: `${publishedPercentage}%`,
                            }}
                          />
                        </div>

                        <p className="mt-1 text-right text-[10px] text-slate-500">
                          {Math.round(publishedPercentage)}%
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <dt className="flex items-center gap-2 text-[12px] text-slate-600">
                            <span className="size-2.5 rounded-full bg-[#CBD5E1]" />
                            Draft
                          </dt>

                          <dd className="text-[13px] font-semibold tabular-nums">
                            {summary.draft_locations}
                          </dd>
                        </div>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#CBD5E1] motion-safe:transition-[width] motion-safe:duration-500"
                            style={{
                              width: `${draftPercentage}%`,
                            }}
                          />
                        </div>

                        <p className="mt-1 text-right text-[10px] text-slate-500">
                          {Math.round(draftPercentage)}%
                        </p>
                      </div>
                    </dl>
                  </div>
                </section>

                {/* =====================================
                    QUICK ACTIONS
                ===================================== */}

                <section className={`${panel} p-5`}>
                  <div className="mb-4 flex items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#E5F2F1] text-[#287979]">
                      <Zap size={19} />
                    </div>

                    <div>
                      <h2 className="text-[15px] font-semibold">
                        Quick Actions
                      </h2>

                      <p className="mt-1 text-[11px] leading-5 text-slate-500">
                        Common management tasks
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {quickActions.map(
                      ({ label, href, icon: Icon }) => (
                        <Link
                          key={href}
                          href={href}
                          className="group flex min-h-[66px] min-w-0 items-center gap-2.5 rounded-xl border border-[#DCE8E7] bg-[#F5FAF9] px-3 py-3 text-[12px] font-medium motion-safe:transition-all motion-safe:duration-200 hover:border-[#79B8B9] hover:bg-[#E5F2F1] hover:shadow-sm"
                        >
                          <Icon
                            size={18}
                            strokeWidth={1.8}
                            className="shrink-0 text-[#287979]"
                          />

                          <span className="min-w-0 flex-1">
                            {label}
                          </span>

                          <ArrowRight
                            size={13}
                            className="shrink-0 text-[#287979] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                          />
                        </Link>
                      )
                    )}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* =====================================
              DASHBOARD FOOTER
          ===================================== */}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 px-1 py-4 text-[11px] text-slate-500">
            <p>
              © {new Date().getFullYear()} Avail Aesthetics MD.
              All rights reserved.
            </p>

            <p>
              Administration ·{" "}
              {location
                ? location.name
                : "Main Website"}
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
