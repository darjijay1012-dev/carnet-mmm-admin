import { test, expect } from "@playwright/test";

// REQ-022 / REQ-028: RBAC Enforcement (Security). Runs in the "chromium-rbac"
// Playwright project (see playwright.config.ts), which depends on
// "rbac-setup" (tests/auth-staff.setup.ts, logs in as a regular Admin) but
// does NOT auto-apply that storageState at the project level — it's applied
// explicitly here so this file's intent is self-contained and explicit.
test.use({ storageState: "playwright-auth/staffStorageState.json" });

// CONFIRMED SECURITY FINDING (read before changing expected values below):
// components/layout/route-guard.tsx (AdminRouteGuard, wraps every (admin)
// page) only checks "is a JWT cookie present" — it has no role/permission
// logic. There is no middleware.ts at the project root either. Per-screen
// guards only exist on app/(admin)/admin-users/page.tsx (useAdminMe +
// router.replace("/dashboard") if role !== "Super Admin") and on the
// product price-related logic (unrelated). app/(admin)/analytics/page.tsx,
// app/(admin)/zones/page.tsx and app/(admin)/settings/page.tsx have ZERO
// role guard — a regular Admin who navigates directly to those URLs sees
// the full protected content. The tests below assert the REQUIRED
// behavior per REQ-022/REQ-028; the three marked tests are EXPECTED TO FAIL
// against current code, which is the correct outcome — it documents a real,
// reproducible RBAC bug rather than silently passing.

test.describe("RBAC Enforcement (REQ-022, REQ-028) @critical", () => {
  test("Admin Users (/admin-users) — regular Admin is redirected away, never sees the table", async ({ page }) => {
    await page.goto("/admin-users");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("admin users", { exact: false })).toHaveCount(0);
  });

  test("Admin Users link is hidden from the sidebar for a regular Admin", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: "Admin Users" })).toHaveCount(0);
  });

  test("Revenue Analytics (/analytics) — regular Admin should be denied access [CONFIRMED APP BUG: no guard exists, this currently FAILS]", async ({ page }) => {
    await page.goto("/analytics");
    // Required behavior per REQ-022/028: redirect away or show access-denied.
    // Actual behavior: the full Analytics page renders with live KPI data.
    // This assertion is written against the REQUIRED behavior on purpose —
    // see skill.md §6, failures here should be logged as
    // "App Bug (validation): RBAC — /analytics has no Super-Admin guard".
    await expect(page).not.toHaveURL(/\/analytics/);
  });

  test("Delivery Zones (/zones) — regular Admin should be denied access [CONFIRMED APP BUG: no guard exists, this currently FAILS]", async ({ page }) => {
    await page.goto("/zones");
    await expect(page).not.toHaveURL(/\/zones/);
  });

  test("Store Settings (/settings) — regular Admin should be denied access [CONFIRMED APP BUG: no guard exists, this currently FAILS]", async ({ page }) => {
    await page.goto("/settings");
    await expect(page).not.toHaveURL(/\/settings/);
  });

  test("regular Admin CAN access non-Super-Admin screens normally (sanity check the staff account itself works)", async ({ page }) => {
    await page.goto("/orders");
    await expect(page).toHaveURL(/\/orders/);
    await expect(page.getByPlaceholder("Search order ID or customer…")).toBeVisible();
  });
});
