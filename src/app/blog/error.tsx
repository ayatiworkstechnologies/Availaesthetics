"use client";

export default function BlogError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="flex min-h-[60vh] items-center justify-center bg-[#F5F6F5] px-5 py-20 text-center"><div><h1 className="font-serif text-4xl font-normal text-[#0B253B]">Blogs are temporarily unavailable</h1><p className="mt-4 text-slate-600">Please try again in a moment.</p><button type="button" onClick={reset} className="mt-7 rounded-full bg-[#0B253B] px-6 py-3 text-sm font-semibold text-white">Try again</button></div></main>;
}
