
"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
} from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";
import type { AdminLocation } from "./media-shared";

import {
  MEDIA_ACCEPTED_TYPES,
  MEDIA_MAX_UPLOAD_SIZE,
  type MediaScope,
  type MediaUploadRequest,
  type MediaApiError,
} from "@/lib/cms/media-types";

import {
  buildMediaUploadFormData,
  formatMediaFileSize,
  getMediaErrorMessage,
} from "@/lib/cms/media-utils";


// ==========================================
// COMPONENT PROPS
// ==========================================

type MediaUploadProps = {
  currentPage?: number;
  locations?: AdminLocation[];
  onUploaded?: () => void;
};


// ==========================================
// SHARED INPUT STYLE
// ==========================================

const inputClassName =
  "mt-2 w-full rounded-lg border border-slate-300 " +
  "bg-white px-4 py-3 text-sm text-slate-800 " +
  "outline-none focus:border-[#0B253B] " +
  "focus:ring-2 focus:ring-[#0B253B]/10 " +
  "disabled:bg-slate-100";


// ==========================================
// MEDIA UPLOAD COMPONENT
// ==========================================

export default function MediaUpload({
  currentPage = 1,
  locations = [],
  onUploaded,
}: MediaUploadProps) {

  const router = useRouter();

  const dialogId = useId();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const uploadLock = useRef(false);


  // ==========================================
  // COMPONENT STATE
  // ==========================================

  const [file, setFile] =
    useState<File | null>(null);

  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  const [title, setTitle] = useState("");

  const [altText, setAltText] = useState("");

  const [caption, setCaption] = useState("");

  const [scope, setScope] =
    useState<MediaScope>("global");

  const [locationId, setLocationId] =
    useState("");

  const [uploading, setUploading] =
    useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");


  // ==========================================
  // CLEANUP LOCAL IMAGE PREVIEW
  // ==========================================

  useEffect(() => {

    return () => {

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

    };

  }, [previewUrl]);


  // ==========================================
  // OPEN MODAL
  // ==========================================

  function openModal() {

    setSuccess("");
    setError("");

    dialogRef.current?.showModal();

  }


  // ==========================================
  // RESET FORM
  // ==========================================

  function resetForm() {

    setFile(null);
    setPreviewUrl(null);
    setTitle("");
    setAltText("");
    setCaption("");
    setScope("global");
    setLocationId("");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

  }


  // ==========================================
  // CLOSE MODAL
  // ==========================================

  function closeModal() {

    if (uploadLock.current) {
      return;
    }

    dialogRef.current?.close();

  }


  // ==========================================
  // IMAGE SELECTION
  // ==========================================

  function selectFile(selectedFile: File) {

    if (uploadLock.current) {
      return;
    }

    setError("");

    const acceptedTypes: readonly string[] =
      MEDIA_ACCEPTED_TYPES;

    if (
      selectedFile.type &&
      !acceptedTypes.includes(selectedFile.type)
    ) {

      setError(
        "Only JPEG, PNG and WebP images are supported."
      );

      return;

    }

    if (selectedFile.size === 0) {

      setError("The selected image is empty.");

      return;

    }

    if (
      selectedFile.size > MEDIA_MAX_UPLOAD_SIZE
    ) {

      setError(
        "Image size must not exceed 10 MB."
      );

      return;

    }

    setFile(selectedFile);

    setPreviewUrl(
      URL.createObjectURL(selectedFile)
    );

    // Generate a default editable title.
    if (!title.trim()) {

      const generatedTitle =
        selectedFile.name
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .trim();

      setTitle(generatedTitle.slice(0, 255));

    }

  }


  // ==========================================
  // DRAG AND DROP
  // ==========================================

  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {

    event.preventDefault();

    if (uploadLock.current) {
      return;
    }

    const droppedFiles =
      event.dataTransfer.files;

    if (droppedFiles.length !== 1) {

      setError(
        "Please select one image at a time."
      );

      return;

    }

    selectFile(droppedFiles[0]);

  }


  // ==========================================
  // REMOVE SELECTED IMAGE
  // ==========================================

  function removeSelectedFile() {

    setFile(null);
    setPreviewUrl(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

  }


  // ==========================================
  // UPLOAD MEDIA
  // ==========================================

  async function handleUpload() {

    if (uploadLock.current) {
      return;
    }

    setError("");

    if (!file) {

      setError("Please select an image.");

      return;

    }

    if (!title.trim()) {

      setError("Media title is required.");

      return;

    }

    const parsedLocationId =
      Number(locationId);

    if (
      scope === "location" &&
      (
        !Number.isSafeInteger(parsedLocationId) ||
        parsedLocationId <= 0
      )
    ) {

      setError(
        "Please select a clinic location."
      );

      return;

    }

    const commonFields = {
      file,
      title: title.trim(),
      alt_text: altText.trim(),
      caption: caption.trim(),
    };

    const payload: MediaUploadRequest =
      scope === "global"
        ? {
            ...commonFields,
            scope: "global",
          }
        : {
            ...commonFields,
            scope: "location",
            location_id: parsedLocationId,
          };

    uploadLock.current = true;
    setUploading(true);

    try {

      const formData =
        buildMediaUploadFormData(payload);

      const response = await fetch(
        "/api/admin/media/upload",
        {
          method: "POST",
          body: formData,
          credentials: "same-origin",
          cache: "no-store",
        }
      );

      if (response.status === 401) {

        dialogRef.current?.close();

        router.replace("/admin/login");

        return;

      }

      if (!response.ok) {

        const result = await response
          .json()
          .catch(() => null) as MediaApiError | null;

        setError(
          getMediaErrorMessage(
            result,
            "Unable to upload the image."
          )
        );

        return;

      }

      setSuccess(
        "Media uploaded successfully."
      );

      onUploaded?.();

      dialogRef.current?.close();

      // Newly uploaded images appear on page one.
      if (currentPage !== 1) {

        router.replace("/admin/media");

      } else {

        router.refresh();

      }

    } catch {

      setError(
        "Unable to connect to the media service. " +
        "Check the library before retrying."
      );

    } finally {

      uploadLock.current = false;
      setUploading(false);

    }

  }


  // ==========================================
  // COMPONENT UI
  // ==========================================

  return (

    <>

      {/* UPLOAD BUTTON */}

      <div className="flex flex-col items-start gap-2
        sm:items-end">

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center justify-center
            gap-2 rounded-lg bg-[#0B253B] px-5 py-3
            text-sm font-medium text-white
            transition-colors hover:bg-[#163B55]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#0B253B]"
        >

          <span
            className="text-lg leading-none"
            aria-hidden="true"
          >
            +
          </span>

          Upload Media

        </button>

        <p
          role="status"
          className="text-xs font-medium text-emerald-700"
        >
          {success}
        </p>

      </div>


      {/* UPLOAD MODAL */}

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogId}
        onClose={resetForm}
        onCancel={(event) => {

          if (uploadLock.current) {
            event.preventDefault();
          }

        }}
        className="fixed inset-0 m-auto
          max-h-[90dvh] w-[92vw] max-w-xl
          overflow-y-auto rounded-2xl
          border border-slate-200 bg-white p-0
          shadow-2xl backdrop:bg-slate-950/50"
      >


        {/* MODAL HEADER */}

        <div className="flex items-start
          justify-between border-b border-slate-200
          px-6 py-5">

          <div>

            <h2
              id={dialogId}
              className="text-xl font-semibold
                text-[#0B253B]"
            >
              Upload Media
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Add an image to your media library.
            </p>

          </div>

          <button
            type="button"
            onClick={closeModal}
            disabled={uploading}
            aria-label="Close upload dialog"
            className="rounded-md px-3 py-1
              text-2xl text-slate-500
              hover:bg-slate-100
              disabled:opacity-50"
          >
            ×
          </button>

        </div>


        {/* UPLOAD FORM */}

        <div
          aria-busy={uploading}
        >

          <fieldset
            disabled={uploading}
            className="space-y-5 px-6 py-6"
          >


            {/* FILE INPUT */}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Select image file"
              className="hidden"
              onChange={(event) => {

                const selected =
                  event.target.files?.[0];

                if (selected) {
                  selectFile(selected);
                }

                event.target.value = "";

              }}
            />


            {/* IMAGE DROP ZONE */}

            {!file ? (

              <div
                onDragOver={(event) =>
                  event.preventDefault()
                }
                onDrop={handleDrop}
                className="flex flex-col
                  items-center rounded-xl border-2
                  border-dashed border-slate-300
                  bg-slate-50 px-5 py-8 text-center"
              >

                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="mb-4 text-slate-400"
                >
                  <path d="M12 16V4" />
                  <path d="m7 9 5-5 5 5" />
                  <path d="M4 16v4h16v-4" />
                </svg>

                <p className="text-sm font-semibold
                  text-[#0B253B]">

                  Drag and drop your image here

                </p>

                <p className="mt-2 text-xs text-slate-500">
                  or browse from your device
                </p>

                <button
                  type="button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  className="mt-4 rounded-lg
                    bg-[#0B253B] px-5 py-2.5
                    text-sm font-medium text-white"
                >
                  Choose Image
                </button>

                <p className="mt-3 text-xs text-slate-500">
                  JPEG, PNG, WebP · Max 10 MB
                </p>

              </div>

            ) : (

              /* SELECTED IMAGE PREVIEW */

              <div className="overflow-hidden rounded-xl
                border border-slate-200">

                {previewUrl && (

                  <div className="relative h-48
                    bg-slate-100">

                    <Image
                      src={previewUrl}
                      alt="Selected image preview"
                      fill
                      unoptimized
                      sizes="600px"
                      className="object-contain"
                    />

                  </div>

                )}

                <div className="flex items-center
                  justify-between gap-3 p-4">

                  <div className="min-w-0">

                    <p
                      title={file.name}
                      className="truncate text-sm
                        font-medium text-[#0B253B]"
                    >
                      {file.name}
                    </p>

                    <p className="mt-1 text-xs
                      text-slate-500">

                      {formatMediaFileSize(file.size)}

                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={removeSelectedFile}
                    className="shrink-0 text-xs
                      font-medium text-red-600
                      hover:underline"
                  >
                    Remove
                  </button>

                </div>

              </div>

            )}


            {/* MEDIA TITLE */}

            <label className="block text-sm
              font-medium text-slate-700">

              Media Title *

              <input
                type="text"
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                required
                maxLength={255}
                placeholder="Enter image title"
                className={inputClassName}
              />

            </label>


            {/* ALT TEXT */}

            <label className="block text-sm
              font-medium text-slate-700">

              Alt Text

              <input
                type="text"
                value={altText}
                onChange={(event) =>
                  setAltText(event.target.value)
                }
                maxLength={255}
                placeholder="Describe the image"
                className={inputClassName}
              />

              <span className="mt-2 block text-xs
                font-normal text-slate-500">

                Helps with accessibility and image SEO.

              </span>

            </label>


            {/* CAPTION */}

            <label className="block text-sm
              font-medium text-slate-700">

              Caption

              <textarea
                value={caption}
                onChange={(event) =>
                  setCaption(event.target.value)
                }
                rows={3}
                maxLength={2000}
                placeholder="Optional image description"
                className={inputClassName}
              />

            </label>


            {/* MEDIA SCOPE */}

            <label className="block text-sm
              font-medium text-slate-700">

              Media Scope *

              <select
                value={scope}
                onChange={(event) => {

                  const newScope =
                    event.target.value as MediaScope;

                  setScope(newScope);

                  if (newScope === "global") {
                    setLocationId("");
                  }

                }}
                className={inputClassName}
              >

                <option value="global">
                  Global Media
                </option>

                <option value="location">
                  Location Media
                </option>

              </select>

            </label>


            {/* LOCATION ASSOCIATION */}

            {scope === "location" && (

              <div>

                <label className="block text-sm
                  font-medium text-slate-700">

                  Clinic Location *

                  <select
                    required
                    value={locationId}
                    onChange={(event) =>
                      setLocationId(event.target.value)
                    }
                    className={inputClassName}
                  >
                    <option value="">Select a clinic</option>
                    {locations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name}{location.is_active ? "" : " (inactive)"}
                      </option>
                    ))}
                  </select>

                </label>

              </div>

            )}


            {/* SCOPE INFORMATION */}

            <div className="rounded-lg bg-slate-50
              p-3 text-xs leading-5 text-slate-600">

              {scope === "global"

                ? "Global media is intended for shared website content."

                : "Location media is associated with a specific clinic."

              }

            </div>


            {/* ERROR MESSAGE */}

            {error && (

              <div
                role="alert"
                className="rounded-lg border
                  border-red-200 bg-red-50
                  p-3 text-sm text-red-700"
              >
                {error}
              </div>

            )}

          </fieldset>


          {/* MODAL FOOTER */}

          <div className="flex justify-end gap-3
            border-t border-slate-200
            px-6 py-5">

            <button
              type="button"
              onClick={closeModal}
              disabled={uploading}
              className="rounded-lg border
                border-slate-300 px-5 py-2.5
                text-sm font-medium text-slate-700
                hover:bg-slate-50
                disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void handleUpload()}
              disabled={uploading || !file}
              className="inline-flex items-center
                gap-2 rounded-lg bg-[#0B253B]
                px-5 py-2.5 text-sm font-medium
                text-white hover:bg-[#163B55]
                disabled:cursor-not-allowed
                disabled:opacity-50"
            >

              {uploading && (

                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin
                    rounded-full border-2
                    border-white/40 border-t-white"
                />

              )}

              {uploading
                ? "Uploading..."
                : "Upload Media"}

            </button>

          </div>

        </div>

      </dialog>

    </>

  );

}
