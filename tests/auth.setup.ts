import { test as setup, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

setup("authenticate as super admin", async ({ page }) => {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env (see .env.example)"
    );
  }

  await page.goto("/login");
  await page.getByPlaceholder("murtuza@carnet.in").fill(ADMIN_EMAIL);
  await page.getByPlaceholder("••••••••••").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign In to Admin Panel" }).click();

  await page.waitForURL("**/dashboard");
  await expect(page).toHaveURL(/\/dashboard/);

  await page.context().storageState({ path: "playwright-auth/storageState.json" });
});
