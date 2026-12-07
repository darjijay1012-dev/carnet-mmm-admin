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
// No hardcoded production fallback: a baked-in host keeps "working" after the
// backend moves (Render → Railway) and then fails silently once the old host
// is switched off. Production builds must name the API explicitly (Vercel →
// Settings → Environment Variables); local dev defaults to this machine.
const configuredHost = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
if (!configuredHost && process.env.NODE_ENV === "production") {
  throw new Error(
    "NEXT_PUBLIC_API_BASE_URL is not set. Set it to the backend origin " +
      "(e.g. https://api.example.com) in the hosting provider's environment variables and rebuild.",
  );
}
const host = configuredHost || "http://localhost:4000";
const prefix = process.env.NEXT_PUBLIC_API_PREFIX ?? "/v1";

export const API_HOST = host.replace(/\/$/, "");
export const API_PREFIX = prefix.startsWith("/") ? prefix : `/${prefix}`;
export const API_BASE_URL = `${API_HOST}${API_PREFIX}`;

/** Cookie name used to persist the admin access token in the browser. */
export const ADMIN_TOKEN_COOKIE = "hh_admin_token";
export const ADMIN_REFRESH_COOKIE = "hh_admin_refresh";
