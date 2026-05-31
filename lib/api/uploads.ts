import { ApiEnvelope, api } from "./client";

export interface UploadedFile {
  url: string;
  key: string;
  contentType?: string;
  bytes?: number;
}

/**
 * Image upload — multipart POST to the backend, which proxies to S3 / Firebase
 * Storage and returns the public URL.  Used by Add/Edit Product, Banners, etc.
 */
export async function uploadImage(file: File, folder = "products"): Promise<UploadedFile> {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);
  const resp = await api().post<ApiEnvelope<UploadedFile>>("/admin/uploads", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return resp.data.data;
}
