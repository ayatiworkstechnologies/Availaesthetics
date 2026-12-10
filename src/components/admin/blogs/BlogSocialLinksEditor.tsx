"use client";

import MediaField from "@/components/admin/media/MediaField";
import type { BlogSocialLink } from "@/lib/cms/blog-types";

const fieldClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0B253B] focus:outline-none";

export default function BlogSocialLinksEditor({
  value,
  onChange,
}: {
  value: BlogSocialLink[];
  onChange: (value: BlogSocialLink[]) => void;
}) {
  const update = (index: number, change: Partial<BlogSocialLink>) => {
    onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, ...change } : item));
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-[#0B253B]">Article social icons</h3>
          <p className="mt-1 text-sm text-slate-500">
            These logos and links apply only to this article. Published icons use one consistent display size.
          </p>
        </div>
        <button
          type="button"
          disabled={value.length >= 10}
          onClick={() => onChange([...value, { logo: "", logo_alt: "", url: "" }])}
          className="rounded-lg border border-[#0B253B] px-4 py-2 text-sm font-semibold text-[#0B253B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Add social icon
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {value.length === 0 && (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
            No custom icons configured. The standard article-sharing icons will be shown.
          </p>
        )}
        {value.map((link, index) => (
          <div
            key={index}
            className="grid items-end gap-4 rounded-xl border border-slate-200 p-4 lg:grid-cols-[300px_minmax(0,1fr)_auto]"
          >
            <MediaField
              label={`Social logo ${index + 1}`}
              value={link.logo || null}
              scope="global"
              helpText="Select the logo image from the Media Library."
              onChange={(logo, media) => update(index, {
                logo: logo ?? "",
                logo_alt: media?.alt_text || media?.title || link.logo_alt,
              })}
            />
            <label className="text-sm font-medium text-slate-700">
              HTTPS link
              <input
                required
                type="url"
                inputMode="url"
                placeholder="https://..."
                maxLength={2000}
                value={link.url}
                onChange={(event) => update(index, { url: event.target.value })}
                className={fieldClass}
              />
            </label>
            <button
              type="button"
              onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
              className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
