"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical, ImagePlus, Loader2, Star, X } from "lucide-react";
import toast from "react-hot-toast";

import { ACCEPTED_IMAGE_TYPES, imageFileProblem, uploadImage } from "@/lib/api/uploads";

const MAX_IMAGES = 8;

interface PendingUpload {
  tempId: string;
  previewUrl: string;
}

interface ProductImageUploadProps {
  images: string[];
  onChange: (urls: string[]) => void;
  /** Kept for callers; uploads are no longer keyed by product. */
  productId?: string;
  /** True while any upload is in flight, so the form can hold off saving. */
  onBusyChange?: (busy: boolean) => void;
  /** The file that becomes the first photo, while it is still at hand. */
  onFirstPhoto?: (file: File) => void;
  disabled?: boolean;
  /** Smaller, for several on one page (one per colour). */
  compact?: boolean;
}

/**
 * Product image manager (A08 Add/Edit Product).
 *
 * Each file goes to POST /admin/uploads, which stores it in S3 and returns the
 * public URL — the same route banner images use. It used to PUT straight from
 * the browser to S3 with a pre-signed URL, which only works if the bucket has
 * a CORS rule for the admin's origin, so product uploads failed while banner
 * uploads worked.
 *
 * Removing an image only takes it off this product. It used to delete the S3
 * object at once, which broke the image on the saved product when the edit was
 * then abandoned, and on every duplicate of the product (duplicates share it).
 */
export default function ProductImageUpload({
  images,
  onChange,
  onBusyChange,
  onFirstPhoto,
  disabled = false,
  compact = false,
}: ProductImageUploadProps) {
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Concurrent uploads must append to the latest list, not a stale closure.
  const imagesRef = useRef(images);
  imagesRef.current = images;

  useEffect(() => {
    onBusyChange?.(pending.length > 0);
  }, [pending.length, onBusyChange]);
  // Removed mid-upload (its colour was deleted): nothing here to wait for any more.
  useEffect(() => () => onBusyChange?.(false), [onBusyChange]);

  const totalCount = images.length + pending.length;
  const full = totalCount >= MAX_IMAGES;

  const removePending = (tempId: string) => setPending((prev) => prev.filter((p) => p.tempId !== tempId));

  const uploadOne = async (file: File) => {
    const tempId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`;
    const previewUrl = URL.createObjectURL(file);
    setPending((prev) => [...prev, { tempId, previewUrl }]);
    try {
      const { url } = await uploadImage(file, "product-image");
      const next = [...imagesRef.current, url];
      imagesRef.current = next;
      onChange(next);
    } catch (err) {
      toast.error((err as Error).message || `Couldn't upload ${file.name}`, { duration: 6000 });
    } finally {
      removePending(tempId);
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (disabled || !fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const good: File[] = [];
    for (const f of files) {
      const problem = imageFileProblem(f);
      if (problem) toast.error(problem, { duration: 6000 });
      else good.push(f);
    }
    if (good.length === 0) return;

    const remaining = MAX_IMAGES - totalCount;
    if (remaining <= 0) {
      toast.error(`A product can have up to ${MAX_IMAGES} images. Remove one to add another.`);
      return;
    }
    if (good.length > remaining) {
      toast.error(`Only ${remaining} more image${remaining === 1 ? "" : "s"} fit — the rest were skipped.`);
    }
    if (totalCount === 0) onFirstPhoto?.(good[0]);
    await Promise.all(good.slice(0, remaining).map((file) => uploadOne(file)));
  };

  const handleRemove = (url: string) => onChange(images.filter((u) => u !== url));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div>
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => !disabled && !full && fileInput.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled && !full) {
            e.preventDefault();
            fileInput.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (dragIndex === null) setDragOver(true);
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
        } ${full || disabled ? "opacity-50 pointer-events-none" : ""}`}
      >
        <ImagePlus className={`text-text-tertiary ${compact ? "w-5 h-5" : "w-8 h-8 mb-2"}`} />
        <p className={`text-text-secondary font-medium ${compact ? "text-xs" : "text-sm"}`}>
          {full ? "Image limit reached" : "Drop images here or click to upload"}
        </p>
        <p className={`text-text-tertiary text-xs ${compact ? "" : "mt-1"}`}>
          JPG, PNG or WEBP up to 5 MB · {totalCount}/{MAX_IMAGES}
        </p>
      </div>

      {(images.length > 0 || pending.length > 0) && (
        <>
          <div className={`mt-3 grid gap-2 ${compact ? "grid-cols-4 lg:grid-cols-5" : "grid-cols-3"}`}>
            {images.map((url, i) => (
              <div
                key={url}
                draggable={!disabled}
                onDragStart={() => setDragIndex(i)}
                onDragEnd={() => setDragIndex(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dragIndex !== null) move(dragIndex, i);
                  setDragIndex(null);
                }}
                className={`relative group rounded-input overflow-hidden bg-surface-variant aspect-square border ${
                  dragIndex === i ? "border-accent" : "border-transparent"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Product image ${i + 1}`} className="w-full h-full object-cover" />

                {i === 0 && (
                  <span
                    title="Primary"
                    className="absolute bottom-1 left-1 flex items-center gap-1 bg-primary/85 text-white text-[10px] font-medium rounded-pill px-2 py-0.5"
                  >
                    <Star className="w-2.5 h-2.5 fill-current" /> {!compact && "Primary"}
                  </span>
                )}

                {!disabled && (
                  <>
                    <span className="absolute top-1 left-1 w-6 h-6 bg-black/50 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 transition-opacity cursor-grab">
                      <GripVertical className="w-3 h-3" />
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemove(url)}
                      className="absolute top-1 right-1 w-6 h-6 pointer-coarse:w-9 pointer-coarse:h-9 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 focus:opacity-100 transition-opacity"
                      aria-label={`Remove image ${i + 1}`}
                      title="Remove from this product"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    {images.length > 1 && (
                      <div className="absolute bottom-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => move(i, i - 1)}
                          disabled={i === 0}
                          className="w-6 h-6 pointer-coarse:w-9 pointer-coarse:h-9 bg-black/60 text-white rounded-full flex items-center justify-center disabled:opacity-30"
                          aria-label="Move left"
                          title="Move left"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(i, i + 1)}
                          disabled={i === images.length - 1}
                          className="w-6 h-6 pointer-coarse:w-9 pointer-coarse:h-9 bg-black/60 text-white rounded-full flex items-center justify-center disabled:opacity-30"
                          aria-label="Move right"
                          title="Move right"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}

            {pending.map((p) => (
              <div key={p.tempId} className="relative rounded-input overflow-hidden bg-surface-variant aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.previewUrl} alt="Uploading…" className="w-full h-full object-cover opacity-40" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-accent animate-spin" />
                </div>
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <p className="text-text-tertiary text-xs mt-2">
              {compact
                ? "The first photo is the one customers see first. Drag to reorder."
                : "The first image is the one customers see in lists. Drag to reorder."}
            </p>
          )}
        </>
      )}
    </div>
  );
}
