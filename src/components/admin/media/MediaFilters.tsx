"use client";

import type { MediaListQuery, MediaScope, MediaSortOrder, MediaStatus } from "@/lib/cms/media-types";
import type { AdminLocation } from "./media-shared";
import { fieldClassName } from "./media-shared";

type Props = {
  filters: MediaListQuery;
  locations: AdminLocation[];
  loading: boolean;
  onChange: (next: MediaListQuery) => void;
  onReset: () => void;
};

export default function MediaFilters({ filters, locations, loading, onChange, onReset }: Props) {
  return (
    <form
      className="grid gap-3 border-b border-slate-200 p-5 md:grid-cols-2 xl:grid-cols-6"
      onSubmit={(event) => event.preventDefault()}
      aria-label="Media filters"
    >
      <label className="xl:col-span-2">
        <span className="sr-only">Search media</span>
        <input
          type="search"
          value={filters.search ?? ""}
          onChange={(event) => onChange({ ...filters, page: 1, search: event.target.value })}
          placeholder="Search title or filename"
          className={fieldClassName}
        />
      </label>
      <label>
        <span className="sr-only">Media scope</span>
        <select
          value={filters.scope ?? ""}
          onChange={(event) => onChange({
            ...filters,
            page: 1,
            scope: (event.target.value || undefined) as MediaScope | undefined,
            location_id: event.target.value === "global" ? undefined : filters.location_id,
          })}
          className={fieldClassName}
        >
          <option value="">All scopes</option>
          <option value="global">Global</option>
          <option value="location">Location</option>
        </select>
      </label>
      <label>
        <span className="sr-only">Clinic</span>
        <select
          value={filters.location_id ?? ""}
          onChange={(event) => onChange({
            ...filters,
            page: 1,
            scope: event.target.value ? "location" : filters.scope,
            location_id: event.target.value ? Number(event.target.value) : undefined,
          })}
          disabled={filters.scope === "global"}
          className={fieldClassName}
        >
          <option value="">All clinics</option>
          {locations.map((location) => (
            <option key={location.id} value={location.id}>{location.name}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">Media status</span>
        <select
          value={filters.status ?? "active"}
          onChange={(event) => onChange({ ...filters, page: 1, status: event.target.value as MediaStatus | "all" })}
          className={fieldClassName}
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">All statuses</option>
        </select>
      </label>
      <div className="flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Sort order</span>
          <select
            value={filters.sort_order ?? "newest"}
            onChange={(event) => onChange({ ...filters, page: 1, sort_order: event.target.value as MediaSortOrder })}
            className={fieldClassName}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </label>
        <button
          type="button"
          onClick={onReset}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Reset
        </button>
      </div>
    </form>
  );
}

