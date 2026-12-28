"use client";

import { useState, type ReactNode } from "react";
import SharedEnquiryForm from "./SharedEnquiryForm";
import { normalizeTreatment, orderedSteps, validNavigationLink, visibleCTA } from "@/app/admin/treatments/treatment-types";
import SiteHeader from "@/components/website/layout/SiteHeader";
import SiteFooter from "@/components/website/layout/SiteFooter";
import BlogContentRenderer from "@/components/website/blog/BlogContentRenderer";
import { getMediaPreviewUrl } from "@/lib/cms/media-utils";
import type { BlogDocument } from "@/lib/cms/blog-types";
import type { PublishedTreatmentContent, Sections, TreatmentContent } from "@/app/admin/treatments/treatment-types";

function DraftRich({ content }: { content: BlogDocument | null }) {
  return content ? <div inert><BlogContentRenderer document={content} /></div> : null;
}

type TreatmentMode = "published" | "draft" | "static";

function treatmentImage(id: number | null, mode: TreatmentMode) {
  if (!id) return undefined;
  return mode === "published" ? `/api/media/${id}` : getMediaPreviewUrl(id);
}
/* ========================================
   ACCORDION DATA
======================================== */

type AccordionItem = {
  id: number;
  expandedHeading?: string | null;
  showCTA?: boolean | null;
  ctaDestination?: string | null;
  ctaLabel?: string | null;
  richContent?: BlogDocument | null;
  title: string;
  description: string;
  points?: string[];
  paragraphs?: string[];
  subheading?: string;
  additionalContent: string;
};

const accordionItems: AccordionItem[] = [
  {
    id: 1,
    title: "Exosome Skin Rejuvenation",
    description:
      "General treatment information and relevant clinical considerations.",
    points: [
      "Treatment overview",
      "Clinical assessment information",
      "Safety considerations",
      "Additional information",
      "Frequently discussed questions",
      "Relevant limitations",
      "Provider information",
      "Additional clinical considerations",
      "Important safety information",
    ],
    additionalContent:
      "Additional clinically reviewed information will be provided after the design is approved.",
  },
  {
    id: 2,
    title: "Exosomes + Microneedling",
    description:
      "Detailed educational information will be displayed in this section.",
    paragraphs: [
      "This section supports multiple paragraphs and structured educational information.",
      "Additional information can include clinical considerations, relevant limitations and approved provider information.",
    ],
    subheading: "Additional Information",
    additionalContent:
      "The content area supports longer descriptions without increasing the desktop accordion height.",
  },
  {
    id: 3,
    title: "Exosomes + Microchanneling",
    description:
      "This panel contains treatment-specific educational information.",
    points: [
      "Treatment overview",
      "Clinical assessment",
      "Relevant limitations",
      "Provider information",
      "Important safety information",
    ],
    additionalContent:
      "The final content will be provided by the clinic after the frontend design is approved.",
  },
  {
    id: 4,
    title: "Exosome Facial Rejuvenation",
    description:
      "This section supports detailed descriptions and additional information.",
    points: [
      "General overview",
      "Clinical considerations",
      "Safety information",
      "Additional details",
      "Frequently discussed questions",
      "Provider information",
    ],
    additionalContent:
      "This section supports dynamically managed educational content.",
  },
];

/* ========================================
   REUSABLE CHECK ICON
======================================== */

function CheckIcon() {
  return (
    <svg
      className="mt-1 h-5 w-5 shrink-0 text-[#0B253B]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </svg>
  );
}

/* ========================================
   REUSABLE PREVIEW CTA
======================================== */

function TreatmentCTA({
  label,
  destination,
  show,
  mode,
  wrapperClassName,
  className = "inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0B253B] px-7 py-3 text-[14px] font-medium text-white lg:text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B253B]",
}: {
  label?: string | null;
  destination?: string | null;
  show?: boolean | null;
  mode: TreatmentMode;
  wrapperClassName: string;
  className?: string;
}) {
  if (!visibleCTA(show, label) || !label?.trim()) return null;
  const href = destination?.trim();
  return <div className={wrapperClassName}>
    {mode === "published" && href && validNavigationLink(href)
      ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{label}</a>
      : <button type="button" disabled data-cta-destination={destination ?? undefined} className={className}>{label}</button>}
  </div>;
}

/* ========================================
   SECTION 01 - HERO BANNER
======================================== */

function TreatmentHero({ draft, name, mode }: { draft?: Sections["hero"]; name?: string; mode: TreatmentMode }) {
  return (
    <section
      className="
        relative isolate flex w-full
        items-end overflow-hidden

        min-h-[480px]
        sm:min-h-[500px]
        md:min-h-[420px]
        md:items-center
        lg:min-h-[420px]
        xl:min-h-[450px]
        2xl:min-h-[480px]
      "
    >
      {/* Responsive Banner Images */}

      <picture className="absolute inset-0 -z-20">
        <source
          media="(max-width: 767px)"
          srcSet={draft ? treatmentImage(draft.mobile_image_id, mode) : "/avail/treatments/preview/hero-mobile.jpg"}
        />

        <img
          src={draft ? treatmentImage(draft.desktop_image_id, mode) : "/avail/treatments/preview/hero-desktop.jpg"}
          alt={draft ? "" : "Avail Aesthetics treatment room"}
          className="
            h-full w-full
            object-cover object-center
            md:object-right
          "
          fetchPriority="high"
        />
      </picture>

      {/* Responsive Gradient Overlay */}

      <div
        aria-hidden="true"
        className="
          absolute inset-0 -z-10

          bg-gradient-to-t
          from-[#0B253B]/75
          via-[#0B253B]/35
          to-transparent

          md:bg-gradient-to-r
          md:from-black/70
          md:via-black/35
          md:to-black/15
        "
      />

      {/* Banner Content */}

      <div
        className="
          relative mx-auto w-full
          max-w-[1440px]

          px-5 py-10
          sm:px-8
          md:px-12 md:py-14
          lg:px-16
          xl:px-20
          2xl:px-24
        "
      >
        <div className="max-w-[580px] text-white">
          <h1
            className="
              font-serif font-normal

              text-[28px]
              sm:text-[32px]
              md:text-[36px]
              lg:text-[40px]
              xl:text-[44px]
              2xl:text-[46px]

              leading-[1.15]
              tracking-[-0.02em]
            "
          >
            {draft ? draft.heading || name : <>Treatment Information<br className="hidden lg:block" />{" "}at Avail Aesthetics MD</>}
          </h1>

          <p
            className="
              mt-3 max-w-[500px]

              text-[14px]
              sm:text-[15px]
              lg:text-[16px]

              leading-[1.7]
              text-white/90
            "
          >
            {draft ? draft.description : "Learn more about our clinic and explore treatment information."}
          </p>

          <TreatmentCTA mode={mode} wrapperClassName="mt-5" show={draft?.show_cta}
            label={draft ? draft.cta_label : "Book Your Consultation"} destination={draft?.cta_destination} />
        </div>
      </div>

      {/* Desktop Vertical Treatment Indicator */}

      <div
        className="
          absolute right-6 top-1/2
          hidden -translate-y-1/2

          items-center justify-center
          lg:flex

          xl:right-10
          2xl:right-14
        "
      >
        <span
          className="
            [writing-mode:vertical-rl]
            [text-orientation:mixed]

            text-[22px]
            xl:text-[26px]
            2xl:text-[28px]

            font-semibold uppercase
            tracking-[0.12em]
            text-[#B5F5F1]
          "
        >
          {draft ? name : "EXOSOMES"}
        </span>
      </div>
    </section>
  );
}

/* ========================================
   SECTION 02 - TREATMENT OVERVIEW
======================================== */

function TreatmentOverview({ draft, mode }: { draft?: Sections["overview"]; mode: TreatmentMode }) {
  return (
    <section
      className="
        relative w-full
        overflow-visible bg-white
        py-10 md:py-14 lg:py-16
      "
    >
      <div
        className="
          mx-auto w-full max-w-[1440px]
          overflow-visible

          px-5 sm:px-8 md:px-12
          lg:px-16 xl:px-20
        "
      >
        <div
          className="
            grid grid-cols-1
            items-stretch gap-8

            lg:grid-cols-2
            lg:gap-12 xl:gap-16
          "
        >
          {/* Left Column - Sticky Image */}

          <div className="relative w-full min-w-0">
            <div
              className="
                relative w-full
                lg:sticky lg:top-[120px]
              "
            >
              <div
                className="
                  relative w-full
                  overflow-hidden

                  aspect-[4/3]
                  md:aspect-[5/4]

                  lg:aspect-auto
                  lg:h-[calc(100dvh_-_160px)]
                  lg:max-h-[560px]
                "
              >
                <img
                  src={draft ? treatmentImage(draft.image_id, mode) : "/avail/treatments/preview/treatment-overview.jpg"}
                  alt={draft ? draft.image_alt ?? "" : "Treatment overview"}
                  className="
                    block h-full w-full
                    object-cover object-center
                  "
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          {/* Right Column - Scrolling Content */}

          <div
            className="
              relative min-w-0
              space-y-7

              text-[#4B5563]
              text-[14px]
              md:text-[15px]
              lg:text-[16px]

              leading-[1.8]
            "
          >
            {/* Main Heading */}

            <div>
              <h2
                className="
                  mb-4
                  font-serif font-bold
                  text-[#0B253B]

                  text-[26px]
                  md:text-[30px]
                  lg:text-[34px]
                  xl:text-[36px]

                  leading-[1.2]
                  tracking-[-0.02em]
                "
              >
                {draft ? draft.heading : "Treatment Overview"}
              </h2>

              {draft ? <DraftRich content={draft.content} /> : <>
              <p>
                This section introduces the treatment
                and provides general information about
                its purpose, clinical context and
                relevant considerations.
              </p>

              <p className="mt-4">
                Additional treatment-specific information
                will be displayed here using the approved
                content provided by the clinic.
              </p>
              </>}
            </div>

            {!draft && <>
            {/* Understanding the Treatment */}

            <div>
              <h3
                className="
                  mb-3
                  font-serif font-semibold
                  text-[#0B253B]

                  text-[22px]
                  md:text-[24px]
                  lg:text-[26px]

                  leading-[1.3]
                "
              >
                Understanding the Treatment
              </h3>

              <p>
                This area supports detailed descriptions,
                multiple paragraphs and structured
                information without restricting the
                content length.
              </p>

              <p className="mt-4">
                The image remains visible on desktop
                while visitors continue reading the
                information displayed in this column.
              </p>
            </div>

            {/* Important Information */}

            <div>
              <h3
                className="
                  mb-4
                  font-serif font-semibold
                  text-[#0B253B]

                  text-[22px]
                  md:text-[24px]
                  lg:text-[26px]

                  leading-[1.3]
                "
              >
                Important Information
              </h3>

              <ul className="space-y-3">
                {[
                  "General treatment information",
                  "Clinical assessment considerations",
                  "Safety information",
                  "Frequently discussed questions",
                  "Additional provider information",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3"
                  >
                    <CheckIcon />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Additional Considerations */}

            <div>
              <h3
                className="
                  mb-3
                  font-serif font-semibold
                  text-[#0B253B]

                  text-[22px]
                  md:text-[24px]
                  lg:text-[26px]

                  leading-[1.3]
                "
              >
                Additional Considerations
              </h3>

              <p>
                Treatment-specific explanations,
                limitations and clinically reviewed
                information can be included in this
                section.
              </p>

              <p className="mt-4">
                The layout automatically accommodates
                both short and long content without
                hiding paragraphs or requiring a
                separate scrollbar.
              </p>
            </div>
            </>}

            {/* Preview CTA */}

            <TreatmentCTA mode={mode} wrapperClassName="pt-2" show={draft?.show_cta}
              label={draft ? draft.cta_label : "Book Your Consultation"} destination={draft?.cta_destination} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ========================================
   REUSABLE ACCORDION CONTENT
======================================== */

function AccordionContent({
  item,
  mode,
  onClose,
}: {
  item: AccordionItem;
  mode: TreatmentMode;
  onClose: () => void;
}) {
  return (
    <div
      className="
        min-w-0 break-words

        px-5 py-6
        sm:px-7
        lg:px-7 lg:py-8
        xl:px-8

        text-[14px]
        md:text-[15px]
        lg:text-[16px]

        leading-[1.8]
        text-[#374151]
      "
    >
      {/* Mobile Heading - No Close Icon */}

      <h2
        className="
          mb-5
          font-serif font-bold
          text-[#0B253B]

          text-[22px]
          sm:text-[24px]
          leading-[1.3]

          lg:hidden
        "
      >
        {item.expandedHeading || item.title}
      </h2>

      {/* Desktop Heading - With Close Icon */}

      <h2
        className="
          mb-5 hidden
          font-serif font-bold uppercase
          text-[#0B253B]

          text-[24px]
          xl:text-[26px]
          leading-[1.3]

          lg:block
        "
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={"Collapse " + item.title}
          aria-expanded={true}
          className="
            group flex w-full
            cursor-pointer
            items-start justify-between
            gap-4 text-left

            focus-visible:outline-2
            focus-visible:outline-[#79B8B9]
          "
        >
          <span>{item.expandedHeading || item.title}</span>

          {/* Desktop Only Close Icon */}

          <span
            aria-hidden="true"
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center

              rounded-full
              border border-[#0B253B]/20

              text-xl font-normal
              text-[#0B253B]

              transition-colors duration-300

              group-hover:bg-[#0B253B]
              group-hover:text-white
            "
          >
            &#215;
          </span>
        </button>
      </h2>

      {/* Description */}

      {item.richContent !== undefined ? <DraftRich content={item.richContent} /> : <>
      <p className="mb-5">
        {item.description}
      </p>

      {/* Optional Paragraphs */}

      {item.paragraphs?.map((paragraph, index) => (
        <p key={index} className="mb-5">
          {paragraph}
        </p>
      ))}

      {/* Optional Information List */}

      {item.points && (
        <ul className="my-6 space-y-3">
          {item.points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3"
            >
              <CheckIcon />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Optional Subheading */}

      {item.subheading && (
        <h3
          className="
            mb-4 mt-6

            font-serif font-semibold
            text-[#0B253B]

            text-[20px]
            xl:text-[22px]
            leading-[1.4]
          "
        >
          {item.subheading}
        </h3>
      )}

      {/* Additional Content */}

      <p className="mt-4">
        {item.additionalContent}
      </p>

      {/* Preview CTA */}

      </>}
      <TreatmentCTA mode={mode} wrapperClassName="mt-7 pb-3" show={item.showCTA}
        label={item.richContent === undefined ? "Book Your Consultation" : item.ctaLabel} destination={item.ctaDestination} />
    </div>
  );
}

/* ========================================
   SECTION 03 - INTERACTIVE ACCORDION
======================================== */

function TreatmentAccordion({ draft, mode }: { draft?: Sections["accordion"]; mode: TreatmentMode }) {
  const items: AccordionItem[] = draft
    ? [...draft.items].sort((a, b) => a.display_order - b.display_order).map((item, index) => ({
      id: index + 1, title: item.title, expandedHeading: item.expanded_heading, description: "", additionalContent: "", richContent: item.content,
      showCTA: item.show_cta, ctaLabel: item.cta_label, ctaDestination: item.cta_destination,
    }))
    : accordionItems;
  const [activePanel, setActivePanel] =
    useState<number | null>(null);

  /* Open, Close or Switch Panel */

  function togglePanel(id: number) {
    setActivePanel((current) =>
      current === id ? null : id
    );
  }

  return (
    <section
      className="
        relative w-full bg-white

        pb-10 pt-2
        md:pb-14 md:pt-4
        lg:pb-16 lg:pt-4
      "
    >
      {/* Same Width and Padding as Section 02 */}

      <div
        className="
          mx-auto w-full max-w-[1440px]

          px-5 sm:px-8 md:px-12
          lg:px-16 xl:px-20
        "
      >
        {/* Main Accordion Container */}

        <div
          className="
            relative isolate w-full
            overflow-hidden
            bg-[#0B253B]

            lg:h-[560px]
            xl:h-[600px]
            2xl:h-[620px]
          "
        >
          {/* Single Common Background Image */}

          <img
            src={draft ? treatmentImage(draft.background_image_id, mode) : "/avail/treatments/preview/accordion-bg.jpg"}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="
              pointer-events-none
              absolute inset-0

              h-full w-full
              object-cover object-center
            "
          />

          {/* Common Dark Overlay */}

          <div
            aria-hidden="true"
            className="
              pointer-events-none
              absolute inset-0
              bg-black/55
            "
          />

          {/* Four Interactive Columns */}

          <div
            className="
              relative z-10
              flex w-full flex-col

              lg:h-full
              lg:flex-row
            "
          >
            {items.map((item, index) => {
              const isActive =
                activePanel === item.id;

              const flexValue =
                activePanel === null
                  ? 1
                  : isActive
                    ? 4.2
                    : 1;

              const borderClass =
                index < items.length - 1
                  ? "border-b-4 border-white lg:border-b-0 lg:border-r-4"
                  : "";

              const triggerClass = isActive
                ? "h-[72px] bg-[#0B253B] lg:invisible lg:pointer-events-none"
                : "h-[140px] sm:h-[170px] lg:h-full hover:bg-black/20";

              const contentClass = isActive
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none";

              return (
                <div
                  key={item.id}
                  style={{
                    flexGrow: flexValue,
                  }}
                  className={
                    "relative min-w-0 overflow-hidden " +
                    "lg:h-full lg:basis-0 " +
                    "transition-[flex-grow] " +
                    "duration-[750ms] " +
                    "ease-[cubic-bezier(0.22,1,0.36,1)] " +
                    "motion-reduce:transition-none " +
                    borderClass
                  }
                >
                  {/* Accordion Trigger */}

                  <button
                    type="button"
                    aria-expanded={isActive}
                    aria-controls={
                      "accordion-content-" + item.id
                    }
                    onClick={() =>
                      togglePanel(item.id)
                    }
                    className={
                      "group relative block w-full " +
                      "cursor-pointer text-left " +
                      "transition-colors duration-300 " +
                      "focus-visible:outline-2 " +
                      "focus-visible:outline-[#B5F5F1] " +
                      "focus-visible:outline-offset-[-4px] " +
                      triggerClass
                    }
                  >
                    {/* Desktop Vertical Title */}

                    <span
                      className="
                        absolute right-4 top-7
                        hidden lg:block

                        [writing-mode:vertical-rl]
                        [text-orientation:mixed]

                        whitespace-nowrap
                        font-semibold uppercase

                        text-[13px]
                        xl:text-[15px]
                        2xl:text-[16px]

                        tracking-[0.15em]
                        text-[#B5F5F1]
                      "
                    >
                      {item.title}
                    </span>

                    {/* Desktop Plus Icon */}

                    <span
                      aria-hidden="true"
                      className="
                        absolute bottom-6 right-4

                        hidden h-9 w-9
                        items-center justify-center

                        rounded-full
                        border border-white/50

                        text-xl font-light
                        text-white

                        transition-all duration-300

                        group-hover:border-[#B5F5F1]
                        group-hover:bg-[#B5F5F1]
                        group-hover:text-[#0B253B]

                        lg:flex
                      "
                    >
                      +
                    </span>

                    {/* Mobile Accordion Header */}

                    <span
                      className="
                        flex h-full w-full
                        items-center justify-between

                        gap-4 px-5
                        lg:hidden
                      "
                    >
                      <span
                        className="
                          text-[14px]
                          sm:text-[16px]

                          font-semibold uppercase
                          tracking-wide
                          text-[#B5F5F1]
                        "
                      >
                        {item.title}
                      </span>

                      {/* Mobile Plus / Minus Control */}

                      <span
                        aria-hidden="true"
                        className="
                          flex h-9 w-9 shrink-0
                          items-center justify-center

                          rounded-full
                          border border-white/50

                          text-2xl text-white
                        "
                      >
                        {isActive ? "\u2212" : "+"}
                      </span>
                    </span>
                  </button>

                  {/* Expanded Content Column */}

                  <div
                    id={
                      "accordion-content-" + item.id
                    }
                    aria-hidden={!isActive}
                    inert={!isActive}
                    onClick={(event) => {
                      if (!isActive) return;

                      /*
                        Desktop only:
                        Click expanded content to collapse.

                        Mobile:
                        Collapse using the top header only.
                      */

                      if (
                        !window.matchMedia(
                          "(min-width: 1024px)"
                        ).matches
                      ) {
                        return;
                      }

                      const target = event.target;

                      if (!(target instanceof Element)) {
                        return;
                      }

                      /* Keep interactive elements usable */

                      if (
                        target.closest(
                          "button, a, input, textarea, select, label, [role='button']"
                        )
                      ) {
                        return;
                      }

                      /* Allow normal text selection */

                      const selection =
                        window.getSelection();

                      if (
                        selection &&
                        selection.toString().length > 0
                      ) {
                        return;
                      }

                      togglePanel(item.id);
                    }}
                    className={
                      "grid min-w-0 bg-[#F7F7F7] " +
                      "transition-[grid-template-rows,opacity] " +
                      "duration-500 " +
                      "ease-[cubic-bezier(0.22,1,0.36,1)] " +
                      "motion-reduce:transition-none " +
                      "lg:absolute lg:inset-0 " +
                      contentClass
                    }
                  >
                    <div
                      className="
                        relative min-h-0 min-w-0
                        overflow-hidden
                      "
                    >
                      {/* Scrollable Content */}

                      <div
                        tabIndex={isActive ? 0 : -1}
                        className="
                          min-h-0 min-w-0

                          lg:h-full
                          lg:overflow-y-auto
                          lg:overflow-x-hidden

                          [scrollbar-width:thin]
                          [scrollbar-color:#79B8B9_#E5E5E5]
                          [scrollbar-gutter:stable]

                          [&::-webkit-scrollbar]:w-[6px]

                          [&::-webkit-scrollbar-track]:bg-[#E5E5E5]
                          [&::-webkit-scrollbar-track]:rounded-full

                          [&::-webkit-scrollbar-thumb]:bg-[#79B8B9]
                          [&::-webkit-scrollbar-thumb]:rounded-full

                          [&::-webkit-scrollbar-thumb:hover]:bg-[#52999C]
                        "
                      >
                        <AccordionContent
                          item={item}
                          mode={mode}
                          onClose={() =>
                            togglePanel(item.id)
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ========================================
   SECTION 04 - TREATMENT DETAILS
   LEFT CONTENT / RIGHT STICKY IMAGE
======================================== */

function TreatmentDetails({ draft, mode }: { draft?: Sections["details"]; mode: TreatmentMode }) {
  return (
    <section
      className="
        relative w-full
        overflow-visible bg-white
        py-10 md:py-14 lg:py-16
      "
    >
      <div
        className="
          mx-auto w-full max-w-[1440px]
          overflow-visible

          px-5 sm:px-8 md:px-12
          lg:px-16 xl:px-20
        "
      >
        <div
          className="
            grid grid-cols-1
            items-stretch gap-8

            lg:grid-cols-2
            lg:gap-12 xl:gap-16
          "
        >
          {/* LEFT COLUMN - SCROLLING CONTENT */}

          <div
            className="
              relative order-2 min-w-0
              space-y-7
              lg:order-1

              text-[#4B5563]
              text-[14px]
              md:text-[15px]
              lg:text-[16px]

              leading-[1.8]
            "
          >
            {/* Main Heading */}

            <div>
              <h2
                className="
                  mb-4
                  font-serif font-bold
                  text-[#0B253B]

                  text-[26px]
                  md:text-[30px]
                  lg:text-[34px]
                  xl:text-[36px]

                  leading-[1.2]
                  tracking-[-0.02em]
                "
              >
                {draft ? draft.heading : "Additional Treatment Information"}
              </h2>

              {draft ? <DraftRich content={draft.content} /> : <>
              <p>
                This section provides additional
                educational information about the
                treatment, its clinical context
                and relevant considerations.
              </p>

              <p className="mt-4">
                Detailed information will be
                displayed using clinically
                reviewed content provided
                by the clinic.
              </p>
              </>}
            </div>

            {!draft && <>
            {/* Clinical Considerations */}

            <div>
              <h3
                className="
                  mb-4
                  font-serif font-semibold
                  text-[#0B253B]

                  text-[22px]
                  md:text-[24px]
                  lg:text-[26px]

                  leading-[1.3]
                "
              >
                Clinical Considerations
              </h3>

              <p className="mb-5">
                This section supports structured
                information and important
                educational details.
              </p>

              <ul className="space-y-3">
                {[
                  "General treatment information",
                  "Clinical assessment considerations",
                  "Relevant safety information",
                  "Treatment-specific limitations",
                  "Additional provider information",
                  "Frequently discussed questions",
                ].map((item) => (
                  <li
                    key={item}
                    className="
                      flex items-start gap-3
                    "
                  >
                    <CheckIcon />

                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Understanding the Information */}

            <div>
              <h3
                className="
                  mb-3
                  font-serif font-semibold
                  text-[#0B253B]

                  text-[22px]
                  md:text-[24px]
                  lg:text-[26px]

                  leading-[1.3]
                "
              >
                Understanding the Information
              </h3>

              <p>
                Additional paragraphs, headings
                and structured educational
                content can be included within
                this section.
              </p>

              <p className="mt-4">
                The layout accommodates longer
                descriptions while maintaining
                consistent typography, spacing
                and readability.
              </p>
            </div>

            {/* Important Information */}

            <div>
              <h3
                className="
                  mb-3
                  font-serif font-semibold
                  text-[#0B253B]

                  text-[22px]
                  md:text-[24px]
                  lg:text-[26px]

                  leading-[1.3]
                "
              >
                Important Information
              </h3>

              <p>
                Treatment-specific explanations,
                limitations and relevant safety
                information will be included
                following clinical review.
              </p>

              <p className="mt-4">
                All information remains fully
                accessible without hiding
                paragraphs or restricting
                the content length.
              </p>
            </div>
            </>}

            {/* Preview CTA */}

            <TreatmentCTA mode={mode} wrapperClassName="pt-2" show={draft?.show_cta}
              label={draft ? draft.cta_label : "Book Your Consultation"} destination={draft?.cta_destination} />
          </div>

          {/* RIGHT COLUMN - STICKY IMAGE */}

          <div
            className="
              relative order-1
              w-full min-w-0
              lg:order-2
            "
          >
            <div
              className="
                relative w-full

                lg:sticky
                lg:top-[120px]
              "
            >
              <div
                className="
                  relative w-full
                  overflow-hidden

                  aspect-[4/3]
                  md:aspect-[5/4]

                  lg:aspect-auto
                  lg:h-[calc(100dvh_-_160px)]
                  lg:min-h-[280px]
                  lg:max-h-[560px]
                "
              >
                <img
                  src={draft ? treatmentImage(draft.image_id, mode) : "/avail/treatments/preview/treatment-details.jpg"}
                  alt={draft ? draft.image_alt ?? "" : "Additional treatment information"}
                  loading="lazy"
                  className="
                    block h-full w-full
                    object-cover
                    object-center
                  "
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    
  );
}


/* ========================================
   SECTION 05 - GETTING STARTED & FORM
======================================== */

function TreatmentEnquiry({ draft, mode }: { draft?: Sections["getting_started"]; mode: TreatmentMode }) {
  const steps = draft ? orderedSteps(draft.steps).filter((step) => step.title.trim() || step.description.trim()) : [
    {
      title: "Step 1",
      description:
        "Complete our quick consultation request form.",
    },
    {
      title: "Step 2",
      description:
        "Meet with our team to discuss your goals and concerns.",
    },
    {
      title: "Step 3",
      description:
        "Receive further information from our clinic team.",
    },
  ];



  return (
    <section
      id="treatment-enquiry"
      className="
        relative w-full
        bg-white
        py-10
        md:py-14
        lg:py-16
      "
    >
      {/* Main Container */}

      <div
        className="
          mx-auto w-full
          max-w-[1440px]

          px-5
          sm:px-8
          md:px-12
          lg:px-16
          xl:px-20
        "
      >
        <div
          className="
            grid grid-cols-1
            items-center

            gap-10

            lg:grid-cols-[0.8fr_1.2fr]
            lg:gap-12
            xl:gap-16
          "
        >
          {/* ========================================
              LEFT COLUMN
          ======================================== */}

          <div className="min-w-0 lg:py-10">
            <h2
              className="
                mb-8
                lg:mb-10

                font-serif
                font-bold
                text-[#0B253B]

                text-[32px]
                sm:text-[36px]
                md:text-[38px]
                lg:text-[40px]
                xl:text-[44px]

                leading-[1.2]
                tracking-[-0.02em]
              "
            >
              {draft ? draft.heading : <>Getting Started<br className="hidden lg:block" />{" "}Is Easy</>}
            </h2>
            {draft?.content && <p className="mb-6 text-sm leading-relaxed text-[#333333]">{draft.content}</p>}

            {/* Steps */}

            <div
              className="
                space-y-7
                md:space-y-8
                lg:space-y-9
              "
            >
              {steps.map((step, index) => (
                <div key={index}>
                  <h3
                    className="
                      mb-2

                      font-serif
                      font-medium
                      text-[#0B253B]

                      text-[22px]
                      md:text-[24px]
                      lg:text-[26px]

                      leading-[1.3]
                    "
                  >
                    {step.title}
                  </h3>

                  <p
                    className="
                      max-w-[370px]

                      text-[14px]
                      sm:text-[15px]
                      lg:text-[16px]

                      leading-[1.6]
                      text-[#333333]
                    "
                  >
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* ========================================
              RIGHT COLUMN - FORM
          ======================================== */}

          <SharedEnquiryForm copy={mode === "published" && draft ? {
            heading: draft.form_heading,
            description: draft.form_text,
            buttonLabel: draft.cta_label || "Submit enquiry",
          } : undefined} />
        </div>
      </div>
    </section>
  );
}

/* ========================================
   SECTION 06 - FREQUENTLY ASKED QUESTIONS
======================================== */

function TreatmentFAQ({ draft }: { draft?: Sections["faq"] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(
    null
  );

  const faqs = draft ? [...draft.items].sort((a, b) => a.display_order - b.display_order) : [
    {
      question: "What should I expect?",
      answer:
        "General treatment information and relevant considerations will be provided by the clinic.",
    },
    {
      question: "How many treatments will I need?",
      answer:
        "The clinic will provide further information based on an individual clinical assessment.",
    },
    {
      question: "When will I see results?",
      answer:
        "Expected outcomes and timelines vary. Further information should be discussed with a qualified clinician.",
    },
    {
      question: "Why choose Avail Aesthetics MD?",
      answer:
        "Information about the clinic, its team and services will be displayed here.",
    },
    {
      question: "Is the treatment FDA-approved?",
      answer:
        "Treatment-specific regulatory and safety information will be provided here following clinical review.",
    },
    {
      question: "Is this treatment right for me?",
      answer:
        "Suitability depends on individual circumstances and requires an appropriate clinical assessment.",
    },
    
  ];

  const toggleFAQ = (index: number) => {
    setActiveIndex((previousIndex) =>
      previousIndex === index ? null : index
    );
  };

  return (
    <section
      id="treatment-faq"
      className="
        relative w-full
        bg-white

        py-10
        md:py-14
        lg:py-16
      "
    >
      {/* Main Container */}

      <div
        className="
          mx-auto w-full
          max-w-[1440px]

          px-5
          sm:px-8
          md:px-12
          lg:px-16
          xl:px-20
        "
      >
        {/* Two Column Layout */}

        <div
          className="
            grid grid-cols-1
            items-start

            gap-7
            md:gap-10

            lg:grid-cols-[0.7fr_1.3fr]
            lg:gap-14
            xl:gap-20
          "
        >
          {/* ========================================
              LEFT COLUMN - STICKY FAQ HEADING
          ======================================== */}

          <div
            className="
              relative
              min-w-0
              self-stretch
            "
          >
            <div
              className="
                lg:sticky
                lg:top-[140px]
                lg:pt-6
                lg:pb-8
              "
            >
              <h2
                className="
                  font-serif
                  font-bold
                  text-[#0B253B]

                  text-[30px]
                  sm:text-[34px]
                  md:text-[36px]
                  lg:text-[38px]
                  xl:text-[42px]

                  leading-[1.2]
                  tracking-[-0.02em]
                "
              >
                {draft ? draft.heading : <>Frequently<br className="hidden lg:block" />{" "}Asked<br className="hidden lg:block" />{" "}Questions</>}
              </h2>
            </div>
          </div>

          {/* ========================================
              RIGHT COLUMN - FAQ ACCORDION
          ======================================== */}

          <div className="w-full min-w-0">
            {faqs.map((faq, index) => {
              const isOpen = activeIndex === index;

              return (
                <div
                  key={index}
                  className="
                    border-b
                    border-[#E2E2E2]
                  "
                >
                  {/* FAQ Question */}

                  <h3>
                    <button
                      type="button"
                      id={`faq-question-${index}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${index}`}
                      onClick={() => toggleFAQ(index)}
                      className="
                        group
                        flex w-full
                        items-center
                        justify-between

                        gap-5

                        py-5
                        md:py-6

                        text-left
                        cursor-pointer

                        outline-none
                        focus-visible:ring-2
                        focus-visible:ring-[#79B8B9]
                      "
                    >
                      {/* Question Text */}

                      <span
                        className={`
                          text-[13px]
                          sm:text-[14px]
                          lg:text-[15px]

                          font-medium
                          uppercase

                          leading-[1.6]
                          tracking-[0.02em]

                          transition-colors
                          duration-300

                          ${
                            isOpen
                              ? "text-[#0B253B]"
                              : "text-[#555555] group-hover:text-[#0B253B]"
                          }
                        `}
                      >
                        {faq.question}
                      </span>

                      {/* Animated Plus / Minus Icon */}

                      <span
                        aria-hidden="true"
                        className="
                          relative
                          flex h-5 w-5
                          shrink-0

                          items-center
                          justify-center

                          text-[#0B253B]
                        "
                      >
                        {/* Horizontal Line */}

                        <span
                          className="
                            absolute
                            h-[1.5px]
                            w-[13px]

                            rounded-full
                            bg-current
                          "
                        />

                        {/* Vertical Line */}

                        <span
                          className={`
                            absolute
                            h-[13px]
                            w-[1.5px]

                            rounded-full
                            bg-current

                            transition-transform
                            duration-300
                            ease-in-out

                            motion-reduce:transition-none

                            ${
                              isOpen
                                ? "scale-y-0"
                                : "scale-y-100"
                            }
                          `}
                        />
                      </span>
                    </button>
                  </h3>

                  {/* ========================================
                      SMOOTH EXPANDING FAQ ANSWER
                  ======================================== */}

                  <div
                    id={`faq-answer-${index}`}
                    role="region"
                    aria-labelledby={`faq-question-${index}`}
                    aria-hidden={!isOpen}
                    className={`
                      grid

                      transition-[grid-template-rows,opacity]
                      duration-500
                      ease-in-out

                      motion-reduce:transition-none

                      ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }
                    `}
                  >
                    <div
                      className="
                        min-h-0
                        overflow-hidden
                      "
                    >
                      {/* Answer Content */}

                      <div
                        className="
                          pb-5
                          md:pb-6

                          pr-5
                          lg:pr-10
                        "
                      >
                        <p
                          className="
                            text-[14px]
                            sm:text-[15px]
                            lg:text-[16px]

                            leading-[1.85]
                            text-[#555555]
                          "
                        >
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ========================================
   SECTION 07 - FINAL SCHEDULE CTA
======================================== */

function TreatmentScheduleCTA({ draft, mode }: { draft?: Sections["final_cta"]; mode: TreatmentMode }) {
  return (
    <section
      id="treatment-schedule"
      className="
        relative w-full
        bg-white

        py-12
        md:py-16
        lg:py-20
      "
    >
      {/* Main Container */}

      <div
        className="
          mx-auto w-full
          max-w-[1440px]

          px-5
          sm:px-8
          md:px-12
          lg:px-16
          xl:px-20
        "
      >
        {/* Center Aligned Content */}

        <div
          className="
            mx-auto
            max-w-[800px]
            text-center
          "
        >
          {/* Section Heading */}

          <h2
            className={`
              font-serif
              font-bold
              ${draft ? "whitespace-pre-wrap break-words" : "uppercase"}

              text-[#0B253B]

              text-[24px]
              sm:text-[26px]
              md:text-[28px]
              lg:text-[30px]

              leading-[1.35]
              tracking-[-0.01em]
            `}
          >
            {draft ? draft.heading : "Schedule Your Consultation"}
          </h2>

          {/* Introductory Paragraph */}

          {!draft && (
          <p
            className="
              mt-5

              text-[14px]
              sm:text-[15px]
              lg:text-[16px]

              leading-[1.8]
              text-[#333333]
            "
          >
            Have questions about this treatment?
          </p>
          )}

          {/* Main Description */}

          <p
            className="
              mx-auto mt-4
              max-w-[680px]
              whitespace-pre-wrap break-words

              text-[14px]
              sm:text-[15px]
              lg:text-[16px]

              leading-[1.8]
              text-[#333333]
            "
          >
            {draft ? draft.description : "Contact Avail Aesthetics MD for further information."}
          </p>

          {/* Treatment Disclaimer */}

          {!draft && <div
            className="
              mx-auto mt-6
              max-w-[680px]
            "
          >
            <p
              className="
                italic

                text-[13px]
                sm:text-[14px]
                lg:text-[15px]

                leading-[1.8]
                text-[#555555]
              "
            >
              Treatment information is provided for
              educational purposes. Suitability,
              safety and regulatory information
              should be reviewed by a qualified
              healthcare professional.
            </p>
          </div>}

          <TreatmentCTA
              mode={mode}
              wrapperClassName="mt-7 flex justify-center"
              show={draft?.show_cta}
              label={draft ? draft.button_label : "Click Here"}
              destination={draft?.button_destination}
              className="
                inline-flex
                min-h-[46px]

                items-center
                justify-center

                rounded-full
                border border-[#0B253B]

                bg-transparent
                px-8 py-3

                text-[14px]
                md:text-[15px]

                font-medium
                text-[#0B253B]

                transition-colors
                duration-300

                [&:not(:disabled)]:hover:bg-[#0B253B]
                [&:not(:disabled)]:hover:text-white

                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-[#79B8B9]

                motion-reduce:transition-none
              "
          />
        </div>
      </div>
    </section>
  );
}
/* ========================================
   MAIN TREATMENT PREVIEW PAGE
======================================== */

type TreatmentTemplateProps =
  | { mode: "published"; content: PublishedTreatmentContent; header: ReactNode; footer: ReactNode }
  | { mode: "draft"; content: TreatmentContent }
  | { mode: "static"; content?: never };

export default function TreatmentTemplate(props: TreatmentTemplateProps) {
  const { content, mode } = props;
  const sections = props.mode === "published" ? props.content.sections
    : props.mode === "draft" ? normalizeTreatment(props.content).sections : undefined;
  return <>
    {props.mode === "published" ? props.header : <SiteHeader />}
    <main className="bg-white">
      {(!sections || sections.hero?.enabled) && <TreatmentHero mode={mode} draft={sections?.hero} name={content?.name} />}
      {(!sections || sections.overview?.enabled) && <TreatmentOverview mode={mode} draft={sections?.overview} />}
      {(!sections || (sections.accordion?.enabled && sections.accordion.items.length === 4)) && <TreatmentAccordion mode={mode} draft={sections?.accordion} />}
      {mode === "draft" && sections?.accordion?.enabled && sections.accordion.items.length > 4 &&
        <p role="status" className="mx-auto max-w-4xl bg-amber-50 p-4 text-sm text-[#0B253B]">Resolve the extra saved accordion panels in the editor to preview this section.</p>}
      {(!sections || sections.details?.enabled) && <TreatmentDetails mode={mode} draft={sections?.details} />}
      {(!sections || sections.getting_started?.enabled) && <TreatmentEnquiry mode={mode} draft={sections?.getting_started} />}
      {(!sections || sections.faq?.enabled) && <TreatmentFAQ draft={sections?.faq} />}
      {(!sections || sections.final_cta?.enabled) && <TreatmentScheduleCTA mode={mode} draft={sections?.final_cta} />}
      {props.mode === "published" ? props.footer : <SiteFooter />}
    </main>
  </>;
}
