import { ApiError, del, post } from "../api/client";

/**
 * AWS S3 product-image uploads (no Firebase).
 *
 * Flow:
 *   1. Ask the backend for a short-lived pre-signed PUT URL.
 *   2. PUT the file bytes DIRECTLY from the browser to S3 (never through our API).
 *   3. Persist the returned public S3 URL on the product.
 *
 * The backend signs the URL with bucket-scoped IAM credentials; see
 * SETUP_AWS_S3.md for bucket / CORS configuration.
 *
 * DEV FALLBACK: if the backend isn't wired to real S3 yet it returns a stub
 * presign (e.g. `https://example.invalid/...?fake=1`), which cannot be PUT to.
 * In development we detect that — or any presign/PUT failure — and embed the
 * image as a self-contained data URL so the admin UI stays usable without S3.
 * In production these paths still throw so real misconfigurations surface.
 */

interface PresignResponse {
  uploadUrl: string;
  publicUrl: string;
}

const IS_DEV = process.env.NODE_ENV !== "production";

/** A presign the backend hands back when S3 isn't actually configured. */
function isStubUploadUrl(url: string | undefined): boolean {
  if (!url) return true;
  return /example\.invalid/i.test(url) || /[?&]fake=1(?:&|$)/.test(url);
}

/** Reads a File into a base64 data URL (used only for the local dev fallback). */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads a single image for a product and resolves to its public S3 URL.
 *
 * @param file       The image file selected by the admin.
 * @param productId  The product the image belongs to ("new" for unsaved drafts).
 */
export async function uploadProductImage(file: File, productId: string): Promise<string> {
  // 1. Pre-signed PUT URL from the backend.
  let presign: PresignResponse;
  try {
    presign = await post<PresignResponse>("/admin/uploads/presigned-url", {
      fileName: file.name,
      fileType: file.type,
      productId,
    });
  } catch (err) {
    // Presign endpoint unavailable (backend down / not implemented) — in dev,
    // keep the image locally so the form still works.
    if (IS_DEV) return fileToDataUrl(file);
    throw err;
  }

  // Backend returned a dev placeholder (no real S3) — don't attempt the doomed
  // PUT to a non-resolvable host; embed the image locally instead.
  if (isStubUploadUrl(presign.uploadUrl)) {
    if (IS_DEV) return fileToDataUrl(file);
    throw new ApiError({
      code: "UPLOAD_NOT_CONFIGURED",
      message: "Image storage is not configured on the server.",
      status: 500,
    });
  }

  // 2. Upload the bytes straight to S3. No Authorization header — the signature
  //    in the URL authorises the PUT, and the Content-Type must match what was
  //    signed.
  try {
    const res = await fetch(presign.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!res.ok) {
      throw new ApiError({
        code: "S3_UPLOAD_FAILED",
        message: `Upload to storage failed (${res.status})`,
        status: res.status,
      });
    }
  } catch (err) {
    // Network/CORS failure reaching storage — in dev, fall back to local preview.
    if (IS_DEV) return fileToDataUrl(file);
    throw err;
  }

  // 3. The public URL is stable and known up-front.
  return presign.publicUrl;
}

/** Deletes a product image from S3 by its public URL. */
export async function deleteProductImage(imageUrl: string): Promise<void> {
  // Locally-embedded dev images (data:/blob:) have no S3 object to delete.
  if (imageUrl.startsWith("data:") || imageUrl.startsWith("blob:")) return;
  await del<{ deleted: boolean; key: string }>("/admin/uploads/image", {
    data: { imageUrl },
  });
}
