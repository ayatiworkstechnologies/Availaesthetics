
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import type {
  MembershipHeroContent,
  MembershipPlansContent,
  MembershipHowItWorksContent,
  MembershipFaqContent,
} from "@/lib/cms/membership-types";

// ==========================================
// IMAGE PATHS
// ==========================================

const HERO_DESKTOP =
  "/avail/membership/membership-hero.jpg";

const HERO_MOBILE =
  "/avail/membership/membership-hero-mobile.jpg";

const HOW_DESKTOP =
  "/avail/membership/how-it-works.jpg";

const HOW_MOBILE =
  "/avail/membership/how-it-works-mobile.jpg";

// ==========================================
// TYPES
// ==========================================

type MembershipPlan = {
  id: string;
  name: string;
  subtitle: string;
  price: string;
  benefits: string[];
  ctaHref: string | null;
  ctaLabel?: string;
};

type MembershipStep = {
  number: string;
  title: string;
  description: string;
};

type MembershipFaqItem = {
  id: string;
  question: string;
  answer: string;
};

// ==========================================
// DEFAULT MEMBERSHIP PLANS
// ==========================================

const membershipPlans: MembershipPlan[] = [
  {
    id: "grand-opening",
    name: "Grand Opening",
    subtitle: "Confidence Starts Here",
    price: "$249",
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
    subtitle: "Proactive Aging, Beautifully Managed",
    price: "$449",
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
    ctaHref: null,
    benefits: [
      "Advanced treatment for one targeted facial concern",
      "Customized facial assessment",
      "Natural-looking wrinkle reduction",
      "Priority concierge scheduling",
      "Exclusive member savings and benefits",
    ],
  },
];

// ==========================================
// DEFAULT HOW IT WORKS
// ==========================================

const howSteps: MembershipStep[] = [
  {
    number: "01.",
    title: "Join The Membership",
    description:
      "Enroll in your AesthetIX membership and schedule your complimentary consultation.",
  },
  {
    number: "02.",
    title: "Receive Your Personalized Plan",
    description:
      "Following your consultation, we create a customized annual treatment plan tailored to your skin's needs.",
  },
  {
    number: "03.",
    title: "Follow Your Treatment Plan",
    description:
      "Your plan combines advanced in-clinic treatments, medical-grade skincare, and expert guidance.",
  },
  {
    number: "04.",
    title: "Maintain & Evolve Your Results",
    description:
      "With ongoing assessments and regular treatments, your plan evolves as your skin changes.",
  },
];

// ==========================================
// DEFAULT MEMBERSHIP FAQ
// ==========================================

const membershipFaqs: MembershipFaqItem[] = [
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
];

// ==========================================
// MOBILE CAROUSEL HELPERS
// ==========================================

function scrollToSlide(
  track: HTMLDivElement | null,
  index: number,
  immediate = false,
) {
  if (!track) return;

  const slide = track.children.item(index);

  if (!(slide instanceof HTMLElement)) {
    return;
  }

  const left =
    slide.offsetLeft -
    (track.clientWidth - slide.clientWidth) / 2;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  track.scrollTo({
    left,
    behavior:
      immediate || reducedMotion
        ? "auto"
        : "smooth",
  });
}

function getCurrentSlide(
  track: HTMLDivElement,
): number {
  const viewportCenter =
    track.scrollLeft + track.clientWidth / 2;

  const slides = Array.from(
    track.children,
  ).filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement,
  );

  let closestIndex = 0;
  let closestDistance = Infinity;

  slides.forEach((slide, index) => {
    const slideCenter =
      slide.offsetLeft + slide.clientWidth / 2;

    const distance = Math.abs(
      viewportCenter - slideCenter,
    );

    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  return closestIndex;
}

// ==========================================
// SECTION 1 — MEMBERSHIP HERO
// ==========================================

export function MembershipHero({
  content,
}: {
  content?: MembershipHeroContent;
}) {
  const heading =
    content?.heading ??
    "Exclusive Member Benefits";

  const desktopImage =
    content?.desktopImageSrc ||
    HERO_DESKTOP;

  const mobileImage =
    content?.mobileImageSrc || content?.desktopImageSrc ||
    HERO_MOBILE;

  return (
    <section
      aria-labelledby="membership-hero-heading"
      className="
        relative isolate
        flex h-[300px] items-center
        overflow-hidden
        bg-[#998674]
        sm:h-[360px]
        lg:h-[420px]
      "
    >
      {/* DESKTOP HERO IMAGE */}
      <div
        aria-hidden="true"
        className="
          absolute inset-0
          hidden bg-cover bg-center
          md:block
        "
        style={{
          backgroundImage:
            `url("${desktopImage}")`,
        }}
      />

      {/* MOBILE HERO IMAGE */}
      <div
        aria-hidden="true"
        className="
          absolute inset-0
          bg-cover
          bg-[position:70%_center]
          md:hidden
        "
        style={{
          backgroundImage:
            `url("${mobileImage}"), url("${desktopImage}")`,
        }}
      />

      {/* IMAGE OVERLAY */}
      <div
        aria-hidden="true"
        className="
          absolute inset-0
          bg-gradient-to-r
          from-[#66523B]/65
          via-[#66523B]/20
          to-transparent
        "
      />

      {/* CMS HERO HEADING */}
      <div
        className="
          relative z-10
          mx-auto w-full
          max-w-[1440px]
          px-6 sm:px-10
          lg:px-20
        "
      >
        <h1
          id="membership-hero-heading"
          className="
            max-w-[430px]
            font-serif font-normal
            text-[33px] leading-[1.06]
            tracking-[-0.025em]
            text-white
            sm:text-[42px]
            lg:text-[50px]
          "
        >
          {heading === "Exclusive Member Benefits" ? (
            <>
              Exclusive Member
              <span className="block">
                Benefits
              </span>
            </>
          ) : (
            <span className="whitespace-pre-line">
              {heading}
            </span>
          )}
        </h1>
      </div>
    </section>
  );
}

// ==========================================
// SECTION 2 — MEMBERSHIP PLANS
// ==========================================

export function MembershipPlans({
  content,
}: {
  content?: MembershipPlansContent;
}) {
  const plans: MembershipPlan[] =
    content?.items ?? membershipPlans;

  const heading =
    content?.heading ??
    "AesthetIX Membership";

  const featuredIndex = Math.max(
    0,
    plans.findIndex(
      (plan) =>
        plan.id ===
        (content?.featuredPlanId ?? "longevity"),
    ),
  );

  const trackRef = useRef<HTMLDivElement>(null);

  const [activeSlide, setActiveSlide] =
    useState(0);

  const [hoveredCard, setHoveredCard] =
    useState<number | null>(null);

  function selectSlide(index: number) {
    const nextIndex = Math.max(
      0,
      Math.min(
        plans.length - 1,
        index,
      ),
    );

    setActiveSlide(nextIndex);

    scrollToSlide(
      trackRef.current,
      nextIndex,
    );
  }

  return (
    <section
      aria-labelledby="membership-plans-heading"
      className="
        w-full overflow-hidden
        bg-white
        px-4 pb-16 pt-12
        sm:px-8 sm:pb-20
        lg:pb-24 lg:pt-16
      "
    >
      <div className="mx-auto max-w-[1480px]">
        <h2
          id="membership-plans-heading"
          className="
            mb-10 text-center
            font-serif text-[32px]
            font-normal leading-tight
            text-[#0B253B]
            sm:text-[38px]
            lg:mb-12 lg:text-[44px]
          "
        >
          {heading}
        </h2>

        {/* MOBILE CAROUSEL / DESKTOP GRID */}
        <div
          ref={trackRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Membership pricing plans"
          tabIndex={0}
          onScroll={(event) => {
            if (
              window.matchMedia(
                "(max-width: 1023px)",
              ).matches
            ) {
              setActiveSlide(
                getCurrentSlide(
                  event.currentTarget,
                ),
              );
            }
          }}
          onKeyDown={(event) => {
            if (
              !window.matchMedia(
                "(max-width: 1023px)",
              ).matches
            ) {
              return;
            }

            if (event.key === "ArrowRight") {
              event.preventDefault();
              selectSlide(activeSlide + 1);
            }

            if (event.key === "ArrowLeft") {
              event.preventDefault();
              selectSlide(activeSlide - 1);
            }
          }}
          className="
            relative flex
            snap-x snap-mandatory
            gap-4 overflow-x-auto
            px-[7vw] pb-6

            [scrollbar-width:none]
            [&::-webkit-scrollbar]:hidden

            lg:mx-auto
            lg:grid lg:max-w-[1400px]
            lg:grid-cols-3
            lg:items-stretch
            lg:gap-6
            lg:overflow-visible
            lg:px-0
            lg:pt-7
            lg:pb-10
          "
        >
          {plans.map((plan, index) => {
            const mobileHighlighted =
              activeSlide === index;

            const desktopHighlighted =
              (hoveredCard ?? featuredIndex) ===
              index;

            const isHovered =
              hoveredCard === index;

            const ctaLabel =
              plan.ctaLabel?.trim() ||
              "Get Started";

            return (
              <div
                key={plan.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${plans.length}: ${plan.name}`}
                onPointerEnter={(event) => {
                  if (
                    event.pointerType === "mouse" &&
                    window.matchMedia(
                      "(min-width: 1024px)",
                    ).matches
                  ) {
                    setHoveredCard(index);
                  }
                }}
                onPointerLeave={() => {
                  setHoveredCard(null);
                }}
                className="
                  relative
                  w-[86vw] max-w-[460px]
                  shrink-0 snap-center

                  sm:w-[57vw]

                  lg:min-w-0
                  lg:w-auto
                  lg:max-w-none
                "
              >
                {/* KEEP ANIMATION ON INNER CARD */}
                <article
                  className={`
                    relative flex
                    h-full min-h-[480px]
                    flex-col
                    rounded-[5px]
                    border

                    px-6 pb-8 pt-8

                    sm:min-h-[490px]

                    lg:min-h-[510px]
                    lg:px-9

                    ${
                      mobileHighlighted
                        ? "bg-[#EAF3FF] border-[#DCE9F8]"
                        : "bg-white border-[#EEEEEE]"
                    }

                    ${
                      desktopHighlighted
                        ? "lg:bg-[#EAF3FF] lg:border-[#DCE9F8]"
                        : "lg:bg-white lg:border-[#EEEEEE]"
                    }
                  `}
                  style={{
                    transform: isHovered
                      ? "translate3d(0, -24px, 0)"
                      : "translate3d(0, 0, 0)",

                    transition:
                      "transform 1400ms cubic-bezier(0.22, 1, 0.36, 1), " +
                      "box-shadow 1400ms cubic-bezier(0.22, 1, 0.36, 1), " +
                      "background-color 1000ms ease-in-out, " +
                      "border-color 1000ms ease-in-out",

                    boxShadow: isHovered
                      ? "0 28px 55px rgba(11, 37, 59, 0.18)"
                      : "0 6px 24px rgba(11, 37, 59, 0.07)",

                    willChange: "transform",
                  }}
                >
                  {/* PLAN NAME */}
                  <h3
                    className="
                      font-serif
                      text-[25px]
                      font-normal
                      leading-tight
                      text-[#0B253B]
                      lg:text-[28px]
                    "
                  >
                    {plan.name}
                  </h3>

                  {/* SUBTITLE */}
                  <p
                    className="
                      mt-1 min-h-[36px]
                      text-[12px]
                      leading-5
                      text-[#87909B]
                    "
                  >
                    {plan.subtitle}
                  </p>

                  {/* CMS PRICE */}
                  <p
                    className="
                      mt-5 font-sans
                      text-[43px]
                      font-normal
                      leading-none
                      tracking-tight
                      text-[#0B253B]
                      lg:text-[48px]
                    "
                  >
                    {plan.price}
                  </p>

                  {/* CMS BENEFITS */}
                  <ul className="mt-8 flex-1 space-y-4">
                    {plan.benefits.map(
                      (benefit, benefitIndex) => (
                        <li
                          key={`${plan.id}-benefit-${benefitIndex}`}
                          className="
                            text-[14px]
                            leading-[1.65]
                            text-[#646C75]
                          "
                        >
                          {benefit}
                        </li>
                      ),
                    )}
                  </ul>

                  {/* BOOKING CTA */}
                  <div className="mt-9 flex justify-center">
                    {plan.ctaHref ? (
                      <Link
                        href={plan.ctaHref}
                        className={`
                          inline-flex
                          min-h-11
                          min-w-[140px]
                          items-center
                          justify-center
                          rounded-full

                          border
                          border-[#0B253B]

                          px-6
                          text-[13px]
                          font-medium

                          transition-[background-color,color,box-shadow]
                          duration-[1000ms]
                          ease-in-out

                          focus-visible:outline-2
                          focus-visible:outline-offset-2

                          ${
                            mobileHighlighted
                              ? "bg-[#0B253B] text-white"
                              : "bg-white text-[#0B253B]"
                          }

                          ${
                            desktopHighlighted
                              ? "lg:bg-[#0B253B] lg:text-white"
                              : "lg:bg-white lg:text-[#0B253B]"
                          }
                        `}
                      >
                        {ctaLabel}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Membership enrolment URL is not configured"
                        className={`
                          inline-flex
                          min-h-11
                          min-w-[140px]
                          cursor-not-allowed
                          items-center
                          justify-center
                          rounded-full

                          border
                          border-[#0B253B]

                          px-6
                          text-[13px]
                          font-medium

                          transition-[background-color,color]
                          duration-[1000ms]
                          ease-in-out

                          ${
                            mobileHighlighted
                              ? "bg-[#0B253B] text-white"
                              : "bg-white text-[#0B253B]"
                          }

                          ${
                            desktopHighlighted
                              ? "lg:bg-[#0B253B] lg:text-white"
                              : "lg:bg-white lg:text-[#0B253B]"
                          }
                        `}
                      >
                        {ctaLabel}
                      </button>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        {/* MOBILE PAGINATION */}
        <div
          className="
            mt-3 flex
            items-center
            justify-center
            gap-3
            lg:hidden
          "
          aria-label={`Membership plan ${activeSlide + 1} of ${plans.length}`}
        >
          {plans.map((plan, index) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => selectSlide(index)}
              aria-label={`View ${plan.name} membership`}
              aria-current={
                activeSlide === index
                  ? "true"
                  : undefined
              }
              className="
                flex h-9 min-w-9
                items-center
                justify-center
                rounded-full
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-[#0B253B]
              "
            >
              <span
                className={`
                  block h-2
                  rounded-full
                  transition-all
                  duration-500

                  ${
                    activeSlide === index
                      ? "w-7 bg-[#0B253B]"
                      : "w-2 bg-[#C8D2DB]"
                  }
                `}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==========================================
// SECTION 3 — HOW IT WORKS
// ==========================================

export function MembershipHowItWorks({
  content,
}: {
  content?: MembershipHowItWorksContent;
}) {
  const heading =
    content?.heading ?? "How It Works";

  const desktopImage =
    content?.desktopImageSrc || HOW_DESKTOP;

  const mobileImage =
    content?.mobileImageSrc || content?.desktopImageSrc || HOW_MOBILE;

  const steps: MembershipStep[] =
    content?.steps.map((step, index) => ({
      number:
        `${String(index + 1).padStart(2, "0")}.`,
      title: step.title,
      description: step.description,
    })) ?? howSteps;

  const trackRef = useRef<HTMLDivElement>(null);

  // Original mobile default: Step 02
  const [activeStep, setActiveStep] =
    useState(1);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (
        window.matchMedia(
          "(max-width: 1023px)",
        ).matches
      ) {
        scrollToSlide(
          trackRef.current,
          1,
          true,
        );
      }
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  function selectStep(index: number) {
    const nextIndex = Math.max(
      0,
      Math.min(steps.length - 1, index),
    );

    setActiveStep(nextIndex);

    scrollToSlide(
      trackRef.current,
      nextIndex,
    );
  }

  return (
    <section
      aria-labelledby="membership-how-heading"
      className="
        relative isolate
        w-full overflow-hidden
        bg-[#3C444B]
        text-white
      "
    >
      {/* DESKTOP BACKGROUND */}
      <div
        aria-hidden="true"
        className="
          absolute inset-0
          hidden bg-cover
          bg-center
          lg:block
        "
        style={{
          backgroundImage:
            `url("${desktopImage}")`,
        }}
      />

      {/* MOBILE BACKGROUND */}
      <div
        aria-hidden="true"
        className="
          absolute inset-0
          bg-cover
          bg-[position:center_center]
          lg:hidden
        "
        style={{
          backgroundImage:
            `url("${mobileImage}"), url("${desktopImage}")`,
        }}
      />

      {/* DESKTOP IMAGE CONTRAST */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute inset-0
          hidden
          lg:block
          lg:bg-gradient-to-r
          lg:from-[#35404A]/75
          lg:via-[#35404A]/30
          lg:to-[#263039]/10
        "
      />

      <div className="relative z-10 mx-auto max-w-[1880px]">

        {/* CMS SECTION HEADING */}
        <h2
          id="membership-how-heading"
          className="
            relative z-30
            px-4 pb-2 pt-6
            text-center font-serif
            text-[33px] font-normal
            leading-tight text-white

            sm:text-[38px]

            lg:pointer-events-none
            lg:absolute
            lg:inset-x-0
            lg:top-8
            lg:p-0
            lg:text-[47px]
          "
          style={{
            textShadow:
              "0 2px 10px rgba(0,0,0,0.35)",
          }}
        >
          {heading}
        </h2>

        {/* MOBILE SLIDER / DESKTOP GRID */}
        <div
          ref={trackRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="How membership works"
          tabIndex={0}

          onScroll={(event) => {
            if (
              window.matchMedia(
                "(max-width: 1023px)",
              ).matches
            ) {
              setActiveStep(
                getCurrentSlide(
                  event.currentTarget,
                ),
              );
            }
          }}

          onKeyDown={(event) => {
            if (
              !window.matchMedia(
                "(max-width: 1023px)",
              ).matches
            ) {
              return;
            }

            if (event.key === "ArrowRight") {
              event.preventDefault();
              selectStep(activeStep + 1);
            }

            if (event.key === "ArrowLeft") {
              event.preventDefault();
              selectStep(activeStep - 1);
            }
          }}

          className="
            relative flex
            snap-x snap-mandatory
            gap-4 overflow-x-auto
            px-[8vw] pb-0
            [scrollbar-width:none]
            [&::-webkit-scrollbar]:hidden

            sm:px-[19vw]

            lg:grid
            lg:grid-cols-4
            lg:gap-0
            lg:overflow-visible
            lg:px-0
          "
        >
          {steps.map((step, index) => (
            <article
              key={step.number}
              role="group"
              aria-roledescription="slide"
              aria-label={`Step ${index + 1} of ${steps.length}`}

              className="
                group relative
                flex min-h-[290px]
                w-[84vw] shrink-0
                snap-center
                flex-col items-center
                justify-center
                px-5 py-5
                text-center

                sm:min-h-[320px]
                sm:w-[62vw]

                lg:min-h-[455px]
                lg:w-auto
                lg:justify-start
                lg:px-5
                lg:pb-12
                lg:pt-[155px]
              "
            >
              {/* DESKTOP HOVER PANEL */}
              <div
                aria-hidden="true"
                className={`
                  pointer-events-none
                  absolute inset-0 z-0
                  bg-transparent

                  transition-colors
                  duration-500 ease-out
                  motion-reduce:transition-none

                  ${
                    index === 0
                      ? "lg:bg-[#354049]/85"
                      : "lg:bg-transparent"
                  }

                  lg:group-hover:bg-[#119ED2]/95
                `}
              />

              {/* DESKTOP CONNECTING LINE */}
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="
                    pointer-events-none
                    absolute z-20
                    hidden h-px
                    bg-white/65
                    lg:block
                  "
                  style={{
                    top: "179px",
                    left: "calc(50% + 37px)",
                    width: "calc(100% - 74px)",
                  }}
                />
              )}

              {/* STEP CONTENT */}
              <div
                className="
                  relative z-10
                  flex w-full
                  flex-col items-center

                  transition-transform
                  duration-300 ease-out

                  lg:motion-safe:group-hover:-translate-y-2
                  motion-reduce:transition-none
                "
                style={{
                  textShadow:
                    "0 2px 10px rgba(0,0,0,0.35)",
                }}
              >
                {/* NUMBER */}
                <div
                  className="
                    flex h-10
                    items-center
                    justify-center
                  "
                >
                  <span
                    className="
                      font-serif
                      text-[31px]
                      font-semibold
                      leading-none
                      text-white
                    "
                  >
                    {step.number}
                  </span>
                </div>

                {/* TITLE */}
                <h3
                  className="
                    mt-4
                    max-w-[300px]
                    font-serif
                    text-[25px]
                    font-normal
                    leading-[1.2]
                    text-white

                    lg:mt-7
                    lg:text-[27px]
                  "
                >
                  {step.title}
                </h3>

                {/* DESCRIPTION */}
                <p
                  className="
                    mt-4 max-w-[300px]
                    text-[13px]
                    leading-[1.7]
                    text-white

                    sm:text-[14px]
                    lg:mt-5
                  "
                >
                  {step.description}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* MOBILE PAGINATION */}
        <div
          className="
            relative z-20
            flex items-center
            justify-center
            gap-2
            pb-5 pt-1
            lg:hidden
          "
          aria-label={`Step ${activeStep + 1} of ${steps.length}`}
        >
          {steps.map((step, index) => (
            <button
              key={step.number}
              type="button"
              onClick={() => selectStep(index)}
              aria-label={`Show step ${index + 1}: ${step.title}`}
              aria-current={
                activeStep === index
                  ? "step"
                  : undefined
              }
              className="
                flex h-9 min-w-9
                items-center
                justify-center
                rounded-full
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-white
              "
            >
              <span
                className={`
                  block h-2
                  rounded-full
                  transition-all
                  duration-300
                  motion-reduce:transition-none

                  ${
                    activeStep === index
                      ? "w-7 bg-white"
                      : "w-2 bg-white/50"
                  }
                `}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==========================================
// ACCORDION ICON
// ==========================================

function AccordionIcon({
  isOpen,
}: {
  isOpen: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`
        h-5 w-5 shrink-0
        transition-transform
        duration-300 ease-out
        motion-reduce:transition-none

        ${
          isOpen
            ? "rotate-45"
            : "rotate-0"
        }
      `}
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

// ==========================================
// SECTION 4 — MEMBERSHIP FAQ
// ==========================================

export function MembershipFaq({
  content,
}: {
  content?: MembershipFaqContent;
}) {
  const heading =
    content?.heading ??
    "Frequently Asked Questions";

  const faqs: MembershipFaqItem[] =
    content?.items ?? membershipFaqs;

  const [openFaqId, setOpenFaqId] =
    useState<string | null>(null);

  function toggleFaq(id: string) {
    setOpenFaqId((current) =>
      current === id ? null : id,
    );
  }

  return (
    <section
      id="membership-frequently-asked-questions"
      aria-labelledby="membership-faq-heading"
      className="
        w-full bg-white
        pb-14 pt-12
        sm:pb-16 sm:pt-14
        lg:pb-20 lg:pt-16
      "
    >
      <div
        className="
          mx-auto w-full
          max-w-[1700px]
          px-4 sm:px-6
          lg:px-28
        "
      >
        {/* CMS FAQ HEADING */}
        <h2
          id="membership-faq-heading"
          className="
            mb-10 text-center
            font-serif
            text-[clamp(1.85rem,3vw,3rem)]
            font-normal leading-tight
            tracking-[-0.025em]
            text-[#0B253B]
            sm:mb-12 lg:mb-14
          "
        >
          {heading}
        </h2>

        {/* CMS FAQ ITEMS */}
        <div className="w-full">
          {faqs.map((faq, index) => {
            const isOpen =
              openFaqId === faq.id;

            const questionId =
              `membership-faq-question-${faq.id}`;

            const answerId =
              `membership-faq-answer-${faq.id}`;

            return (
              <div
                key={faq.id}
                className="
                  border-b
                  border-[#D7D9DC]
                "
              >
                <h3 className="m-0">
                  <button
                    id={questionId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() =>
                      toggleFaq(faq.id)
                    }
                    className={`
                      group flex w-full
                      min-h-[68px]
                      cursor-pointer
                      items-center
                      justify-between
                      gap-5 px-3 py-5
                      text-left

                      transition-colors
                      duration-300 ease-out
                      hover:bg-[#F4F5F6]

                      focus-visible:outline-2
                      focus-visible:outline-offset-[-2px]
                      focus-visible:outline-[#0B253B]

                      sm:min-h-[80px]
                      sm:px-4
                      lg:min-h-[86px]

                      motion-reduce:transition-none

                      ${
                        isOpen
                          ? "text-[#0B253B]"
                          : "text-[#535E70]"
                      }
                    `}
                  >
                    {/* NUMBER + QUESTION */}
                    <span
                      className="
                        flex min-w-0
                        items-start gap-2.5
                        font-sans
                        text-[14px] font-normal
                        leading-[1.6]
                        tracking-[-0.01em]

                        transition-colors
                        duration-300
                        group-hover:text-[#0B253B]

                        sm:gap-3
                        sm:text-[16px]
                        lg:text-[18px]
                      "
                    >
                      <span className="shrink-0">
                        {index + 1}.
                      </span>

                      <span>
                        {faq.question}
                      </span>
                    </span>

                    {/* PLUS / CLOSE */}
                    <span
                      className="
                        flex h-8 w-8
                        shrink-0 items-center
                        justify-center rounded-full
                        text-[#0B253B]

                        transition-colors
                        duration-300
                        group-hover:bg-[#0B253B]/5

                        sm:h-9 sm:w-9
                      "
                    >
                      <AccordionIcon
                        isOpen={isOpen}
                      />
                    </span>
                  </button>
                </h3>

                {/* ANSWER ANIMATION */}
                <div
                  id={answerId}
                  role="region"
                  aria-labelledby={questionId}
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                  className={`
                    grid
                    transition-[grid-template-rows,opacity]
                    duration-500
                    ease-[cubic-bezier(0.22,1,0.36,1)]
                    motion-reduce:transition-none

                    ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }
                  `}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div
                      className="
                        px-3 pb-7
                        sm:px-4 sm:pb-8
                      "
                    >
                      {faq.answer ? (
                        <p
                          className="
                            max-w-[1300px]
                            font-sans
                            text-[13px]
                            font-normal
                            leading-[1.8]
                            text-[#657184]

                            sm:text-[15px]
                            lg:text-[16px]
                          "
                        >
                          {faq.answer}
                        </p>
                      ) : (
                        <p
                          className="
                            text-[13px] italic
                            leading-[1.8]
                            text-[#8B939E]
                            sm:text-sm
                          "
                        >
                          Answer pending client approval.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
