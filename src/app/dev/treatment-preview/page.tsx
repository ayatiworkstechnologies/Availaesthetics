"use client";

import { useState } from "react";
import SiteHeader from "@/components/website/layout/SiteHeader";
import SiteFooter from "@/components/website/layout/SiteFooter";

/* ========================================
   ACCORDION DATA
======================================== */

type AccordionItem = {
  id: number;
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

function PreviewCTA() {
  return (
    <button
      type="button"
      disabled
      className="
        inline-flex min-h-[44px]
        items-center justify-center
        rounded-full
        bg-[#0B253B]
        px-7 py-3
        text-[14px]
        font-medium text-white
        lg:text-[15px]
      "
    >
      Book Your Consultation
    </button>
  );
}

/* ========================================
   SECTION 01 - HERO BANNER
======================================== */

function TreatmentHero() {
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
          srcSet="/avail/treatments/preview/hero-mobile.jpg"
        />

        <img
          src="/avail/treatments/preview/hero-desktop.jpg"
          alt="Avail Aesthetics treatment room"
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
            Treatment Information
            <br className="hidden lg:block" />
            {" "}at Avail Aesthetics MD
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
            Learn more about our clinic and explore
            treatment information.
          </p>

          <div className="mt-5">
            <PreviewCTA />
          </div>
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
          EXOSOMES
        </span>
      </div>
    </section>
  );
}

/* ========================================
   SECTION 02 - TREATMENT OVERVIEW
======================================== */

function TreatmentOverview() {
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
                  src="/avail/treatments/preview/treatment-overview.jpg"
                  alt="Treatment overview"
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
                Treatment Overview
              </h2>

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
            </div>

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

            {/* Preview CTA */}

            <div className="pt-2">
              <PreviewCTA />
            </div>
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
  onClose,
}: {
  item: AccordionItem;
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
        {item.title}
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
          <span>{item.title}</span>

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

      <div className="mt-7 pb-3">
        <PreviewCTA />
      </div>
    </div>
  );
}

/* ========================================
   SECTION 03 - INTERACTIVE ACCORDION
======================================== */

function TreatmentAccordion() {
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
            src="/avail/treatments/preview/accordion-bg.jpg"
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
            {accordionItems.map((item, index) => {
              const isActive =
                activePanel === item.id;

              const flexValue =
                activePanel === null
                  ? 1
                  : isActive
                    ? 4.2
                    : 1;

              const borderClass =
                index < accordionItems.length - 1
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

function TreatmentDetails() {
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
                Additional Treatment Information
              </h2>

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
            </div>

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

            {/* Preview CTA */}

            <div className="pt-2">
              <PreviewCTA />
            </div>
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
                  src="/avail/treatments/preview/treatment-details.jpg"
                  alt="Additional treatment information"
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

function TreatmentEnquiry() {
  const steps = [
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

  const inputClass = `
    block w-full min-w-0
    rounded-none
    border-0 border-b
    border-[#D8D8D8]
    bg-transparent

    px-0
    py-[18px]

    text-[14px]
    sm:text-[15px]
    lg:text-[16px]

    leading-[1.6]
    text-[#0B253B]
    placeholder:text-[#777777]

    outline-none
    focus:border-[#79B8B9]

    transition-colors
    duration-300
  `;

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
              Getting Started
              <br className="hidden lg:block" />
              {" "}Is Easy
            </h2>

            {/* Steps */}

            <div
              className="
                space-y-7
                md:space-y-8
                lg:space-y-9
              "
            >
              {steps.map((step) => (
                <div key={step.title}>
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

          <div
            className="
              relative w-full min-w-0

              rounded-[20px]
              bg-[#FAF7F4]

              px-5 py-8
              sm:px-8 sm:py-10
              md:px-10
              lg:px-9 lg:py-10
              xl:px-10 xl:py-12
            "
          >
            {/* Form Heading */}

            <h2
              className="
                font-serif
                font-bold
                text-[#0B253B]

                text-[20px]
                sm:text-[20px]
                md:text-[22px]
                lg:text-[24px]

                leading-[1.5]
              "
            >
              Let&apos;s Talk About Your Goals Complimentary Gifts Await*
            </h2>

            {/* Form Description */}

            <p
              className="
                mt-4

                text-[14px]
                md:text-[15px]
                lg:text-[16px]

                leading-[1.6]
                text-[#333333]
              "
            >
              Please note that your information is saved on our server as you enter it.
            </p>

            {/* ========================================
                FORM FIELDS
            ======================================== */}

            <form
              autoComplete="off"
              onSubmit={(event) => event.preventDefault()}
              className="mt-2"
            >
              {/* Name */}

              <div>
                <label
                  htmlFor="enquiry-name"
                  className="sr-only"
                >
                  Your Name
                </label>

                <input
                  id="enquiry-name"
                  type="text"
                  name="name"
                  placeholder="Your Name (Required)"
                  required
                  className={inputClass}
                />
              </div>

              {/* Email */}

              <div>
                <label
                  htmlFor="enquiry-email"
                  className="sr-only"
                >
                  Email
                </label>

                <input
                  id="enquiry-email"
                  type="email"
                  name="email"
                  placeholder="Email (Required)"
                  required
                  className={inputClass}
                />
              </div>

              {/* Phone Number */}

              <div>
                <label
                  htmlFor="enquiry-phone"
                  className="sr-only"
                >
                  Phone Number
                </label>

                <input
                  id="enquiry-phone"
                  type="tel"
                  name="phone"
                  placeholder="Phone Number (Required)"
                  required
                  className={inputClass}
                />
              </div>

              {/* Enquiry Subject */}

              <div>
                <label
                  htmlFor="enquiry-subject"
                  className="sr-only"
                >
                  What Can We Help You With?
                </label>

                <input
                  id="enquiry-subject"
                  type="text"
                  name="subject"
                  placeholder="What Can We Help You With? (Required)"
                  required
                  className={inputClass}
                />
              </div>

              {/* Additional Message */}

              <div>
                <label
                  htmlFor="enquiry-message"
                  className="sr-only"
                >
                  Would You Like To Add Anything?
                </label>

                <textarea
                  id="enquiry-message"
                  name="message"
                  rows={2}
                  placeholder="Would You Like To Add Anything?"
                  className={
                    inputClass +
                    " min-h-[80px] resize-y"
                  }
                />
              </div>

              {/* Newsletter Checkbox */}

              <label
                className="
                  mt-4
                  flex items-start
                  gap-3
                  cursor-pointer
                "
              >
                <input
                  type="checkbox"
                  name="newsletter"
                  className="
                    mt-1
                    h-[19px]
                    w-[19px]
                    shrink-0

                    cursor-pointer
                    accent-[#0B253B]
                  "
                />

                <span
                  className="
                    text-[13px]
                    sm:text-[14px]
                    lg:text-[15px]

                    leading-[1.6]
                    text-[#777777]
                  "
                >
                  Yes, I would like to subscribe to the
                  Avail Aesthetics MD newsletter to receive
                  clinic news and updates.
                </span>
              </label>

              {/* Submit Button */}

              <div
                className="
                  mt-4
                  flex justify-center
                "
              >
                <button
                  type="submit"
                  disabled
                  className="
                    inline-flex
                    min-h-[50px]

                    items-center
                    justify-center

                    rounded-full
                    bg-[#0B253B]

                    px-7 py-3
                    sm:px-8

                    text-[16px]
                    md:text-[17px]
                    lg:text-[18px]

                    font-medium
                    text-white

                    transition-colors
                    duration-300
                  "
                >
                  Submit Form
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ========================================
   SECTION 06 - FREQUENTLY ASKED QUESTIONS
======================================== */

function TreatmentFAQ() {
  const [activeIndex, setActiveIndex] = useState<number | null>(
    null
  );

  const faqs = [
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
                Frequently
                <br className="hidden lg:block" />
                {" "}Asked
                <br className="hidden lg:block" />
                {" "}Questions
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
                  key={faq.question}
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

function TreatmentScheduleCTA() {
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
            className="
              font-serif
              font-bold
              uppercase

              text-[#0B253B]

              text-[24px]
              sm:text-[26px]
              md:text-[28px]
              lg:text-[30px]

              leading-[1.35]
              tracking-[-0.01em]
            "
          >
            Schedule Your Consultation
          </h2>

          {/* Introductory Paragraph */}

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

          {/* Main Description */}

          <p
            className="
              mx-auto mt-4
              max-w-[680px]

              text-[14px]
              sm:text-[15px]
              lg:text-[16px]

              leading-[1.8]
              text-[#333333]
            "
          >
            Contact Avail Aesthetics MD for further
            information.
          </p>

          {/* Treatment Disclaimer */}

          <div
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
          </div>

          {/* External Booking CTA - Preview Only */}

          <div
            className="
              mt-7
              flex justify-center
            "
          >
            <button
              type="button"
              disabled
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

                enabled:hover:bg-[#0B253B]
                enabled:hover:text-white

                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-[#79B8B9]

                motion-reduce:transition-none
              "
            >
              Click Here
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
/* ========================================
   MAIN TREATMENT PREVIEW PAGE
======================================== */

export default function TreatmentPreviewPage() {
  return (
    <>
      <SiteHeader />

      <main className="bg-white">

        {/* SECTION 01 - HERO BANNER */}

        <TreatmentHero />

        {/* SECTION 02 - TREATMENT OVERVIEW */}

        <TreatmentOverview />

        {/* SECTION 03 - INTERACTIVE ACCORDION */}

        <TreatmentAccordion />

        {/* SECTION 04 - TREATMENT DETAILS */}

        <TreatmentDetails />

        {/* SECTION 05 - GETTING STARTED & FORM */}

        <TreatmentEnquiry />

         {/* SECTION 06 - FAQ */}

        <TreatmentFAQ />

        {/* SECTION 07 - SCHEDULE CTA */}
        <TreatmentScheduleCTA />

        {/* Footer */}
        <SiteFooter />

      </main>
    </>
  );
}