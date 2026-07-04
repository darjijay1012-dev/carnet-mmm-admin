import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

// Playwright runs as its own Node process and does NOT get Next.js's automatic
// .env/.env.local loading, so ADMIN_EMAIL etc. must be loaded explicitly here.
// We load .env only (not .env.local) so there's a single, unambiguous source for
// test credentials — see manual-test-cases.md / traceability.md for why.
loadEnv({ path: ".env", override: true });

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  // Capped at 4: this suite hits one real local backend/DB, not a mocked
  // API — the full default worker count (CPU-core-based) was saturating it
  // under parallel CRUD load, producing assertion timeouts that looked like
  // app bugs but were really backend contention.
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: 2,
  reporter: [["html", { outputFolder: "playwright-report", open: "never" }], ["list"]],
  expect: {
    // Bumped from the 5000ms default — headroom for live-backend latency
    // under parallel load, while still failing fast on genuinely broken UI.
    timeout: 8_000,
  },
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      // Super Admin login only. Kept separate from rbac-setup so that filtering
      // out @rbac tests also avoids triggering the staff login as a dependency —
      // Playwright always runs a project's full dependency chain regardless of
      // --grep/--grep-invert, so the split has to happen at the project level.
      name: "setup",
      testMatch: "auth.setup.ts",
    },
    {
      // Regular Admin (RBAC) login only. Nothing in the default "chromium"
      // project depends on this, so --grep-invert "@rbac" skips it entirely.
      name: "rbac-setup",
      testMatch: "auth-staff.setup.ts",
    },
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "playwright-auth/storageState.json",
      },
      dependencies: ["setup"],
      testIgnore: "**/rbac.spec.ts",
    },
    {
      // rbac.spec.ts lives in its own project so it only pulls in rbac-setup
      // (and therefore the staff account) when actually selected to run.
      name: "chromium-rbac",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["rbac-setup"],
      testMatch: "**/rbac.spec.ts",
    },
  ],
});
