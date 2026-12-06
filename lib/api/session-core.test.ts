import { test } from "node:test";
import assert from "node:assert/strict";

import {
  createSessionRefresher,
  DEFAULT_SESSION_SEC,
  hasSession,
  storeTokens,
} from "./session-core.ts";
import type { IssuedTokens, TokenStore } from "./session-core.ts";

/** Regression tests for "admin gets logged out — must stay signed in 2 days". */

const TWO_DAYS = 172800;

function memoryStore(initial: { access?: string; refresh?: string } = {}) {
  const s = {
    access: initial.access ?? null as string | null,
    refresh: initial.refresh ?? null as string | null,
    accessMaxAge: 0,
    refreshMaxAge: 0,
    cleared: 0,
  };
  const store: TokenStore = {
    readAccess: () => s.access,
    readRefresh: () => s.refresh,
    writeAccess: (t, age) => { s.access = t; s.accessMaxAge = age; },
    writeRefresh: (t, age) => { s.refresh = t; s.refreshMaxAge = age; },
    clear: () => { s.access = null; s.refresh = null; s.cleared++; },
  };
  return { s, store };
}

const noSleep = async () => {};

test("TC-SES-01 login cookies live for the whole 2-day session, not 15 minutes", () => {
  const { s, store } = memoryStore();
  storeTokens(store, { accessToken: "a1", refreshToken: "r1", accessExpiresIn: 900, refreshExpiresIn: TWO_DAYS });
  assert.equal(s.accessMaxAge, TWO_DAYS, "access cookie must not expire after 900s");
  assert.equal(s.refreshMaxAge, TWO_DAYS);
});

test("TC-SES-02 missing session length falls back to 2 days", () => {
  const { s, store } = memoryStore();
  storeTokens(store, { accessToken: "a1", refreshToken: "r1" });
  assert.equal(DEFAULT_SESSION_SEC, TWO_DAYS);
  assert.equal(s.accessMaxAge, TWO_DAYS);
});

test("TC-SES-03 refresh cookie alone still counts as a session", () => {
  assert.equal(hasSession(memoryStore({ refresh: "r1" }).store), true);
  assert.equal(hasSession(memoryStore().store), false);
});

test("TC-SES-04 concurrent 401s share ONE refresh call", async () => {
  const { s, store } = memoryStore({ access: "old", refresh: "r1" });
  let calls = 0;
  const refresh = createSessionRefresher({
    store,
    sleep: noSleep,
    callRefresh: async (rt) => {
      calls++;
      assert.equal(rt, "r1");
      await new Promise((r) => setTimeout(r, 10));
      return { accessToken: "a2", refreshToken: "r2", refreshExpiresIn: 1000 };
    },
  });
  const results = await Promise.all([refresh(), refresh(), refresh(), refresh(), refresh()]);
  assert.equal(calls, 1, "the backend must see a single rotation");
  for (const r of results) assert.deepEqual(r, { kind: "ok", accessToken: "a2" });
  assert.equal(s.refresh, "r2");
  assert.equal(s.cleared, 0);
});

test("TC-SES-05 a later refresh after the first finishes makes a new call", async () => {
  const { store } = memoryStore({ refresh: "r1" });
  let n = 0;
  const refresh = createSessionRefresher({
    store, sleep: noSleep,
    callRefresh: async () => { n++; return { accessToken: `a${n}`, refreshToken: `r${n + 1}` }; },
  });
  await refresh();
  await refresh();
  assert.equal(n, 2);
});

test("TC-SES-06 server unreachable / timeout does NOT end the session", async () => {
  const { s, store } = memoryStore({ access: "a1", refresh: "r1" });
  const refresh = createSessionRefresher({
    store, sleep: noSleep,
    callRefresh: async () => { throw { status: 0 }; },
  });
  assert.deepEqual(await refresh(), { kind: "unavailable" });
  assert.equal(s.refresh, "r1");
  assert.equal(s.cleared, 0);
});

test("TC-SES-07 server 5xx does NOT end the session", async () => {
  const { store } = memoryStore({ refresh: "r1" });
  const refresh = createSessionRefresher({ store, sleep: noSleep, callRefresh: async () => { throw { status: 503 }; } });
  assert.deepEqual(await refresh(), { kind: "unavailable" });
});

test("TC-SES-08 a genuinely expired/revoked session (401) is rejected", async () => {
  const { store } = memoryStore({ refresh: "r1" });
  const refresh = createSessionRefresher({ store, sleep: noSleep, callRefresh: async () => { throw { status: 401 }; } });
  assert.deepEqual(await refresh(), { kind: "rejected" });
});

test("TC-SES-08b malformed refresh token (400) is rejected, not retried forever", async () => {
  const { store } = memoryStore({ refresh: "garbage" });
  const refresh = createSessionRefresher({ store, sleep: noSleep, callRefresh: async () => { throw { status: 400 }; } });
  assert.deepEqual(await refresh(), { kind: "rejected" });
});

test("TC-SES-08c rate limited (429) / request timeout (408) keep the session", async () => {
  for (const status of [429, 408]) {
    const { store } = memoryStore({ refresh: "r1" });
    const refresh = createSessionRefresher({ store, sleep: noSleep, callRefresh: async () => { throw { status }; } });
    assert.deepEqual(await refresh(), { kind: "unavailable" }, `status ${status}`);
  }
});

test("TC-SES-09another tab rotated the token first: pick up its tokens, stay signed in", async () => {
  const { s, store } = memoryStore({ access: "a1", refresh: "r1" });
  const refresh = createSessionRefresher({
    store,
    sleep: async () => {
      // Meanwhile tab B's successful refresh writes the shared cookies.
      s.access = "aB";
      s.refresh = "rB";
    },
    callRefresh: async () => { throw { status: 401 }; }, // r1 already rotated by tab B
  });
  assert.deepEqual(await refresh(), { kind: "ok", accessToken: "aB" });
});

test("TC-SES-10 no refresh cookie at all is rejected without calling the server", async () => {
  const { store } = memoryStore();
  let called = false;
  const refresh = createSessionRefresher({ store, sleep: noSleep, callRefresh: async (): Promise<IssuedTokens> => { called = true; return { accessToken: "x" }; } });
  assert.deepEqual(await refresh(), { kind: "rejected" });
  assert.equal(called, false);
});

test("TC-SES-11 successful refresh renews cookies for the remaining session", async () => {
  const { s, store } = memoryStore({ access: "a1", refresh: "r1" });
  const refresh = createSessionRefresher({
    store, sleep: noSleep,
    callRefresh: async () => ({ accessToken: "a2", refreshToken: "r2", accessExpiresIn: 900, refreshExpiresIn: 90000 }),
  });
  await refresh();
  assert.equal(s.access, "a2");
  assert.equal(s.accessMaxAge, 90000);
  assert.equal(s.refreshMaxAge, 90000);
});
