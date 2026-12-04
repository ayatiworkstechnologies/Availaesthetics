
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import Link from "next/link";

import {
  CheckCircle2,
  AlertCircle,
  Save,
  Send,
  RefreshCcw,
  ImageIcon,
  MapPin,
  Search,
  BookOpen,
  HeartHandshake,
  ExternalLink,
} from "lucide-react";
import MediaField from "@/components/admin/media/MediaField";

// ======================================
// TYPES
// ======================================

type ImageContent = {
  imageSrc: string | null;
  imageAlt: string;
};

type AboutContent = {
  hero: ImageContent & {
    heading: string;
  };

  story: ImageContent & {
    heading: string;
    subtitle: string;
    paragraphs: string[];
  };

  mission: ImageContent & {
    heading: string;
    paragraphs: string[];
  };

  location: {
    name: string;
    address: string;
    mapEmbedUrl: string;
    description: string;
  };

  seo: {
    title: string;
    description: string;
    socialImageSrc: string | null;
  };
};

type AboutAdminResponse = {
  scope: "global";
  draft_content: AboutContent | null;
  published_content: AboutContent | null;
  draft_version: number;
  published_version: number;
  updated_at: string | null;
  published_at: string | null;
};

type Notice = {
  type: "success" | "error";
  message: string;
};

// ======================================
// CLIENT-APPROVED DEFAULT CONTENT
// ======================================

const initialContent: AboutContent = {
  hero: {
    heading: "About Us",
    imageSrc: "/avail/about/about-hero.jpg",
    imageAlt: "Avail Aesthetics MD clinic reception",
  },

  story: {
    heading: "Our Story",

    subtitle:
      "THE ART OF SCIENTIFIC MEDICINE, COMBINED WITH COSMETIC HEALTH & WELLNESS",

    paragraphs: [
      "Avail Aesthetics MD was founded on a simple belief: that aesthetic medicine should be as much about listening as it is about technique. Too often, patients feel rushed through cookie-cutter treatments that overlook what makes them unique. We wanted to build something different, a practice rooted in Katy that treats every person as an individual, not a checklist of concerns.",

      "What started as a commitment to combining medical precision with genuine, unhurried care has grown into a practice trusted by patients across the greater Houston area. Along the way, our focus has never wavered: to offer honest guidance, evidence-based treatments, and results that look like you, only more confident, more refreshed, more at ease in your own skin.",

      "Today, Avail Aesthetics MD continues to grow, but the philosophy that shaped us from day one remains the same: real relationships, real expertise, and real care behind every treatment we provide.",
    ],

    imageSrc: "/avail/about/our-story.jpg",

    imageAlt:
      "Medical aesthetics professional consulting with a patient",
  },

  mission: {
    heading: "Our Mission",

    paragraphs: [
      "Our mission at Avail Aesthetics MD is to redefine what it means to age well. We combine evidence-based medical aesthetics with a deep understanding of each patient's unique anatomy and goals, delivering results that are subtle, natural, and undeniably effective.",

      "Every treatment plan is physician-developed and tailored to the individual because we believe great care starts with really knowing our patients, not just treating a concern. Serving Katy and the greater Houston area, we're proud to be a trusted partner in our patients' long-term health and confidence.",
    ],

    imageSrc: "/avail/about/our-mission.png",
    imageAlt: "Avail Aesthetics MD physician",
  },

  location: {
    name: "Avail Aesthetics MD – Katy",

    address:
      "23659 Katy Fwy\nSuite 400\nKaty, TX 77494",

    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3300.4506693736485!2d-95.7816304!3d29.7843517!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x864126e5e1faaaab%3A0x5386ca7831204254!2s23659%20Katy%20Fwy%20Ste%20400%2C%20Katy%2C%20TX%2077494%2C%20USA!5e1!3m2!1sen!2sin!4v1796115986449!5m2!1sen!2sin",

    description:
      "At Avail Aesthetics MD, we believe aesthetic medicine should enhance your natural beauty, not change who you are. Our practice combines advanced medical aesthetics, evidence-based treatments, and personalized care to help you achieve healthy, radiant, and naturally refreshed results that reflect your individual goals.",
  },

  seo: {
    title: "About Us | Avail Aesthetics MD",

    description:
      "Discover the story, mission and personalized approach to medical aesthetics at Avail Aesthetics MD.",

    socialImageSrc: "/avail/about/about-hero.jpg",
  },
};

// ======================================
// SHARED STYLES
// ======================================

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#0B536A] focus:ring-2 focus:ring-[#0B536A]/10";

const labelClass =
  "mb-2 block text-sm font-medium text-[#18394C]";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7";

// ======================================
// API ERROR HELPER
// ======================================

function getApiError(
  value: unknown,
  fallback: string,
): string {
  if (
    value &&
    typeof value === "object" &&
    "detail" in value
  ) {
    const detail = (
      value as { detail: unknown }
    ).detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (
            item &&
            typeof item === "object" &&
            "msg" in item
          ) {
            return String(
              (item as { msg: unknown }).msg,
            );
          }

          return "Validation error";
        })
        .join("; ");
    }
  }

  return fallback;
}

function isApprovedMapEmbedUrl(
  value: string,
): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.hostname === "www.google.com" &&
      url.port === "" &&
      url.pathname.replace(/\/+$/, "") ===
        "/maps/embed" &&
      url.search.length > 1 &&
      url.hash === ""
    );
  } catch {
    return false;
  }
}

// ======================================
// REUSABLE TEXT FIELD
// ======================================

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
      </label>

      <input
        type="text"
        className={inputClass}
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(event.target.value)
        }
      />
    </div>
  );
}

// ======================================
// REUSABLE TEXTAREA
// ======================================

function TextAreaField({
  label,
  value,
  onChange,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
      </label>

      <textarea
        className={`${inputClass} resize-y`}
        value={value}
        rows={rows}
        onChange={(event) =>
          onChange(event.target.value)
        }
      />
    </div>
  );
}

// ======================================
// REUSABLE SECTION HEADER
// ======================================

function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="rounded-xl bg-[#EAF2F4] p-3 text-[#0B536A]">
        {icon}
      </div>

      <div>
        <h2 className="font-serif text-2xl text-[#082B40]">
          {title}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

// ======================================
// MAIN ABOUT US CMS EDITOR
// ======================================

export default function AboutPageEditor() {
  // ------------------------------------
  // STATE
  // ------------------------------------

  const [content, setContent] =
    useState<AboutContent>(
      () => structuredClone(initialContent),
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

  // ====================================
  // APPLY CMS RESPONSE
  // ====================================

  const applyCmsResponse = useCallback(
    (data: AboutAdminResponse) => {
      setContent(
        structuredClone(
          data.draft_content ??
            data.published_content ??
            initialContent,
        ),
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

  // ====================================
  // FETCH CMS FOR MANUAL RELOAD
  // ====================================

  const loadCms = useCallback(
    async () => {
      try {
        const response = await fetch(
          "/api/admin/about-page",
          {
            credentials: "same-origin",
            cache: "no-store",
          },
        );

        const data: unknown =
          await response.json();

        if (!response.ok) {
          throw new Error(
            getApiError(
              data,
              "Unable to load About Us CMS.",
            ),
          );
        }

        applyCmsResponse(
          data as AboutAdminResponse,
        );
      } catch (error) {
        setNotice({
          type: "error",

          message:
            error instanceof Error
              ? error.message
              : "Unable to load CMS.",
        });
      } finally {
        setLoading(false);
      }
    },
    [applyCmsResponse],
  );

  // ====================================
  // INITIAL DATA LOADING
  // ====================================

  useEffect(() => {
    const controller =
      new AbortController();

    // Direct asynchronous fetch calls
    // avoid react-hooks/set-state-in-effect.

    void fetch("/api/admin/about-page", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data: unknown =
          await response.json();

        if (!response.ok) {
          throw new Error(
            getApiError(
              data,
              "Unable to load About Us CMS.",
            ),
          );
        }

        return data as AboutAdminResponse;
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          applyCmsResponse(data);
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setNotice({
          type: "error",

          message:
            error instanceof Error
              ? error.message
              : "Unable to load About Us CMS.",
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    // ----------------------------------
    // CLEANUP
    // ----------------------------------

    return () => {
      controller.abort();
    };
  }, [applyCmsResponse]);

  // ====================================
  // RELOAD BUTTON
  // ====================================

  async function reloadCms() {
    if (
      dirty &&
      !window.confirm(
        "Discard unsaved changes and reload?",
      )
    ) {
      return;
    }

    setLoading(true);
    setNotice(null);

    await loadCms();
  }

  // ====================================
  // UPDATE CONTENT
  // ====================================

  function updateContent(
    updater: (
      current: AboutContent,
    ) => AboutContent,
  ) {
    setContent((current) =>
      updater(current),
    );

    setDirty(true);
    setNotice(null);
  }

  // ====================================
  // UPDATE STORY PARAGRAPH
  // ====================================

  function updateStoryParagraph(
    index: number,
    value: string,
  ) {
    updateContent((current) => ({
      ...current,

      story: {
        ...current.story,

        paragraphs:
          current.story.paragraphs.map(
            (paragraph, position) =>
              position === index
                ? value
                : paragraph,
          ),
      },
    }));
  }

  // ====================================
  // UPDATE MISSION PARAGRAPH
  // ====================================

  function updateMissionParagraph(
    index: number,
    value: string,
  ) {
    updateContent((current) => ({
      ...current,

      mission: {
        ...current.mission,

        paragraphs:
          current.mission.paragraphs.map(
            (paragraph, position) =>
              position === index
                ? value
                : paragraph,
          ),
      },
    }));
  }

  // ====================================
  // SAVE DRAFT
  // ====================================

  async function saveDraft() {
    if (saving || publishing) {
      return;
    }

    setSaving(true);
    setNotice(null);

    try {
      const response = await fetch(
        "/api/admin/about-page/draft",
        {
          method: "PUT",
          credentials: "same-origin",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            expected_draft_version:
              draftVersion,

            content,
          }),
        },
      );

      const data: unknown =
        await response.json();

      if (!response.ok) {
        throw new Error(
          getApiError(
            data,
            "Failed to save draft.",
          ),
        );
      }

      applyCmsResponse(
        data as AboutAdminResponse,
      );

      setNotice({
        type: "success",
        message:
          "About Us draft saved successfully.",
      });
    } catch (error) {
      setNotice({
        type: "error",

        message:
          error instanceof Error
            ? error.message
            : "Unable to save draft.",
      });
    } finally {
      setSaving(false);
    }
  }

  // ====================================
  // PUBLISH DRAFT
  // ====================================

  async function publishDraft() {
    if (saving || publishing) {
      return;
    }

    if (dirty) {
      setNotice({
        type: "error",
        message:
          "Save your latest changes before publishing.",
      });

      return;
    }

    if (draftVersion === 0) {
      setNotice({
        type: "error",
        message:
          "Save a draft before publishing.",
      });

      return;
    }

    setPublishing(true);
    setNotice(null);

    try {
      const response = await fetch(
        "/api/admin/about-page/publish",
        {
          method: "POST",
          credentials: "same-origin",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            expected_draft_version:
              draftVersion,
          }),
        },
      );

      const data: unknown =
        await response.json();

      if (!response.ok) {
        throw new Error(
          getApiError(
            data,
            "Failed to publish About Us.",
          ),
        );
      }

      applyCmsResponse(
        data as AboutAdminResponse,
      );

      setNotice({
        type: "success",
        message:
          "About Us page published successfully.",
      });
    } catch (error) {
      setNotice({
        type: "error",

        message:
          error instanceof Error
            ? error.message
            : "Unable to publish.",
      });
    } finally {
      setPublishing(false);
    }
  }

  // ====================================
  // LOADING SCREEN
  // ====================================

  if (loading) {
    return (
      <div className={cardClass}>
        <p className="text-sm text-slate-500">
          Loading About Us CMS...
        </p>
      </div>
    );
  }

  // ====================================
  // UI FLAGS
  // ====================================

  const busy = saving || publishing;

  const isPublished =
    publishedVersion > 0;

  const hasUnpublishedChanges =
    dirty ||
    draftVersion !== publishedVersion;

  // ====================================
  // EDITOR UI
  // ====================================

  return (
    <div className="space-y-6 pb-16">
      {/* ================================= */}
      {/* HEADER */}
      {/* ================================= */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#B08C5B]">
            Global Website CMS
          </p>

          <h1 className="font-serif text-3xl text-[#082B40] sm:text-4xl">
            About Us
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage the About Us page content,
            location details and SEO.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dev/about-preview"
            target="_blank"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#082B40] hover:bg-slate-50"
          >
            View Design
            <ExternalLink size={15} />
          </Link>

          <button
            type="button"
            onClick={() => {
              void reloadCms();
            }}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#082B40] hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCcw size={15} />
            Reload
          </button>
        </div>
      </div>

      {/* ================================= */}
      {/* PUBLICATION STATUS */}
      {/* ================================= */}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm">
        <span
          className={`rounded-full px-3 py-1 font-medium ${
            hasUnpublishedChanges
              ? "bg-amber-50 text-amber-700"
              : isPublished
                ? "bg-green-50 text-green-700"
                : "bg-slate-100 text-slate-600"
          }`}
        >
          {dirty
            ? "Unsaved Changes"
            : hasUnpublishedChanges
              ? "Unpublished Draft"
              : isPublished
                ? "Published"
                : "New Draft"}
        </span>

        <span className="text-slate-500">
          Draft version: {draftVersion}
        </span>

        <span className="text-slate-500">
          Published version:{" "}
          {publishedVersion}
        </span>
      </div>

      {/* ================================= */}
      {/* NOTIFICATION */}
      {/* ================================= */}

      {notice && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            notice.type === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2
              size={18}
              className="shrink-0"
            />
          ) : (
            <AlertCircle
              size={18}
              className="shrink-0"
            />
          )}

          <span>{notice.message}</span>
        </div>
      )}

      {/* ================================= */}
      {/* SECTION 1 — HERO BANNER */}
      {/* ================================= */}

      <section className={cardClass}>
        <SectionTitle
          icon={<ImageIcon size={21} />}
          title="Hero Banner"
          description="Manage the main About Us banner."
        />

        <div className="space-y-5">
          <TextField
            label="Hero Heading"
            value={content.hero.heading}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                hero: {
                  ...current.hero,
                  heading: value,
                },
              }))
            }
          />

          <MediaField
            label="Hero image"
            value={content.hero.imageSrc}
            onChange={(value, media) => updateContent((current) => ({ ...current, hero: { ...current.hero, imageSrc: value, imageAlt: media?.alt_text || current.hero.imageAlt } }))}
          />

          <TextField
            label="Hero Image Path"
            value={
              content.hero.imageSrc ?? ""
            }
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                hero: {
                  ...current.hero,
                  imageSrc: value || null,
                },
              }))
            }
          />

          <TextField
            label="Image Alt Text"
            value={content.hero.imageAlt}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                hero: {
                  ...current.hero,
                  imageAlt: value,
                },
              }))
            }
          />
        </div>
      </section>

      {/* ================================= */}
      {/* SECTION 2 — OUR STORY */}
      {/* ================================= */}

      <section className={cardClass}>
        <SectionTitle
          icon={<BookOpen size={21} />}
          title="Our Story"
          description="Edit the three approved story paragraphs."
        />

        <div className="space-y-5">
          <TextField
            label="Section Heading"
            value={content.story.heading}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                story: {
                  ...current.story,
                  heading: value,
                },
              }))
            }
          />

          <TextAreaField
            label="Story Subtitle"
            value={content.story.subtitle}
            rows={3}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                story: {
                  ...current.story,
                  subtitle: value,
                },
              }))
            }
          />

          {content.story.paragraphs.map(
            (paragraph, index) => (
              <TextAreaField
                key={index}
                label={`Paragraph ${index + 1}`}
                value={paragraph}
                rows={5}
                onChange={(value) =>
                  updateStoryParagraph(
                    index,
                    value,
                  )
                }
              />
            ),
          )}

          <MediaField
            label="Our Story image"
            value={content.story.imageSrc}
            onChange={(value, media) => updateContent((current) => ({ ...current, story: { ...current.story, imageSrc: value, imageAlt: media?.alt_text || current.story.imageAlt } }))}
          />

          <TextField
            label="Story Image Path"
            value={
              content.story.imageSrc ?? ""
            }
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                story: {
                  ...current.story,
                  imageSrc: value || null,
                },
              }))
            }
          />

          <TextField
            label="Story Image Alt Text"
            value={content.story.imageAlt}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                story: {
                  ...current.story,
                  imageAlt: value,
                },
              }))
            }
          />
        </div>
      </section>

      {/* ================================= */}
      {/* SECTION 3 — OUR MISSION */}
      {/* ================================= */}

      <section className={cardClass}>
        <SectionTitle
          icon={<HeartHandshake size={21} />}
          title="Our Mission"
          description="Edit the mission content and physician image."
        />

        <div className="space-y-5">
          <TextField
            label="Section Heading"
            value={content.mission.heading}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                mission: {
                  ...current.mission,
                  heading: value,
                },
              }))
            }
          />

          {content.mission.paragraphs.map(
            (paragraph, index) => (
              <TextAreaField
                key={index}
                label={`Mission Paragraph ${index + 1}`}
                value={paragraph}
                rows={5}
                onChange={(value) =>
                  updateMissionParagraph(
                    index,
                    value,
                  )
                }
              />
            ),
          )}

          <MediaField
            label="Our Mission image"
            value={content.mission.imageSrc}
            onChange={(value, media) => updateContent((current) => ({ ...current, mission: { ...current.mission, imageSrc: value, imageAlt: media?.alt_text || current.mission.imageAlt } }))}
          />

          <TextField
            label="Physician Image Path"
            value={
              content.mission.imageSrc ?? ""
            }
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                mission: {
                  ...current.mission,
                  imageSrc: value || null,
                },
              }))
            }
          />

          <TextField
            label="Physician Image Alt Text"
            value={content.mission.imageAlt}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                mission: {
                  ...current.mission,
                  imageAlt: value,
                },
              }))
            }
          />
        </div>
      </section>

      {/* ================================= */}
      {/* SECTION 4 — LOCATION AND GOOGLE MAP */}
      {/* ================================= */}

      <section className={cardClass}>
        <SectionTitle
          icon={<MapPin size={21} />}
          title="Location & Google Map"
          description="Manage the location content shown on the public About Us page."
        />

        <div className="space-y-5">
          <TextField
            label="Location Name"
            value={content.location.name}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,
                location: {
                  ...current.location,
                  name: value,
                },
              }))
            }
          />

          <TextAreaField
            label="Clinic Address"
            value={content.location.address}
            rows={4}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,
                location: {
                  ...current.location,
                  address: value,
                },
              }))
            }
          />

          <TextField
            label="Google Maps Embed URL"
            value={content.location.mapEmbedUrl}
            placeholder="https://www.google.com/maps/embed?..."
            onChange={(value) =>
              updateContent((current) => ({
                ...current,
                location: {
                  ...current.location,
                  mapEmbedUrl: value,
                },
              }))
            }
          />

          <div>
            <p className={labelClass}>
              Live Map Preview
            </p>

            {isApprovedMapEmbedUrl(
              content.location.mapEmbedUrl,
            ) ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <iframe
                  src={content.location.mapEmbedUrl}
                  title={`${content.location.name || "Clinic"} Google Map preview`}
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="block h-80 w-full border-0 sm:h-96"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-5 text-sm text-amber-800">
                Enter a valid HTTPS Google Maps embed URL to preview the map.
              </div>
            )}
          </div>

          <TextAreaField
            label="Location Description"
            value={
              content.location.description
            }
            rows={5}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                location: {
                  ...current.location,
                  description: value,
                },
              }))
            }
          />
        </div>
      </section>

      {/* ================================= */}
      {/* SECTION 5 — SEO SETTINGS */}
      {/* ================================= */}

      <section className={cardClass}>
        <SectionTitle
          icon={<Search size={21} />}
          title="SEO Settings"
          description="Control search and social metadata for the global About Us page."
        />

        <div className="space-y-5">
          <TextField
            label="SEO Page Title"
            value={content.seo.title}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                seo: {
                  ...current.seo,
                  title: value,
                },
              }))
            }
          />

          <TextAreaField
            label="Meta Description"
            value={
              content.seo.description
            }
            rows={3}
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                seo: {
                  ...current.seo,
                  description: value,
                },
              }))
            }
          />

          <MediaField
            label="Social sharing image"
            value={content.seo.socialImageSrc}
            optional
            onChange={(value) => updateContent((current) => ({ ...current, seo: { ...current.seo, socialImageSrc: value } }))}
          />

          <TextField
            label="Social Sharing Image Path"
            value={
              content.seo.socialImageSrc ?? ""
            }
            onChange={(value) =>
              updateContent((current) => ({
                ...current,

                seo: {
                  ...current.seo,

                  socialImageSrc:
                    value || null,
                },
              }))
            }
          />
        </div>
      </section>

      {/* ================================= */}
      {/* SAVE DRAFT AND PUBLISH */}
      {/* ================================= */}

      <section
        className={`${cardClass} flex flex-wrap items-center justify-between gap-4`}
      >
        <div>
          <h2 className="font-serif text-xl text-[#082B40]">
            Publishing Controls
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Save a draft first. Publishing
            updates the public CMS snapshot.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              void saveDraft();
            }}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-[#082B40] bg-white px-5 py-3 text-sm font-semibold text-[#082B40] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={17} />

            {saving
              ? "Saving..."
              : "Save Draft"}
          </button>

          <button
            type="button"
            onClick={() => {
              void publishDraft();
            }}
            disabled={
              busy ||
              dirty ||
              draftVersion === 0 ||
              !hasUnpublishedChanges
            }
            className="inline-flex items-center gap-2 rounded-lg bg-[#082B40] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0C425F] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={17} />

            {publishing
              ? "Publishing..."
              : "Publish"}
          </button>
        </div>
      </section>
    </div>
  );
}
