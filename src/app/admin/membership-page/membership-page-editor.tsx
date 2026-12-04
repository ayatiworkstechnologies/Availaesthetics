
"use client";

import {
  useCallback,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";

import Link from "next/link";
import MediaField from "@/components/admin/media/MediaField";

import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

type Plan = {
  id: string;
  name: string;
  subtitle: string;
  price: string;
  benefits: string[];
  ctaLabel: string;
  ctaHref: string | null;
};

type Step = {
  id: string;
  title: string;
  description: string;
};

type Faq = {
  id: string;
  question: string;
  answer: string;
};

type MembershipContent = {
  hero: {
    heading: string;
    desktopImageSrc: string | null;
    mobileImageSrc: string | null;
    imageAlt: string;
  };

  plans: {
    heading: string;
    featuredPlanId: string;
    items: Plan[];
  };

  howItWorks: {
    heading: string;
    desktopImageSrc: string | null;
    mobileImageSrc: string | null;
    steps: Step[];
  };

  faq: {
    heading: string;
    items: Faq[];
  };

  seo: {
    title: string;
    description: string;
    socialImageSrc: string | null;
  };
};

type CmsResponse = {
  draft_content: MembershipContent | null;
  published_content: MembershipContent | null;
  draft_version: number;
  published_version: number;
  updated_at: string | null;
  published_at: string | null;
};

type Notice = {
  type: "success" | "error";
  message: string;
};

// ==========================================
// DEFAULT MEMBERSHIP CONTENT
// ==========================================

const DEFAULT_CONTENT: MembershipContent = {
  hero: {
    heading: "Exclusive Member Benefits",
    desktopImageSrc:
      "/avail/membership/membership-hero.jpg",
    mobileImageSrc:
      "/avail/membership/membership-hero-mobile.jpg",
    imageAlt:
      "Avail Aesthetics MD membership banner",
  },

  plans: {
    heading: "AesthetIX Membership",
    featuredPlanId: "longevity",

    items: [
      {
        id: "grand-opening",
        name: "Grand Opening",
        subtitle: "Confidence Starts Here",
        price: "$249",
        ctaLabel: "Get Started",
        ctaHref: null,

        benefits: [
          "Personalized skin health consultation",
          "Customized treatment recommendations",
          "Member pricing on aesthetic services",
          "Priority booking access",
          "Exclusive monthly promotions",
        ],
      },
      {
        id: "longevity",
        name: "Longevity",
        subtitle:
          "Proactive Aging, Beautifully Managed",
        price: "$449",
        ctaLabel: "Get Started",
        ctaHref: null,

        benefits: [
          "Personalized rejuvenation strategy",
          "Ongoing facial assessments",
          "Preventive aesthetic treatments",
          "Preferred member pricing",
          "Priority scheduling and wellness-focused care",
        ],
      },
      {
        id: "exclusive",
        name: "Exclusive",
        subtitle: "Precision Refinement",
        price: "$649",
        ctaLabel: "Get Started",
        ctaHref: null,

        benefits: [
          "Advanced treatment for one targeted facial concern",
          "Customized facial assessment",
          "Natural-looking wrinkle reduction",
          "Priority concierge scheduling",
          "Exclusive member savings and benefits",
        ],
      },
    ],
  },

  howItWorks: {
    heading: "How It Works",
    desktopImageSrc:
      "/avail/membership/how-it-works.jpg",
    mobileImageSrc:
      "/avail/membership/how-it-works-mobile.jpg",

    steps: [
      {
        id: "join",
        title: "Join The Membership",
        description:
          "Enroll in your AesthetIX membership and schedule your complimentary consultation.",
      },
      {
        id: "personalized-plan",
        title: "Receive Your Personalized Plan",
        description:
          "Following your consultation, we create a customized annual treatment plan tailored to your skin's needs.",
      },
      {
        id: "treatment-plan",
        title: "Follow Your Treatment Plan",
        description:
          "Your plan combines advanced in-clinic treatments, medical-grade skincare, and expert guidance.",
      },
      {
        id: "maintain-results",
        title: "Maintain & Evolve Your Results",
        description:
          "With ongoing assessments and regular treatments, your plan evolves as your skin changes.",
      },
    ],
  },

  faq: {
    heading: "Frequently Asked Questions",

    items: [
      {
        id: "treatments",
        question:
          "What Treatments Does Avail Aesthetics MD Offer?",
        answer: "",
      },
      {
        id: "consultation",
        question:
          "Do I Need A Consultation Before Treatment?",
        answer: "",
      },
      {
        id: "professionals",
        question:
          "Are Your Treatments Performed By Medical Professionals?",
        answer: "",
      },
      {
        id: "downtime",
        question:
          "Do Aesthetic Treatments Require Downtime?",
        answer: "",
      },
      {
        id: "financing",
        question:
          "Do You Offer Financing Options?",
        answer: "",
      },
      {
        id: "right-treatment",
        question:
          "How Do I Know Which Treatment Is Right For Me?",
        answer: "",
      },
      {
        id: "wellness",
        question:
          "Are Your Wellness And Weight Loss Programmes Personalised?",
        answer: "",
      },
      {
        id: "appointment",
        question:
          "How Do I Book An Appointment?",
        answer: "",
      },
    ],
  },

  seo: {
    title:
      "AesthetIX Membership | Avail Aesthetics MD",

    description:
      "Explore AesthetIX membership plans and personalized aesthetic care at Avail Aesthetics MD.",

    socialImageSrc:
      "/avail/membership/membership-hero.jpg",
  },
};

// ==========================================
// READ API ERROR
// ==========================================

function readError(
  data: unknown,
  fallback: string,
): string {
  if (
    !data ||
    typeof data !== "object"
  ) {
    return fallback;
  }

  const detail = (
    data as {
      detail?: unknown;
    }
  ).detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (
    detail &&
    typeof detail === "object"
  ) {
    const issues = (
      detail as {
        issues?: unknown;
      }
    ).issues;

    if (Array.isArray(issues)) {
      return issues.map(String).join(" • ");
    }
  }

  return fallback;
}

// ==========================================
// API REQUEST HELPER
// ==========================================

async function cmsRequest<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "same-origin",

    ...init,

    headers: {
      ...(init?.body
        ? {
            "Content-Type":
              "application/json",
          }
        : {}),

      ...init?.headers,
    },
  });

  const data: unknown = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Session expired. Please log in again.",
      );
    }

    throw new Error(
      readError(
        data,
        `Request failed (HTTP ${response.status})`,
      ),
    );
  }

  return data as T;
}

// ==========================================
// REUSABLE FORM FIELD
// ==========================================

function Field({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  const id = useId();

  const common = `
    mt-1.5 w-full
    rounded-lg
    border border-slate-200
    bg-white
    px-3 py-2.5
    text-sm text-[#0B253B]
    outline-none
    transition
    focus:border-[#168DBF]
    focus:ring-2
    focus:ring-[#168DBF]/15
  `;

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-600"
      >
        {label}
      </label>

      {multiline ? (
        <textarea
          id={id}
          rows={rows}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          className={`${common} resize-y`}
        />
      ) : (
        <input
          id={id}
          type="text"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          className={common}
        />
      )}
    </div>
  );
}

// ==========================================
// REUSABLE EDITOR SECTION
// ==========================================

function Section({
  id,
  number,
  title,
  description,
  children,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="
        scroll-mt-28
        rounded-2xl
        border border-slate-200
        bg-white
        p-5 shadow-sm
        sm:p-7
      "
    >
      <div className="mb-6 flex items-start gap-4 border-b border-slate-100 pb-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FF] font-serif text-lg text-[#0B253B]">
          {number}
        </div>

        <div>
          <h2 className="font-serif text-2xl text-[#0B253B]">
            {title}
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

// ==========================================
// IMAGE PREVIEW
// ==========================================

function ImagePreview({
  src,
  label,
}: {
  src: string | null;
  label: string;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
      <div
        className="h-32 w-full bg-cover bg-center"
        role="img"
        aria-label={label}
        style={
          src
            ? {
                backgroundImage:
                  `url("${src.replace(/"/g, "%22")}")`,
              }
            : undefined
        }
      />

      <p className="truncate px-3 py-2 text-xs text-slate-500">
        {label}: {src || "No image selected"}
      </p>
    </div>
  );
}

// ==========================================
// MAIN MEMBERSHIP EDITOR
// ==========================================

export default function MembershipPageEditor() {
  const [content, setContent] =
    useState<MembershipContent>(
      () => structuredClone(DEFAULT_CONTENT),
    );

  const [draftVersion, setDraftVersion] =
    useState(0);

  const [
    publishedVersion,
    setPublishedVersion,
  ] = useState(0);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [publishing, setPublishing] =
    useState(false);

  const [dirty, setDirty] =
    useState(false);

  const [notice, setNotice] =
    useState<Notice | null>(null);

  // ========================================
  // UPDATE CONTENT
  // ========================================

  const update = (
    fn: (
      old: MembershipContent,
    ) => MembershipContent,
  ) => {
    setContent(fn);
    setDirty(true);
  };

  // ========================================
  // APPLY CMS RESPONSE
  // ========================================

  const applyResponse = useCallback(
    (data: CmsResponse) => {
      setContent(
        data.draft_content ??
          data.published_content ??
          structuredClone(DEFAULT_CONTENT),
      );

      setDraftVersion(
        data.draft_version,
      );

      setPublishedVersion(
        data.published_version,
      );

      setDirty(false);
    },
    [],
  );

  // ========================================
  // LOAD CMS CONTENT
  // ========================================

  const load = useCallback(
    async () => {
      setLoading(true);
      setNotice(null);

      try {
        const data =
          await cmsRequest<CmsResponse>(
            "/api/admin/membership-page",
          );

        applyResponse(data);
      } catch (error) {
        setNotice({
          type: "error",

          message:
            error instanceof Error
              ? error.message
              : "Could not load Membership CMS",
        });
      } finally {
        setLoading(false);
      }
    },
    [applyResponse],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  // ========================================
  // UPDATE PLAN
  // ========================================

  const updatePlan = (
    index: number,
    patch: Partial<Plan>,
  ) =>
    update((old) => ({
      ...old,

      plans: {
        ...old.plans,

        items: old.plans.items.map(
          (plan, i) =>
            i === index
              ? {
                  ...plan,
                  ...patch,
                }
              : plan,
        ),
      },
    }));

  // ========================================
  // UPDATE HOW IT WORKS STEP
  // ========================================

  const updateStep = (
    index: number,
    patch: Partial<Step>,
  ) =>
    update((old) => ({
      ...old,

      howItWorks: {
        ...old.howItWorks,

        steps: old.howItWorks.steps.map(
          (step, i) =>
            i === index
              ? {
                  ...step,
                  ...patch,
                }
              : step,
        ),
      },
    }));

  // ========================================
  // UPDATE FAQ
  // ========================================

  const updateFaq = (
    id: string,
    patch: Partial<Faq>,
  ) =>
    update((old) => ({
      ...old,

      faq: {
        ...old.faq,

        items: old.faq.items.map(
          (faq) =>
            faq.id === id
              ? {
                  ...faq,
                  ...patch,
                }
              : faq,
        ),
      },
    }));

  // ========================================
  // SAVE DRAFT
  // ========================================

  async function saveDraft() {
    if (saving || publishing) {
      return;
    }

    setSaving(true);
    setNotice(null);

    try {
      const data =
        await cmsRequest<CmsResponse>(
          "/api/admin/membership-page/draft",
          {
            method: "PUT",

            body: JSON.stringify({
              expected_draft_version:
                draftVersion,

              content,
            }),
          },
        );

      applyResponse(data);

      setNotice({
        type: "success",

        message:
          "Membership draft saved. Public content has not changed.",
      });
    } catch (error) {
      setNotice({
        type: "error",

        message:
          error instanceof Error
            ? error.message
            : "Could not save draft",
      });
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // PUBLISH DRAFT
  // ========================================

  async function publish() {
    if (
      saving ||
      publishing ||
      dirty ||
      draftVersion === 0
    ) {
      return;
    }

    setPublishing(true);
    setNotice(null);

    try {
      const data =
        await cmsRequest<CmsResponse>(
          "/api/admin/membership-page/publish",
          {
            method: "POST",

            body: JSON.stringify({
              expected_draft_version:
                draftVersion,
            }),
          },
        );

      applyResponse(data);

      setNotice({
        type: "success",

        message:
          "Membership page published successfully.",
      });
    } catch (error) {
      setNotice({
        type: "error",

        message:
          error instanceof Error
            ? error.message
            : "Could not publish Membership page",
      });
    } finally {
      setPublishing(false);
    }
  }

  // ========================================
  // PUBLICATION READINESS
  // ========================================

  const readiness: string[] = [];

  if (
    !content.hero.desktopImageSrc ||
    !content.hero.mobileImageSrc
  ) {
    readiness.push(
      "Add both hero images",
    );
  }

  if (
    !content.howItWorks.desktopImageSrc ||
    !content.howItWorks.mobileImageSrc
  ) {
    readiness.push(
      "Add both How It Works images",
    );
  }

  if (
    content.plans.items.some(
      (plan) => !plan.ctaHref?.trim(),
    )
  ) {
    readiness.push(
      "Add approved enrolment URLs to all three plans",
    );
  }

  if (
    content.faq.items.some(
      (faq) => !faq.answer.trim(),
    )
  ) {
    readiness.push(
      "Complete approved FAQ answers",
    );
  }

  const busy = saving || publishing;

  const hasUnpublishedChanges =
    dirty ||
    draftVersion !== publishedVersion;

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F6F8FB] p-10 text-sm text-slate-600">
        Loading Membership CMS...
      </main>
    );
  }

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <main className="min-h-screen bg-[#F6F8FB] px-4 py-8 sm:px-8 lg:py-10">
      <div className="mx-auto max-w-[1280px] space-y-6">

        {/* ==================================
            HEADER
        ================================== */}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/admin/dashboard"
              className="text-xs font-medium text-slate-500 hover:text-[#0B253B]"
            >
              Dashboard / Global CMS
            </Link>

            <p className="mt-5 text-xs font-bold uppercase tracking-[0.15em] text-[#B08C5B]">
              Avail Aesthetics MD
            </p>

            <h1 className="mt-2 font-serif text-3xl text-[#0B253B] sm:text-4xl">
              Membership Page CMS
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage memberships without
              modifying the approved website
              layout.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {process.env.NODE_ENV ===
              "development" && (
              <Link
                href="/dev/membership-preview"
                target="_blank"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B253B] hover:bg-slate-50"
              >
                View Design
                <ExternalLink size={15} />
              </Link>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (
                  !dirty ||
                  window.confirm(
                    "Discard unsaved changes and reload?",
                  )
                ) {
                  void load();
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B253B] hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={15} />
              Reload
            </button>
          </div>
        </div>

        {/* ==================================
            STATUS
        ================================== */}

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm">
          <span
            className={`
              rounded-full px-3 py-1
              text-xs font-semibold

              ${
                dirty
                  ? "bg-amber-100 text-amber-800"
                  : hasUnpublishedChanges
                    ? "bg-[#EAF3FF] text-[#0B253B]"
                    : "bg-emerald-50 text-emerald-700"
              }
            `}
          >
            {dirty
              ? "Unsaved Changes"
              : hasUnpublishedChanges
                ? "Unpublished Draft"
                : publishedVersion > 0
                  ? "Published"
                  : "New Draft"}
          </span>

          <span className="text-slate-500">
            Draft v{draftVersion}
          </span>

          <span className="text-slate-500">
            Published v{publishedVersion}
          </span>

          <span className="ml-auto text-xs text-slate-400">
            Global page · Super Admin
          </span>
        </div>

        {/* ==================================
            NOTIFICATION
        ================================== */}

        {notice && (
          <div
            role="alert"
            className={`
              flex items-start gap-3
              rounded-lg border p-4 text-sm

              ${
                notice.type === "error"
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }
            `}
          >
            {notice.type === "error" ? (
              <AlertCircle
                size={18}
                className="shrink-0"
              />
            ) : (
              <CheckCircle2
                size={18}
                className="shrink-0"
              />
            )}

            <span>{notice.message}</span>
          </div>
        )}

        {/* ==================================
            SECTION NAVIGATION
        ================================== */}

        <nav
          aria-label="Membership editor sections"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {[
            ["hero", "Hero"],
            ["plans", "Plans"],
            ["how-it-works", "How It Works"],
            ["faq", "FAQs"],
            ["seo", "SEO"],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0B253B] hover:border-[#0B253B]"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* ==================================
            EDITABLE SECTIONS
        ================================== */}

        <fieldset
          disabled={busy}
          className="space-y-6 disabled:opacity-80"
        >
          {/* ==============================
              SECTION 01 — HERO
          ============================== */}

          <Section
            id="hero"
            number="01"
            title="Hero Banner"
            description="Update the headline and desktop/mobile photography. Enter an image path under public/avail without the public prefix."
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <Field
                label="Hero heading"
                value={content.hero.heading}
                onChange={(heading) =>
                  update((old) => ({
                    ...old,

                    hero: {
                      ...old.hero,
                      heading,
                    },
                  }))
                }
              />

              <Field
                label="Accessible image description"
                value={content.hero.imageAlt}
                onChange={(imageAlt) =>
                  update((old) => ({
                    ...old,

                    hero: {
                      ...old.hero,
                      imageAlt,
                    },
                  }))
                }
              />

              <MediaField
                label="Desktop hero image"
                value={content.hero.desktopImageSrc}
                onChange={(value, media) => update((old) => ({ ...old, hero: { ...old.hero, desktopImageSrc: value, imageAlt: media?.alt_text || old.hero.imageAlt } }))}
              />

              <MediaField
                label="Mobile hero image"
                value={content.hero.mobileImageSrc}
                onChange={(value) => update((old) => ({ ...old, hero: { ...old.hero, mobileImageSrc: value } }))}
              />

              <Field
                label="Desktop image path"
                value={
                  content.hero.desktopImageSrc ??
                  ""
                }
                onChange={(value) =>
                  update((old) => ({
                    ...old,

                    hero: {
                      ...old.hero,
                      desktopImageSrc:
                        value || null,
                    },
                  }))
                }
              />

              <Field
                label="Mobile image path"
                value={
                  content.hero.mobileImageSrc ??
                  ""
                }
                onChange={(value) =>
                  update((old) => ({
                    ...old,

                    hero: {
                      ...old.hero,
                      mobileImageSrc:
                        value || null,
                    },
                  }))
                }
              />

              <ImagePreview
                src={
                  content.hero.desktopImageSrc
                }
                label="Desktop hero"
              />

              <ImagePreview
                src={
                  content.hero.mobileImageSrc
                }
                label="Mobile hero"
              />
            </div>
          </Section>

          {/* ==============================
              SECTION 02 — PLANS
          ============================== */}

          <Section
            id="plans"
            number="02"
            title="Membership Plans"
            description="Update the approved three-card pricing design, benefits and external booking links."
          >
            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <Field
                label="Section heading"
                value={content.plans.heading}
                onChange={(heading) =>
                  update((old) => ({
                    ...old,

                    plans: {
                      ...old.plans,
                      heading,
                    },
                  }))
                }
              />

              <div>
                <label
                  htmlFor="featured-plan"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Default highlighted plan
                </label>

                <select
                  id="featured-plan"
                  value={
                    content.plans.featuredPlanId
                  }
                  onChange={(event) =>
                    update((old) => ({
                      ...old,

                      plans: {
                        ...old.plans,

                        featuredPlanId:
                          event.target.value,
                      },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0B253B]"
                >
                  {content.plans.items.map(
                    (plan) => (
                      <option
                        key={plan.id}
                        value={plan.id}
                      >
                        {plan.name}
                      </option>
                    ),
                  )}
                </select>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              {content.plans.items.map(
                (plan, index) => (
                  <article
                    key={plan.id}
                    className={`
                      rounded-xl border p-4

                      ${
                        plan.id ===
                        content.plans.featuredPlanId
                          ? "border-[#C5DDF4] bg-[#F0F7FF]"
                          : "border-slate-200 bg-[#FAFBFC]"
                      }
                    `}
                  >
                    <h3 className="mb-4 font-serif text-lg text-[#0B253B]">
                      Plan {index + 1}:{" "}
                      {plan.name}
                    </h3>

                    <div className="space-y-3">
                      <Field
                        label="Plan name"
                        value={plan.name}
                        onChange={(name) =>
                          updatePlan(
                            index,
                            { name },
                          )
                        }
                      />

                      <Field
                        label="Subtitle"
                        value={plan.subtitle}
                        onChange={(subtitle) =>
                          updatePlan(
                            index,
                            { subtitle },
                          )
                        }
                      />

                      <Field
                        label="Displayed price"
                        value={plan.price}
                        onChange={(price) =>
                          updatePlan(
                            index,
                            { price },
                          )
                        }
                      />

                      <Field
                        label="CTA label"
                        value={plan.ctaLabel}
                        onChange={(ctaLabel) =>
                          updatePlan(
                            index,
                            { ctaLabel },
                          )
                        }
                      />

                      <Field
                        label="Enrolment URL (HTTPS or internal path)"
                        value={
                          plan.ctaHref ?? ""
                        }
                        placeholder="https://..."
                        onChange={(value) =>
                          updatePlan(index, {
                            ctaHref:
                              value || null,
                          })
                        }
                      />

                      {/* PLAN BENEFITS */}

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-600">
                          Benefits
                        </p>

                        {plan.benefits.map(
                          (
                            benefit,
                            benefitIndex,
                          ) => (
                            <div
                              key={benefitIndex}
                              className="flex gap-2"
                            >
                              <input
                                aria-label={`${plan.name} benefit ${benefitIndex + 1}`}
                                value={benefit}
                                onChange={(
                                  event,
                                ) =>
                                  updatePlan(
                                    index,
                                    {
                                      benefits:
                                        plan.benefits.map(
                                          (
                                            value,
                                            i,
                                          ) =>
                                            i ===
                                            benefitIndex
                                              ? event
                                                  .target
                                                  .value
                                              : value,
                                        ),
                                    },
                                  )
                                }
                                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0B253B]"
                              />

                              <button
                                type="button"
                                aria-label={`Remove ${plan.name} benefit ${benefitIndex + 1}`}
                                disabled={
                                  plan.benefits
                                    .length <= 1
                                }
                                onClick={() =>
                                  updatePlan(
                                    index,
                                    {
                                      benefits:
                                        plan.benefits.filter(
                                          (_, i) =>
                                            i !==
                                            benefitIndex,
                                        ),
                                    },
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 text-slate-500 hover:text-red-600 disabled:opacity-30"
                              >
                                <Trash2
                                  size={14}
                                />
                              </button>
                            </div>
                          ),
                        )}

                        <button
                          type="button"
                          disabled={
                            plan.benefits
                              .length >= 15
                          }
                          onClick={() =>
                            updatePlan(index, {
                              benefits: [
                                ...plan.benefits,
                                "New benefit",
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B536A] disabled:opacity-40"
                        >
                          <Plus size={14} />
                          Add benefit
                        </button>
                      </div>
                    </div>
                  </article>
                ),
              )}
            </div>
          </Section>

          {/* ==============================
              SECTION 03 — HOW IT WORKS
          ============================== */}

          <Section
            id="how-it-works"
            number="03"
            title="How It Works"
            description="Four connected steps on desktop, swipeable photographic steps on mobile. Layout and animations remain in the website component."
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="lg:col-span-2">
                <Field
                  label="Section heading"
                  value={
                    content.howItWorks.heading
                  }
                  onChange={(heading) =>
                    update((old) => ({
                      ...old,

                      howItWorks: {
                        ...old.howItWorks,
                        heading,
                      },
                    }))
                  }
                />
              </div>

              <MediaField
                label="How It Works desktop image"
                value={content.howItWorks.desktopImageSrc}
                onChange={(value) => update((old) => ({ ...old, howItWorks: { ...old.howItWorks, desktopImageSrc: value } }))}
              />

              <MediaField
                label="How It Works mobile image"
                value={content.howItWorks.mobileImageSrc}
                onChange={(value) => update((old) => ({ ...old, howItWorks: { ...old.howItWorks, mobileImageSrc: value } }))}
              />

              <Field
                label="Desktop background path"
                value={
                  content.howItWorks
                    .desktopImageSrc ?? ""
                }
                onChange={(value) =>
                  update((old) => ({
                    ...old,

                    howItWorks: {
                      ...old.howItWorks,

                      desktopImageSrc:
                        value || null,
                    },
                  }))
                }
              />

              <Field
                label="Mobile background path"
                value={
                  content.howItWorks
                    .mobileImageSrc ?? ""
                }
                onChange={(value) =>
                  update((old) => ({
                    ...old,

                    howItWorks: {
                      ...old.howItWorks,

                      mobileImageSrc:
                        value || null,
                    },
                  }))
                }
              />

              <ImagePreview
                src={
                  content.howItWorks
                    .desktopImageSrc
                }
                label="Desktop How It Works"
              />

              <ImagePreview
                src={
                  content.howItWorks
                    .mobileImageSrc
                }
                label="Mobile How It Works"
              />
            </div>

            {/* STEPS */}

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {content.howItWorks.steps.map(
                (step, index) => (
                  <article
                    key={step.id}
                    className="space-y-3 rounded-xl border border-slate-200 bg-[#FAFBFC] p-4"
                  >
                    <h3 className="font-serif text-xl text-[#0B253B]">
                      0{index + 1}. Step
                    </h3>

                    <Field
                      label="Step title"
                      value={step.title}
                      onChange={(title) =>
                        updateStep(
                          index,
                          { title },
                        )
                      }
                    />

                    <Field
                      label="Step description"
                      value={
                        step.description
                      }
                      multiline
                      rows={4}
                      onChange={(
                        description,
                      ) =>
                        updateStep(
                          index,
                          { description },
                        )
                      }
                    />
                  </article>
                ),
              )}
            </div>
          </Section>

          {/* ==============================
              SECTION 04 — FAQ
          ============================== */}

          <Section
            id="faq"
            number="04"
            title="Frequently Asked Questions"
            description="Keep client-approved questions and answers here. Unanswered FAQs can be saved as drafts but cannot be published."
          >
            <Field
              label="FAQ section heading"
              value={content.faq.heading}
              onChange={(heading) =>
                update((old) => ({
                  ...old,

                  faq: {
                    ...old.faq,
                    heading,
                  },
                }))
              }
            />

            <div className="mt-5 space-y-4">
              {content.faq.items.map(
                (faq, index) => (
                  <article
                    key={faq.id}
                    className="rounded-xl border border-slate-200 bg-[#FAFBFC] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-serif text-lg text-[#0B253B]">
                        FAQ {index + 1}
                      </h3>

                      <button
                        type="button"
                        disabled={
                          content.faq.items
                            .length <= 1
                        }
                        onClick={() =>
                          update(
                            (old) => ({
                              ...old,

                              faq: {
                                ...old.faq,

                                items:
                                  old.faq.items.filter(
                                    (item) =>
                                      item.id !==
                                      faq.id,
                                  ),
                              },
                            }),
                          )
                        }
                        aria-label={`Remove FAQ ${index + 1}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2
                          size={16}
                        />
                      </button>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                      <Field
                        label="Question"
                        value={
                          faq.question
                        }
                        multiline
                        rows={3}
                        onChange={(
                          question,
                        ) =>
                          updateFaq(
                            faq.id,
                            { question },
                          )
                        }
                      />

                      <Field
                        label="Answer"
                        value={faq.answer}
                        multiline
                        rows={4}
                        placeholder="Enter approved answer..."
                        onChange={(
                          answer,
                        ) =>
                          updateFaq(
                            faq.id,
                            { answer },
                          )
                        }
                      />
                    </div>
                  </article>
                ),
              )}
            </div>

            <button
              type="button"
              disabled={
                content.faq.items.length >= 20
              }
              onClick={() =>
                update((old) => ({
                  ...old,

                  faq: {
                    ...old.faq,

                    items: [
                      ...old.faq.items,
                      {
                        id: `faq-${Date.now()}`,
                        question:
                          "New question?",
                        answer: "",
                      },
                    ],
                  },
                }))
              }
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#0B253B] px-4 py-2.5 text-xs font-semibold text-[#0B253B] hover:bg-[#EAF3FF] disabled:opacity-40"
            >
              <Plus size={16} />
              Add FAQ
            </button>
          </Section>

          {/* ==============================
              SECTION 05 — SEO
          ============================== */}

          <Section
            id="seo"
            number="05"
            title="SEO Settings"
            description="Edit the Membership page's search title, description and social sharing image."
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <Field
                label="SEO page title"
                value={
                  content.seo.title
                }
                onChange={(title) =>
                  update((old) => ({
                    ...old,

                    seo: {
                      ...old.seo,
                      title,
                    },
                  }))
                }
              />

              <MediaField
                label="Social sharing image"
                value={content.seo.socialImageSrc}
                optional
                onChange={(value) => update((old) => ({ ...old, seo: { ...old.seo, socialImageSrc: value } }))}
              />

              <Field
                label="Social sharing image path"
                value={
                  content.seo
                    .socialImageSrc ?? ""
                }
                onChange={(value) =>
                  update((old) => ({
                    ...old,

                    seo: {
                      ...old.seo,

                      socialImageSrc:
                        value || null,
                    },
                  }))
                }
              />

              <div className="lg:col-span-2">
                <Field
                  label="Meta description"
                  value={
                    content.seo.description
                  }
                  multiline
                  rows={3}
                  onChange={(
                    description,
                  ) =>
                    update((old) => ({
                      ...old,

                      seo: {
                        ...old.seo,
                        description,
                      },
                    }))
                  }
                />
              </div>
            </div>
          </Section>
        </fieldset>

        {/* ==================================
            SHARED TESTIMONIALS NOTICE
        ================================== */}

        <div className="rounded-xl border border-[#DCE9F8] bg-[#F0F7FF] p-5 text-sm text-[#0B253B]">
          <strong>
            Testimonials are shared.
          </strong>{" "}
          Membership uses published Homepage
          Testimonials. Edit them in your
          existing Homepage Testimonials CMS.
        </div>

        {/* ==================================
            PUBLICATION READINESS
        ================================== */}

        {readiness.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            <h2 className="font-semibold">
              Before publishing
            </h2>

            <ul className="mt-2 list-disc space-y-1 pl-5">
              {readiness.map(
                (item) => (
                  <li key={item}>
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>
        )}

        {/* ==================================
            STICKY SAVE / PUBLISH BAR
        ================================== */}

        <div className="sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-[0_10px_35px_rgba(11,37,59,0.12)] backdrop-blur">
          <div className="text-xs text-slate-500">
            Save draft first. Publishing
            validates approved URLs and FAQ
            answers.
          </div>

          <div className="flex gap-2">

            {/* SAVE DRAFT */}

            <button
              type="button"
              disabled={
                busy ||
                (!dirty &&
                  draftVersion > 0)
              }
              onClick={() =>
                void saveDraft()
              }
              className="inline-flex items-center gap-2 rounded-lg border border-[#0B253B] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B253B] hover:bg-[#EAF3FF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save size={16} />

              {saving
                ? "Saving..."
                : "Save Draft"}
            </button>

            {/* PUBLISH */}

            <button
              type="button"
              disabled={
                busy ||
                dirty ||
                draftVersion === 0 ||
                publishedVersion ===
                  draftVersion ||
                readiness.length > 0
              }
              onClick={() =>
                void publish()
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B253B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16506C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={16} />

              {publishing
                ? "Publishing..."
                : "Publish"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
