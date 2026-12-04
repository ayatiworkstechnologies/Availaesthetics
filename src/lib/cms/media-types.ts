
/* ==========================================
   MEDIA LIBRARY TYPES
========================================== */

export type MediaScope = "global" | "location";

export type MediaStatus = "active" | "archived";

export type MediaMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export type MediaSortOrder = "newest" | "oldest";


/* ==========================================
   MEDIA ASSET
========================================== */

export interface MediaAsset {
  id: number;

  title: string;

  original_filename: string;

  mime_type: MediaMimeType;

  file_size: number;

  width: number;

  height: number;

  alt_text: string | null;

  caption: string | null;

  scope: MediaScope;

  location_id: number | null;

  uploaded_by: number;

  status: MediaStatus;

  created_at: string;

  updated_at: string;

  usage?: Array<{
    module: string;
    record_id: number;
    field: string;
    reference_type: "draft" | "published";
  }>;
}


/* ==========================================
   MEDIA UPLOAD REQUEST
========================================== */

export type MediaUploadRequest = {
  file: File;

  title: string;

  alt_text?: string;

  caption?: string;
} & (
  | {
      scope: "global";
      location_id?: never;
    }
  | {
      scope: "location";
      location_id: number;
    }
);


/* ==========================================
   MEDIA METADATA UPDATE
========================================== */

export interface MediaUpdateRequest {
  title?: string;

  alt_text?: string | null;

  caption?: string | null;

  status?: MediaStatus;
}


/* ==========================================
   MEDIA LIST FILTERS
========================================== */

export interface MediaListQuery {
  page?: number;

  page_size?: number;

  search?: string;

  scope?: MediaScope;

  location_id?: number;

  status?: MediaStatus | "all";

  sort_order?: MediaSortOrder;
}


/* ==========================================
   MEDIA LIST RESPONSE
========================================== */

export interface MediaListResponse {
  items: MediaAsset[];

  total: number;

  page: number;

  page_size: number;

  total_pages: number;
}


/* ==========================================
   MEDIA ACTION RESPONSE
========================================== */

export interface MediaActionResponse {
  message: string;

  media: MediaAsset;
}


/* ==========================================
   API VALIDATION ERRORS
========================================== */

export interface MediaValidationError {
  loc: (string | number)[];

  msg: string;

  type: string;
}

export interface MediaApiError {
  detail: string | MediaValidationError[];
}


/* ==========================================
   MEDIA PICKER CONFIGURATION
========================================== */

export interface MediaPickerProps {
  open: boolean;

  onClose: () => void;

  onSelect: (media: MediaAsset) => void;

  selectedMediaId?: number | null;

  scope?: MediaScope;

  locationId?: number;

  title?: string;
}


/* ==========================================
   DEFAULT CONFIGURATION
========================================== */

export const MEDIA_DEFAULT_PAGE_SIZE = 20;

export const MEDIA_MAX_UPLOAD_SIZE =
  10 * 1024 * 1024;

export const MEDIA_ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
