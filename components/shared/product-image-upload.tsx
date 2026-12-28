"use client";

import { useRef, useState } from "react";
import { GripVertical, ImagePlus, Loader2, Star, X } from "lucide-react";
import toast from "react-hot-toast";

import { deleteProductImage, uploadProductImage } from "@/lib/aws/upload";

const MAX_IMAGES = 8;

interface PendingUpload {
  tempId: string;
  previewUrl: string;
}

interface ProductImageUploadProps {
  images: string[];
  onChange: (urls: string[]) => void;
  productId: string;
  /** Smaller, for several on one page (one per colour). */
  compact?: boolean;
}

/**
 * Product image manager (AWS S3, A08 Add/Edit Product).
 *
 * Uploads go browser → S3 directly via a pre-signed URL (see lib/aws/upload.ts).
 * Committed S3 URLs live in the parent via `images` / `onChange`; in-flight
 * uploads are tracked locally so each shows an instant preview + spinner.
 */
export default function ProductImageUpload({
  images,
  onChange,
  productId,
  compact = false,
}: ProductImageUploadProps) {
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const totalCount = images.length + pending.length;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) {
      toast.error("Only image files are allowed");
      return;
    }

    const remaining = MAX_IMAGES - totalCount;
    if (remaining <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} images`);
      return;
    }
    const accepted = files.slice(0, remaining);
    if (files.length > remaining) {
      toast.error(`Only ${MAX_IMAGES} images allowed — extra files skipped`);
    }

    await Promise.all(accepted.map((file) => uploadOne(file)));
  };

  const uploadOne = async (file: File) => {
    const tempId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${file.name}-${file.size}-${file.lastModified}`;
    const previewUrl = URL.createObjectURL(file);
    setPending((prev) => [...prev, { tempId, previewUrl }]);

    try {
      const url = await uploadProductImage(file, productId);
      // Append the final S3 URL, then drop the local preview slot.
      onChange([...imagesRef.current, url]);
      removePending(tempId);
    } catch (err) {
      toast.error((err as Error).message || "Upload failed");
      removePending(tempId);
    } finally {
      URL.revokeObjectURL(previewUrl);
    }
  };

  // Keep a live ref so concurrent uploads append to the latest committed list
  // rather than a stale closure value.
  const imagesRef = useRef(images);
  imagesRef.current = images;

  const removePending = (tempId: string) =>
    setPending((prev) => prev.filter((p) => p.tempId !== tempId));

  const handleRemove = async (url: string) => {
    // Optimistically remove from the grid.
    onChange(images.filter((u) => u !== url));
    try {
      await deleteProductImage(url);
    } catch (err) {
      toast.error((err as Error).message || "Could not delete image from storage");
    }
  };

  const handleReorderDrop = (target: number) => {
    if (dragIndex === null || dragIndex === target) {
      setDragIndex(null);
      return;
    }
    const next = [...images];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(target, 0, moved);
    onChange(next);
    setDragIndex(null);
  };

  return (
    <div>
      <input
        ref={fileInput}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        onClick={() => fileInput.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
        }}
        className={`border-2 border-dashed rounded-card flex items-center justify-center cursor-pointer transition-colors ${
          compact ? "gap-3 px-4 py-3" : "flex-col p-8"
        } ${
          dragOver ? "border-accent bg-accent/5" : "border-divider hover:border-primary"
        } ${totalCount >= MAX_IMAGES ? "opacity-50 pointer-events-none" : ""}`}
      >
        <ImagePlus className={`text-text-tertiary ${compact ? "w-5 h-5" : "w-8 h-8 mb-2"}`} />
        <p className={`text-text-secondary font-medium ${compact ? "text-xs" : "text-sm"}`}>
          Drop images here or click to upload
        </p>
        <p className={`text-text-tertiary text-xs ${compact ? "" : "mt-1"}`}>
          PNG, JPG, WEBP up to 5MB · {totalCount}/{MAX_IMAGES}
        </p>
      </div>

      {(images.length > 0 || pending.length > 0) && (
        <div className={`mt-3 grid gap-2 ${compact ? "grid-cols-4 lg:grid-cols-6" : "grid-cols-3"}`}>
          {images.map((url, i) => (
            <div
              key={url}
              draggable
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleReorderDrop(i);
              }}
              className={`relative group rounded-input overflow-hidden bg-surface-variant aspect-square border ${
                dragIndex === i ? "border-accent" : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Product image ${i + 1}`}
                className="w-full h-full object-cover"
              />

              {i === 0 && (
                <span className="absolute bottom-1 left-1 flex items-center gap-1 bg-primary/85 text-white text-[10px] font-medium rounded-pill px-2 py-0.5">
                  <Star className="w-2.5 h-2.5 fill-current" /> Primary
                </span>
              )}

              <span className="absolute top-1 left-1 w-6 h-6 bg-black/50 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-grab">
                <GripVertical className="w-3 h-3" />
              </span>

              <button
                type="button"
                onClick={() => void handleRemove(url)}
                className="absolute top-1 right-1 w-6 h-6 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Remove image"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}

          {pending.map((p) => (
            <div
              key={p.tempId}
              className="relative rounded-input overflow-hidden bg-surface-variant aspect-square"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.previewUrl}
                alt="Uploading…"
                className="w-full h-full object-cover opacity-40"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-accent animate-spin" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
