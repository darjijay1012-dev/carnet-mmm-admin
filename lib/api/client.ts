import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";

import { API_BASE_URL } from "./config";
import { clearAdminSession, refreshCookie, tokenCookie } from "./cookies";

/**
 * Backend success envelope (admin):
 *   200/201 → { data, page?, meta? }
 * Error envelope:
 *   4xx/5xx → { error: { code, message, field?, details? }, requestId }
 */
export interface PageMeta {
  cursor?: string | null;
  hasMore?: boolean;
  limit?: number;
  page?: number;
  total?: number;
  totalPages?: number;
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: PageMeta;
  page?: PageMeta;
  facets?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly field?: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(args: {
    code: string;
    message: string;
    status: number;
    field?: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(args.message);
    this.code = args.code;
    this.status = args.status;
    this.field = args.field;
    this.details = args.details;
    this.requestId = args.requestId;
  }
}

/** Used by route guards / 401 handlers to bounce the admin back to login. */
let onSessionExpiredHandler: (() => void) | null = null;
export function setOnAdminSessionExpired(fn: (() => void) | null) {
  onSessionExpiredHandler = fn;
}

function buildClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 20_000,
    headers: { "x-platform": "admin-web" },
  });

  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = tokenCookie.read();
      if (token) {
        if (!config.headers) config.headers = new AxiosHeaders();
        (config.headers as AxiosHeaders).set("Authorization", `Bearer ${token}`);
      }
      return config;
    },
  );

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError<{ error?: { code?: string; message?: string; field?: string; details?: unknown } ; requestId?: string }>) => {
      const original = error.config as
        | (InternalAxiosRequestConfig & { __retried?: boolean })
        | undefined;
      const status = error.response?.status ?? 0;
      const isAuthCall =
        original?.url?.includes("/admin/auth/login") ||
        original?.url?.includes("/admin/auth/refresh");

      if (status === 401 && original && !original.__retried && !isAuthCall) {
        const refreshed = await tryRefresh();
        if (refreshed) {
          original.__retried = true;
          if (!original.headers) original.headers = new AxiosHeaders();
          (original.headers as AxiosHeaders).set("Authorization", `Bearer ${refreshed}`);
          return instance.request(original);
        }
        clearAdminSession();
        onSessionExpiredHandler?.();
      }

      const payload = error.response?.data;
      const err = payload?.error;
      throw new ApiError({
        code: err?.code ?? (status === 0 ? "NETWORK" : "UNKNOWN"),
        message:
          err?.message ??
          (status === 0
            ? "Cannot reach the server. Check your network."
            : error.message || "Something went wrong"),
        status,
        field: err?.field,
        details: err?.details,
        requestId: payload?.requestId,
      });
    },
  );

  return instance;
}

let _client: AxiosInstance | null = null;
export function api(): AxiosInstance {
  if (!_client) _client = buildClient();
  return _client;
}

/** Bare axios for the refresh call so we don't recurse through interceptors. */
async function tryRefresh(): Promise<string | null> {
  const refreshToken = refreshCookie.read();
  if (!refreshToken) return null;
  try {
    const resp = await axios.post<ApiEnvelope<{ accessToken: string; refreshToken: string; accessExpiresIn: number; refreshExpiresIn: number }>>(
      `${API_BASE_URL}/admin/auth/refresh`,
      { refreshToken },
      { timeout: 15_000 },
    );
    const data = resp.data?.data;
    if (!data?.accessToken) return null;
    tokenCookie.write(data.accessToken, data.accessExpiresIn || 60 * 30);
    if (data.refreshToken) {
      refreshCookie.write(data.refreshToken, data.refreshExpiresIn || 60 * 60 * 24 * 7);
    }
    return data.accessToken;
  } catch {
    return null;
  }
}

/** Unwraps `{ data: ... }` envelope and returns just the payload. */
export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const resp = await api().get<ApiEnvelope<T>>(url, config);
  return resp.data.data;
}

/** Returns the full envelope (data + page meta) for paginated reads. */
export async function getPaged<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<ApiEnvelope<T>> {
  const resp = await api().get<ApiEnvelope<T>>(url, config);
  return resp.data;
}

export async function post<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const resp = await api().post<ApiEnvelope<T>>(url, body, config);
  return resp.data.data;
}

export async function patch<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const resp = await api().patch<ApiEnvelope<T>>(url, body, config);
  return resp.data.data;
}

export async function put<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const resp = await api().put<ApiEnvelope<T>>(url, body, config);
  return resp.data.data;
}

export async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const resp = await api().delete<ApiEnvelope<T>>(url, config);
  return resp.data.data;
}

/**
 * POST that streams its response back to the browser as a file download.
 * All admin exports use POST (orders, customers, inventory, payments, analytics).
 */
export async function postDownload(
  url: string,
  body: unknown,
  filename: string,
): Promise<void> {
  const resp = await api().post(url, body, { responseType: "blob" });
  const blob = resp.data as Blob;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
