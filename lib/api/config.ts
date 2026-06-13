/**
 * Resolves the Carnet backend base URL.
 *
 * Backend reality (from carnet_backend/.env):
 *   - PORT: 4000
 *   - API_PREFIX: /v1
 * So the full base for admin calls is e.g. http://localhost:4000/v1
 *
 * Override with NEXT_PUBLIC_API_BASE_URL / NEXT_PUBLIC_API_PREFIX env vars.
 */
const host =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://carnet-mmm-backend-production.up.railway.app";
const prefix = process.env.NEXT_PUBLIC_API_PREFIX ?? "/v1";

export const API_HOST = host.replace(/\/$/, "");
export const API_PREFIX = prefix.startsWith("/") ? prefix : `/${prefix}`;
export const API_BASE_URL = `${API_HOST}${API_PREFIX}`;

/** Cookie name used to persist the admin access token in the browser. */
export const ADMIN_TOKEN_COOKIE = "hh_admin_token";
export const ADMIN_REFRESH_COOKIE = "hh_admin_refresh";
