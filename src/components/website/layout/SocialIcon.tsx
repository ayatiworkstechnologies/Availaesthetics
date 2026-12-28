import type { SocialPlatform } from "@/lib/cms/website-chrome";

export function SocialIcon({
  platform,
}: {
  platform: SocialPlatform;
}) {
  if (platform === "facebook") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0.5 0.25 24 24"
        fill="currentColor"
        className="block size-4 shrink-0"
      >
        <path d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3-.1-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8h3.4Z" />
      </svg>
    );
  }

  if (platform !== "instagram") {
    const paths = {
      linkedin: "M5 8.5H2V22h3V8.5ZM3.5 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM11 8.5H8V22h3v-7.5c0-3.8 5-4.1 5 0V22h3v-8.5c0-6-5.5-6-8-3.6Z",
      youtube: "M21.5 6a2 2 0 0 0-1.4-1.4C18.5 4 12 4 12 4s-6.5 0-8.1.6A2 2 0 0 0 2.5 6C2 8 2 12 2 12s0 4 .5 6a2 2 0 0 0 1.4 1.4c1.6.6 8.1.6 8.1.6s6.5 0 8.1-.6a2 2 0 0 0 1.4-1.4c.5-2 .5-6 .5-6s0-4-.5-6ZM10 8.5l6 3.5-6 3.5Z",
      tiktok: "M14 2h3c0 2.5 2 4.5 5 4.7v3.2a9 9 0 0 1-5-1.7v8A6 6 0 1 1 11 10v3.1a3 3 0 1 0 3 3Z",
      x: "M3 2h5l5 7 6-7h2l-7 8.5L22 22h-5l-6-8-7 8H2l8-9.5ZM6 4l12 16h1L7 4Z",
      pinterest: "M12 2a10 10 0 0 0-3.6 19.3c-.1-.8 0-1.8.2-2.7l1.4-5.8s-.4-.7-.4-1.7c0-1.7 1-3 2-3 1 0 1.4.7 1.4 1.5 0 1-.6 2.5-.9 3.9-.3 1.1.6 2 1.7 2 2 0 3.4-2.6 3.4-5.2 0-2-1.4-3.5-4-3.5-2.9 0-4.7 2.2-4.7 4.5 0 .8.2 1.5.6 2l-.3 1.1c-1.3-.5-1.9-2-1.9-3.6 0-2.7 2.4-6 6.9-6 3.7 0 6.1 2.7 6.1 5.6 0 3.8-2.1 6.7-5.2 6.7-1 0-2-.5-2.3-1.1l-.7 2.8c-.3.9-.7 1.7-1.1 2.4A10 10 0 1 0 12 2Z",
    };
    const viewBox = platform === "linkedin" ? "-1.5 0 24 24" : platform === "tiktok" ? "1.5 0 24 24" : "0 0 24 24";
    return <svg aria-hidden="true" viewBox={viewBox} fill="currentColor" className="block size-4 shrink-0"><path fillRule="evenodd" d={paths[platform]} /></svg>;
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block size-4 shrink-0"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
      />

      <circle
        cx="12"
        cy="12"
        r="4"
      />

      <circle
        cx="17.5"
        cy="6.5"
        r="1"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

