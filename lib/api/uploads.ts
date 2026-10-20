import { ApiEnvelope, api } from "./client";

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

/**
 * Image upload — multipart POST to the backend, which proxies to S3 and
 * returns the public URL.  Used by Add/Edit Product, Banners, etc.
 */
export async function uploadImage(
  file: File,
  purpose: UploadPurpose = "product-image",
): Promise<UploadedFile> {
  const form = new FormData();
  form.append("file", file);
  form.append("purpose", purpose);
  const resp = await api().post<ApiEnvelope<UploadedFile>>("/admin/uploads", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return resp.data.data;
}
