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
 */

interface PresignResponse {
  uploadUrl: string;
  publicUrl: string;
}

/**
 * Uploads a single image for a product and resolves to its public S3 URL.
 *
 * @param file       The image file selected by the admin.
 * @param productId  The product the image belongs to ("new" for unsaved drafts).
 */
export async function uploadProductImage(file: File, productId: string): Promise<string> {
  // 1. Pre-signed PUT URL from the backend.
  const { uploadUrl, publicUrl } = await post<PresignResponse>(
    "/admin/uploads/presigned-url",
    {
      fileName: file.name,
      fileType: file.type,
      productId,
    },
  );

  // 2. Upload the bytes straight to S3. No Authorization header — the signature
  //    in the URL authorises the PUT, and the Content-Type must match what was
  //    signed.
  const res = await fetch(uploadUrl, {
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

  // 3. The public URL is stable and known up-front.
  return publicUrl;
}

/** Deletes a product image from S3 by its public URL. */
export async function deleteProductImage(imageUrl: string): Promise<void> {
  await del<{ deleted: boolean; key: string }>("/admin/uploads/image", {
    data: { imageUrl },
  });
}
