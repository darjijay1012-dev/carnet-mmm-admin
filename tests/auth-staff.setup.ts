import { test as setup, expect } from "@playwright/test";

const STAFF_ADMIN_EMAIL = process.env.STAFF_ADMIN_EMAIL;
const STAFF_ADMIN_PASSWORD = process.env.STAFF_ADMIN_PASSWORD;

setup("authenticate as regular admin (RBAC)", async ({ page }) => {
  if (!STAFF_ADMIN_EMAIL || !STAFF_ADMIN_PASSWORD) {
    throw new Error(
      "STAFF_ADMIN_EMAIL and STAFF_ADMIN_PASSWORD must be set in .env (see .env.example)"
    );
  }

  await page.goto("/login");
  await page.getByPlaceholder("murtuza@carnet.in").fill(STAFF_ADMIN_EMAIL);
  await page.getByPlaceholder("••••••••••").fill(STAFF_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign In to Admin Panel" }).click();

  await page.waitForURL("**/dashboard");
  await expect(page).toHaveURL(/\/dashboard/);

  await page.context().storageState({ path: "playwright-auth/staffStorageState.json" });
});
