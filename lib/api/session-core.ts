/**
 * Admin session keeping, free of axios/Next imports so it can be unit-tested.
 *
 * An admin session lasts ADMIN_SESSION_TTL on the backend (2 days). The access
 * token inside it expires every 15 minutes and is renewed in the background
 * with the refresh token; the admin should only ever see the login page when
 * the session itself has ended or was revoked. Three things used to log
 * admins out early, and each is handled here:
 *
 *  1. The access-token cookie was written with the access token's 15-minute
 *     lifetime, so after 15 idle minutes the cookie vanished and the route
 *     guard sent the admin to /login although the session was valid.
 *     → Both cookies now live for the whole session (`storeTokens`).
 *  2. Several requests failing with 401 together each started a refresh with
 *     the same refresh token. The backend rotates it on first use, rejects the
 *     rest as revoked, and a rejected refresh logged the admin out.
 *     → One refresh at a time (`refresh` is single-flight), and a rejection
 *     after another tab rotated the token picks up that tab's new tokens.
 *  3. A slow or unreachable server (Render cold start) failed the refresh and
 *     was treated as an expired session.
 *     → Only a definite refusal (4xx) from the refresh endpoint ends the
 *     session; timeouts, 5xx and rate limits keep it.
 */

export interface TokenStore {
  readAccess(): string | null;
  readRefresh(): string | null;
  writeAccess(token: string, maxAgeSec: number): void;
  writeRefresh(token: string, maxAgeSec: number): void;
  clear(): void;
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken?: string;
  accessExpiresIn?: number;
  refreshExpiresIn?: number;
}

/** What the refresh endpoint call reports when it fails. */
export interface RefreshCallError {
  /** HTTP status, or 0 when the server could not be reached / timed out. */
  status: number;
}

export type RefreshOutcome =
  | { kind: "ok"; accessToken: string }
  /** The server said the session is over (revoked, expired, admin disabled). */
  | { kind: "rejected" }
  /** The server could not answer. The session may well still be valid. */
  | { kind: "unavailable" };

/** Default admin session length if the server omits it (2 days). */
export const DEFAULT_SESSION_SEC = 60 * 60 * 24 * 2;

/**
 * Persist a freshly issued pair. The access cookie deliberately outlives the
 * access token: the cookie only says "this browser has a session"; an expired
 * token in it is renewed on the next 401.
 */
export function storeTokens(store: TokenStore, t: IssuedTokens) {
  const sessionSec = t.refreshExpiresIn && t.refreshExpiresIn > 0 ? t.refreshExpiresIn : DEFAULT_SESSION_SEC;
  store.writeAccess(t.accessToken, sessionSec);
  if (t.refreshToken) store.writeRefresh(t.refreshToken, sessionSec);
}

/** True if this browser holds anything that could still be a live session. */
export function hasSession(store: TokenStore): boolean {
  return Boolean(store.readAccess() || store.readRefresh());
}

/**
 * The server answered and refused this refresh token (revoked, expired,
 * malformed → 400, admin disabled → 401/403). 408/429 are "try later", and
 * 5xx / 0 (timeout, offline, cold start) mean the server couldn't answer.
 */
const isRejection = (status: number) =>
  status >= 400 && status < 500 && status !== 408 && status !== 429;

export function createSessionRefresher(deps: {
  store: TokenStore;
  callRefresh: (refreshToken: string) => Promise<IssuedTokens>;
  /** Waits before re-checking for another tab's rotation; injectable for tests. */
  sleep?: (ms: number) => Promise<void>;
  otherTabGraceMs?: number;
}) {
  const { store, callRefresh } = deps;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const graceMs = deps.otherTabGraceMs ?? 1500;
  let inflight: Promise<RefreshOutcome> | null = null;

  const rotatedElsewhere = (presented: string): RefreshOutcome | null => {
    const current = store.readRefresh();
    const access = store.readAccess();
    if (current && current !== presented && access) return { kind: "ok", accessToken: access };
    return null;
  };

  async function run(): Promise<RefreshOutcome> {
    const presented = store.readRefresh();
    if (!presented) return { kind: "rejected" };
    try {
      const tokens = await callRefresh(presented);
      if (!tokens?.accessToken) return { kind: "unavailable" };
      storeTokens(store, tokens);
      return { kind: "ok", accessToken: tokens.accessToken };
    } catch (err) {
      const status = (err as RefreshCallError)?.status ?? 0;
      // Another tab may have used this same refresh token a moment earlier.
      // Its new tokens land in the shared cookies — use them, don't log out.
      const fromOtherTab = rotatedElsewhere(presented);
      if (fromOtherTab) return fromOtherTab;
      if (!isRejection(status)) return { kind: "unavailable" };
      await sleep(graceMs);
      return rotatedElsewhere(presented) ?? { kind: "rejected" };
    }
  }

  /** Single-flight: concurrent callers share one refresh request. */
  return function refresh(): Promise<RefreshOutcome> {
    if (!inflight) {
      inflight = run().finally(() => {
        inflight = null;
      });
    }
    return inflight;
  };
}
