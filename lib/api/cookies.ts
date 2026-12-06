import { ADMIN_REFRESH_COOKIE, ADMIN_TOKEN_COOKIE } from "./config";
import type { TokenStore } from "./session-core";

const isBrowser = () => typeof document !== "undefined";

function read(name: string): string | null {
  if (!isBrowser()) return null;
  const match = document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

function write(name: string, value: string, maxAgeSeconds: number) {
  if (!isBrowser()) return;
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "path=/",
    `max-age=${maxAgeSeconds}`,
    "SameSite=Lax",
  ];
  if (window.location.protocol === "https:") parts.push("Secure");
  document.cookie = parts.join("; ");
}

function clear(name: string) {
  if (!isBrowser()) return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

export const tokenCookie = {
  read: () => read(ADMIN_TOKEN_COOKIE),
  write: (token: string, ttlSec: number) =>
    write(ADMIN_TOKEN_COOKIE, token, ttlSec),
  clear: () => clear(ADMIN_TOKEN_COOKIE),
};

export const refreshCookie = {
  read: () => read(ADMIN_REFRESH_COOKIE),
  write: (token: string, ttlSec: number) =>
    write(ADMIN_REFRESH_COOKIE, token, ttlSec),
  clear: () => clear(ADMIN_REFRESH_COOKIE),
};

export function clearAdminSession() {
  tokenCookie.clear();
  refreshCookie.clear();
}

/** The cookie pair as the store session-core.ts works against. */
export const adminTokenStore: TokenStore = {
  readAccess: tokenCookie.read,
  readRefresh: refreshCookie.read,
  writeAccess: tokenCookie.write,
  writeRefresh: refreshCookie.write,
  clear: clearAdminSession,
};
