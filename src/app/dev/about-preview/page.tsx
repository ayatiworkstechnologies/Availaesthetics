
import { notFound } from "next/navigation";
import Image from "next/image";

import SiteHeader from "@/components/website/layout/SiteHeader";
import SiteFooter from "@/components/website/layout/SiteFooter";

// =====================================
// KATY GOOGLE MAP CONFIGURATION
// =====================================

// Exact Google Maps iframe URL supplied by client.
const KATY_MAP_EMBED =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3300.4506693736485!2d-95.7816304!3d29.7843517!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x864126e5e1faaaab%3A0x5386ca7831204254!2s23659%20Katy%20Fwy%20Ste%20400%2C%20Katy%2C%20TX%2077494%2C%20USA!5e1!3m2!1sen!2sin!4v1796115986449!5m2!1sen!2sin";

const KATY_DIRECTIONS =
  "https://www.google.com/maps/search/?api=1&query=23659%20Katy%20Fwy%20Ste%20400%2C%20Katy%2C%20TX%2077494%2C%20USA";

// =====================================
// SECTION 1 — ABOUT HERO
// =====================================

function AboutHero() {
  return (
    <section
      aria-labelledby="about-hero-heading"
      className="
        relative isolate flex
        h-[290px] w-full items-center
        overflow-hidden bg-[#0B253B]
        sm:h-[370px]
        md:h-[430px]
        lg:h-[455px]
        xl:h-[500px]
      "
    >
      {/* CLINIC HERO IMAGE */}
      <Image
        src="/avail/about/about-hero.jpg"
        alt="Avail Aesthetics MD clinic reception"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* HERO OVERLAY */}
      <div
        aria-hidden="true"
        className="
          absolute inset-0
          bg-gradient-to-r
          from-[#0B253B]/40
          via-[#0B253B]/15
          to-transparent
        "
      />

      {/* HERO TITLE */}
      <div
        className="
          relative z-10
          mx-auto w-full max-w-[1700px]
          px-5 sm:px-8 lg:px-20 xl:px-28
        "
      >
        <h1
          id="about-hero-heading"
          className="
            font-serif font-normal
            leading-[1.1] text-white
            text-[clamp(2.7rem,4vw,3.5rem)]
            tracking-[-0.02em]
          "
        >
          About Us
        </h1>
      </div>
    </section>
  );
}

// =====================================
// SECTION 2 — OUR STORY
// =====================================

function OurStorySection() {
  return (
    <section
      aria-labelledby="our-story-heading"
      className="
        w-full bg-white
        py-14 sm:py-16
        lg:py-20 xl:py-24
      "
    >
      <div
        className="
          mx-auto w-full max-w-[1700px]
          px-5 sm:px-8 lg:px-20 xl:px-28
        "
      >
        {/* SECTION HEADING */}
        <h2
          id="our-story-heading"
          className="
            mb-9 text-center
            font-serif font-normal
            text-[#0B253B]
            text-[clamp(2rem,3.5vw,3.2rem)]
            leading-tight
            sm:mb-12 lg:mb-14
          "
        >
          Our Story
        </h2>

        {/* TWO COLUMN LAYOUT */}
        <div
          className="
            grid items-start gap-9
            md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.65fr)]
            md:gap-9
            lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)]
            lg:gap-12 xl:gap-14
          "
        >
          {/* STORY IMAGE */}
          <div
            className="
              relative h-[380px]
              overflow-hidden rounded-md
              bg-[#F3F3F1]
              sm:h-[480px]
              md:h-[540px]
              lg:h-[590px]
              xl:h-[650px]
            "
          >
            <Image
              src="/avail/about/our-story.jpg"
              alt="Medical aesthetics professional consulting with a patient"
              fill
              sizes="(max-width: 767px) 100vw, 35vw"
              className="object-cover object-center"
            />
          </div>

          {/* STORY CONTENT */}
          <div className="min-w-0">
            <h3
              className="
                max-w-[1050px]
                font-serif font-normal
                uppercase text-[#0B253B]
                text-[clamp(1.45rem,2.2vw,2.2rem)]
                leading-[1.4]
                tracking-[-0.012em]
              "
            >
              The Art of Scientific Medicine,
              Combined with Cosmetic Health
              &amp; Wellness
            </h3>

            <div
              className="
                mt-6 space-y-5
                font-sans text-[#535E70]
                text-[15px] leading-[1.85]
                sm:text-[17px]
                lg:mt-7 lg:space-y-6
                lg:text-[18px]
                xl:text-[20px]
              "
            >
              <p>
                Avail Aesthetics MD was founded on a
                simple belief: that aesthetic medicine
                should be as much about listening as
                it is about technique. Too often,
                patients feel rushed through
                cookie-cutter treatments that overlook
                what makes them unique. We wanted to
                build something different, a practice
                rooted in Katy that treats every
                person as an individual, not a
                checklist of concerns.
              </p>

              <p>
                What started as a commitment to
                combining medical precision with
                genuine, unhurried care has grown into
                a practice trusted by patients across
                the greater Houston area. Along the
                way, our focus has never wavered: to
                offer honest guidance, evidence-based
                treatments, and results that look like
                you, only more confident, more
                refreshed, more at ease in your
                own skin.
              </p>

              <p>
                Today, Avail Aesthetics MD continues
                to grow, but the philosophy that
                shaped us from day one remains the
                same: real relationships, real
                expertise, and real care behind
                every treatment we provide.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// =====================================
// SECTION 3 — OUR MISSION
// =====================================

function OurMissionSection() {
  return (
    <section
      aria-labelledby="our-mission-heading"
      className="
        w-full bg-white
        py-14 sm:py-16
        lg:py-20 xl:py-24
      "
    >
      <div
        className="
          mx-auto grid w-full max-w-[1700px]
          items-center gap-12
          px-5 sm:px-8
          md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]
          md:gap-10
          lg:gap-16 lg:px-20
          xl:gap-20 xl:px-28
        "
      >
        {/* MISSION CONTENT */}
        <div className="min-w-0">
          <h2
            id="our-mission-heading"
            className="
              font-serif font-normal
              uppercase text-[#0B253B]
              text-[clamp(1.75rem,2.5vw,2.6rem)]
              leading-tight
            "
          >
            Our Mission
          </h2>

          <div
            className="
              mt-7 space-y-6
              font-sans text-[#535E70]
              text-[15px] leading-[1.9]
              sm:text-[17px]
              lg:text-[19px]
              xl:text-[20px]
            "
          >
            <p>
              Our mission at Avail Aesthetics MD is
              to redefine what it means to age well.
              We combine evidence-based medical
              aesthetics with a deep understanding
              of each patient&apos;s unique anatomy
              and goals, delivering results that
              are subtle, natural, and undeniably
              effective.
            </p>

            <p>
              Every treatment plan is
              physician-developed and tailored to
              the individual because we believe
              great care starts with really knowing
              our patients, not just treating a
              concern. Serving Katy and the greater
              Houston area, we&apos;re proud to be
              a trusted partner in our
              patients&apos; long-term health
              and confidence.
            </p>
          </div>
        </div>

        {/* PHYSICIAN IMAGE */}
        <div
          className="
            relative mx-auto
            h-[420px] w-full max-w-[480px]
            sm:h-[510px]
            md:h-[460px]
            lg:h-[560px]
            xl:h-[625px]
          "
        >
          {/* NAVY PANEL */}
          <div
            aria-hidden="true"
            className="
              absolute inset-x-0 bottom-0
              h-[78%]
              rounded-md bg-[#002B42]
            "
          />

          <Image
            src="/avail/about/our-mission.png"
            alt="Avail Aesthetics MD physician"
            fill
            sizes="(max-width: 767px) 100vw, 40vw"
            className="object-contain object-bottom"
          />
        </div>
      </div>
    </section>
  );
}

// =====================================
// SECTION 4 — KATY LOCATION
// =====================================

function AboutLocationSection() {
  return (
    <section
      aria-labelledby="about-location-heading"
      className="
        w-full bg-[#F5F2EF]
        py-14 sm:py-16
        lg:py-20 xl:py-24
      "
    >
      <div
        className="
          mx-auto grid w-full max-w-[1700px]
          items-center gap-10
          px-5 sm:px-8
          md:grid-cols-2
          md:gap-12
          lg:gap-20 lg:px-20
          xl:gap-24 xl:px-28
        "
      >
        {/* ADDRESS */}
        <div className="min-w-0">
          <h2
            id="about-location-heading"
            className="
              font-serif font-normal
              text-[#0B253B]
              text-[clamp(2rem,3.3vw,3.35rem)]
              leading-[1.13]
              tracking-[-0.02em]
            "
          >
            23659 Katy Fwy
            <br />
            Suite 400
            <br />
            Katy, TX 77494
          </h2>

          {/* LOCATION DESCRIPTION */}
          <p
            className="
              mt-7 max-w-[580px]
              font-sans text-[#0B253B]
              text-[15px] leading-[1.85]
              sm:text-[17px]
              lg:mt-8 lg:text-[19px]
            "
          >
            At Avail Aesthetics MD, we believe
            aesthetic medicine should enhance your
            natural beauty, not change who you are.
            Our practice combines advanced medical
            aesthetics, evidence-based treatments,
            and personalized care to help you
            achieve healthy, radiant, and naturally
            refreshed results that reflect your
            individual goals.
          </p>

          {/* GET DIRECTIONS */}
          <a
            href={KATY_DIRECTIONS}
            target="_blank"
            rel="noopener noreferrer"
            className="
              mt-7 inline-flex min-h-11
              items-center justify-center
              gap-2 rounded-full
              border border-[#0B253B]
              px-6 py-3
              text-sm font-medium
              text-[#0B253B]
              transition-colors duration-300
              hover:bg-[#0B253B]
              hover:text-white
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#0B253B]
            "
          >
            Get Directions

            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M7 17 17 7" />
              <path d="M8 7h9v9" />
            </svg>
          </a>
        </div>

        {/* GOOGLE MAP */}
        <div
          className="
            relative w-full overflow-hidden
            rounded-xl
            border border-[#E1E3E5]
            bg-[#E9ECEF]
            shadow-[0_12px_35px_rgba(11,37,59,0.08)]
          "
        >
          <iframe
            src={KATY_MAP_EMBED}
            title="Avail Aesthetics MD Katy Clinic Google Map"
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="
              block h-[300px] w-full
              border-0
              sm:h-[380px]
              md:h-[420px]
              lg:h-[450px]
              xl:h-[480px]
            "
          />
        </div>
      </div>
    </section>
  );
}

// =====================================
// ABOUT US DEVELOPMENT PREVIEW PAGE
// =====================================

export default function AboutPreviewPage() {
  // Development-only preview.
  // No force-dynamic route configuration.

  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main id="main-content">
        <AboutHero />

        <OurStorySection />

        <OurMissionSection />

        <AboutLocationSection />
      </main>

      <SiteFooter homeHref="/dev/about-preview" />
    </div>
  );
}
