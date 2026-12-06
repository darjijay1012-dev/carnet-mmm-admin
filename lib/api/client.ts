import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";

import { API_BASE_URL } from "./config";
import { adminTokenStore, clearAdminSession, refreshCookie, tokenCookie } from "./cookies";
import { createSessionRefresher } from "./session-core";
import type { IssuedTokens, RefreshCallError } from "./session-core";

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
    async (config: InternalAxiosRequestConfig) => {
      let token = tokenCookie.read();
      // Access cookie gone but the session is still there (e.g. a cookie
      // written by an older build with a 15-minute lifetime): renew first
      // instead of sending an unauthenticated request.
      if (!token && refreshCookie.read() && !isAuthUrl(config.url)) {
        const outcome = await refreshAdminSession();
        if (outcome.kind === "ok") token = outcome.accessToken;
      }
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
      const isAuthCall = isAuthUrl(original?.url);

      if (status === 401 && original && !original.__retried && !isAuthCall) {
        const outcome = await refreshAdminSession();
        if (outcome.kind === "ok") {
          original.__retried = true;
          if (!original.headers) original.headers = new AxiosHeaders();
          (original.headers as AxiosHeaders).set("Authorization", `Bearer ${outcome.accessToken}`);
          return instance.request(original);
        }
        // Only a session the server actually ended logs the admin out. If the
        // server was just unreachable, the request fails and the session stays.
        if (outcome.kind === "rejected") {
          clearAdminSession();
          onSessionExpiredHandler?.();
        }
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

const isAuthUrl = (url?: string) =>
  Boolean(url?.includes("/admin/auth/login") || url?.includes("/admin/auth/refresh"));

/**
 * Renews the access token with the refresh token. Single-flight and tolerant
 * of other tabs and slow servers — see session-core.ts. Bare axios so the
 * call doesn't recurse through the interceptors.
 */
export const refreshAdminSession = createSessionRefresher({
  store: adminTokenStore,
  callRefresh: async (refreshToken) => {
    try {
      const resp = await axios.post<ApiEnvelope<IssuedTokens>>(
        `${API_BASE_URL}/admin/auth/refresh`,
        { refreshToken },
        // Generous: a cold-starting server must not read as a dead session.
        { timeout: 60_000, headers: { "x-platform": "admin-web" } },
      );
      return resp.data?.data;
    } catch (err) {
      const status = axios.isAxiosError(err) ? (err.response?.status ?? 0) : 0;
      throw { status } satisfies RefreshCallError;
    }
  },
});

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
