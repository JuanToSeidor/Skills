"use client";

import { useId, useState } from "react";
import { CaralIcon } from "iconcaral2";
import { mediaUrl } from "@/components/admin/courseDisplay";

/** A file picked in the browser, or one already stored in Strapi. */
export type MediaValue =
  | { kind: "file"; file: File }
  | { kind: "remote"; url: string; mime: string; name: string };

/**
 * One object URL per File, shared across re-mounts (switching tabs keeps the
 * same File in the parent). Released when the user removes or replaces the file.
 */
const previewUrls = new WeakMap<File, string>();

export function previewUrlForFile(file: File) {
  let url = previewUrls.get(file);
  if (!url) {
    url = URL.createObjectURL(file);
    previewUrls.set(file, url);
  }
  return url;
}

function releasePreviewUrl(file: File) {
  const url = previewUrls.get(file);
  if (url) URL.revokeObjectURL(url);
  previewUrls.delete(file);
}

/** URL to display a media value (local object URL or Strapi URL). */
export function mediaValueUrl(value: MediaValue) {
  return value.kind === "file" ? previewUrlForFile(value.file) : mediaUrl(value.url);
}

function mediaValueInfo(value: MediaValue) {
  return value.kind === "file" ? { mime: value.file.type, name: value.file.name } : { mime: value.mime, name: value.name };
}

const EMPTY_SIZE = { md: "rounded-lg py-[43px]", lg: "rounded-lg py-[97px]", fill: "h-full py-[97px]" };
const IMAGE_HEIGHT = { md: "h-[180px]", lg: "max-h-[320px]", fill: "h-full" };
const VIDEO_HEIGHT = { md: "max-h-[180px]", lg: "max-h-[320px]", fill: "h-full" };

interface FileDropzoneProps {
  label: string;
  /** e.g. "image/*" or "video/*" */
  accept: string;
  value: MediaValue | null;
  onChange: (value: MediaValue | null) => void;
  /**
   * md/lg: fixed heights from the design. fill: takes the parent's full height
   * (the parent sets the size and the rounded corners).
   */
  size?: "md" | "lg" | "fill";
  disabled?: boolean;
}

/** Click or drag a single file. Shows a preview of the chosen (or already saved) image or video. */
export function FileDropzone({ label, accept, value, onChange, size = "md", disabled }: FileDropzoneProps) {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);

  const clear = () => {
    if (value?.kind === "file") releasePreviewUrl(value.file);
    onChange(null);
  };

  const acceptsFile = (candidate: File) => {
    const [kind] = accept.split("/");
    return accept === "*" || candidate.type.startsWith(`${kind}/`);
  };

  const pick = (candidate: File | undefined) => {
    if (!candidate || !acceptsFile(candidate)) return;
    if (value?.kind === "file") releasePreviewUrl(value.file);
    onChange({ kind: "file", file: candidate });
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (!disabled) pick(event.dataTransfer.files?.[0]);
  };

  if (value) {
    const { mime, name } = mediaValueInfo(value);
    const src = mediaValueUrl(value);
    return (
      <div className={`relative w-full overflow-hidden bg-neutral-500 ${size === "fill" ? "h-full" : "rounded-lg"}`}>
        {mime.startsWith("video/") ? (
          <video src={src} controls className={`w-full object-contain ${VIDEO_HEIGHT[size]}`} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={label} className={`w-full object-cover ${IMAGE_HEIGHT[size]}`} />
        )}
        {!disabled && (
          <button
            type="button"
            onClick={clear}
            className="absolute top-2 right-2 rounded-md bg-container/90 px-3 py-1 text-sm text-neutral-900 shadow-sm hover:bg-container"
          >
            Quitar
          </button>
        )}
        {size !== "fill" && <p className="truncate px-3 py-2 text-sm text-neutral-800">{name}</p>}
      </div>
    );
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`flex w-full flex-col items-center justify-center gap-1 px-2.5 text-center transition-colors ${EMPTY_SIZE[size]} ${
        isDragging ? "bg-info-100 outline-dashed outline-2 outline-info-main" : "bg-neutral-500"
      } ${disabled ? "cursor-default" : "cursor-pointer hover:brightness-[0.98]"}`}
    >
      <CaralIcon name="cloudUp" size={58} color="var(--color-neutral-800)" />
      <span className="text-neutral-800">{label}</span>
      <input
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </label>
  );
}
