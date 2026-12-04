
import type {
  MediaApiError,
  MediaAsset,
  MediaListQuery,
  MediaUploadRequest,
} from "./media-types";


/* ==========================================
   MEDIA PREVIEW URL
========================================== */

export function getMediaPreviewUrl(
  mediaId: number
): string {
  return `/api/admin/media/${mediaId}/preview`;
}


/* ==========================================
   FORMAT FILE SIZE
========================================== */

export function formatMediaFileSize(
  bytes: number
): string {

  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(
    bytes / (1024 * 1024)
  ).toFixed(2)} MB`;
}


/* ==========================================
   FORMAT IMAGE DIMENSIONS
========================================== */

export function formatMediaDimensions(
  media: MediaAsset
): string {

  return `${media.width} × ${media.height} px`;

}


/* ==========================================
   FORMAT IMAGE TYPE
========================================== */

export function formatMediaType(
  mimeType: string
): string {

  switch (mimeType) {

    case "image/jpeg":
      return "JPEG";

    case "image/png":
      return "PNG";

    case "image/webp":
      return "WebP";

    default:
      return "Image";
  }
}


/* ==========================================
   BUILD MEDIA LIST QUERY
========================================== */

export function buildMediaQuery(
  query: MediaListQuery = {}
): string {

  const params = new URLSearchParams();

  Object.entries(query).forEach(
    ([key, value]) => {

      if (
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        params.set(
          key,
          String(value)
        );
      }
    }
  );

  const queryString = params.toString();

  return queryString
    ? `?${queryString}`
    : "";
}


/* ==========================================
   BUILD UPLOAD FORM DATA
========================================== */

export function buildMediaUploadFormData(
  payload: MediaUploadRequest
): FormData {

  const formData = new FormData();

  formData.append(
    "file",
    payload.file
  );

  formData.append(
    "title",
    payload.title.trim()
  );

  formData.append(
    "scope",
    payload.scope
  );

  if (payload.alt_text !== undefined) {

    formData.append(
      "alt_text",
      payload.alt_text.trim()
    );
  }

  if (payload.caption !== undefined) {

    formData.append(
      "caption",
      payload.caption.trim()
    );
  }

  if (payload.scope === "location") {

    formData.append(
      "location_id",
      String(payload.location_id)
    );
  }

  return formData;
}


/* ==========================================
   EXTRACT API ERROR MESSAGE
========================================== */

export function getMediaErrorMessage(
  error: MediaApiError | null,
  fallback = "Something went wrong."
): string {

  if (!error?.detail) {
    return fallback;
  }

  if (typeof error.detail === "string") {
    return error.detail || fallback;
  }

  if (Array.isArray(error.detail)) {

    return (
      error.detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join(". ") || fallback
    );
  }

  return fallback;
}
