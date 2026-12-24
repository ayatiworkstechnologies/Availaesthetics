
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton({ compact = false, tone = "light" }: { compact?: boolean; tone?: "light" | "dark" }) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/auth/logout",
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("Unable to log out. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${compact ? "items-center" : "items-start sm:items-end"}`}>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        title={compact ? "Logout" : undefined}
        aria-label={compact ? "Logout" : undefined}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${compact ? "w-11 px-0" : "px-4 py-2.5"} ${tone === "dark" ? "border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white" : "border-slate-200 bg-white text-[#0B253B] hover:bg-slate-50"}`}
      >
        <LogOut aria-hidden="true" className="h-4 w-4" />
        {!compact && (loading ? "Logging out..." : "Logout")}
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
