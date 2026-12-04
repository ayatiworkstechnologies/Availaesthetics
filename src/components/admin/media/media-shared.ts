export type AdminLocation = {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
  publication_status: string;
};

export const fieldClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm " +
  "text-slate-800 outline-none focus:border-[#0B253B] focus:ring-2 " +
  "focus:ring-[#0B253B]/15 disabled:bg-slate-100";

