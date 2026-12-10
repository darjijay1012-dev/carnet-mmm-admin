import { ApiEnvelope, ApiError, api } from "./client";

export interface UploadedFile {
  url: string;
  key: string;
  contentType?: string;
  bytes?: number;
}

/**
 * What the image is for. The backend keys the S3 prefix off this and rejects
 * anything outside the list (`uploads.service.js` → `VALID_PURPOSES`), so the
 * values here must stay in step with it.
 */
export type UploadPurpose =
  | "product-image"
  | "banner"
  | "notification-image"
  | "category-icon"
  | "review-attachment"
  | "return-proof"
  | "avatar";

/** What the backend accepts (upload.middleware.js → ALLOWED_IMAGE_MIME). */
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Checks a picked file before it is sent, so the admin gets a clear reason
 * instead of a server error. Returns null when the file is fine.
 */
export function imageFileProblem(file: File): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    if (/heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)) {
      return `${file.name}: iPhone HEIC photos aren't supported — export it as JPG first.`;
    }
    return `${file.name}: only JPG, PNG or WEBP images can be uploaded.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `${file.name} is ${(file.size / 1024 / 1024).toFixed(1)} MB — images must be 5 MB or smaller.`;
  }
  return null;
}

const IS_DEV = process.env.NODE_ENV !== "production";

/** The placeholder URL a backend without S3 credentials hands back. */
const isStubUrl = (url: string | undefined) => !url || /example\.invalid/i.test(url);

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Couldn't read the file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Image upload — multipart POST to the backend, which stores the file in S3
 * and returns its public URL. Used by Add/Edit Product, Banners, etc.
 *
 * Going through the backend (rather than a pre-signed browser → S3 PUT) means
 * the bucket needs no CORS rules: product images used the pre-signed route and
 * failed in the browser while banner uploads, which used this one, worked.
 */
export async function uploadImage(
  file: File,
  purpose: UploadPurpose = "product-image",
): Promise<UploadedFile> {
  const problem = imageFileProblem(file);
  if (problem) throw new ApiError({ code: "VALIDATION_ERROR", message: problem, status: 400, field: "file" });

  const form = new FormData();
  form.append("file", file);
  form.append("purpose", purpose);
  // No explicit Content-Type: the browser must add the multipart boundary.
  // Generous timeout: a 5 MB photo on a slow connection takes a while.
  const resp = await api().post<ApiEnvelope<UploadedFile>>("/admin/uploads", form, { timeout: 120_000 });
  const uploaded = resp.data.data;

  if (isStubUrl(uploaded?.url)) {
    // Backend has no S3 credentials. Locally, keep the image inline so the
    // form stays usable; in production that URL would be a broken image.
    if (IS_DEV) return { ...uploaded, url: await fileToDataUrl(file) };
    throw new ApiError({
      code: "STORAGE_NOT_CONFIGURED",
      message: "Image storage isn't set up on the server (AWS / S3 settings). Ask your developer to configure it.",
      status: 503,
    });
  }
  return uploaded;
}
