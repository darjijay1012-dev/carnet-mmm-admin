import { test, expect } from "@playwright/test";
import { SettingsPage } from "../pages/settings.page";

// REQ-021: Store Settings (A20) — 6 tabs sharing one `draft` object and one
// Save button whose label changes per active tab. Nominally Super-Admin-only
// (tested here as Super Admin; RBAC-denied case is covered in rbac.spec.ts).
test.describe("Store Settings (REQ-021) @regression", () => {
  test("all 6 tabs render and switch correctly @smoke", async ({ page }) => {
    const settings = new SettingsPage(page);
    await settings.goto();
    await settings.openTab("General");
    await expect(settings.storeNameInput).toBeVisible();
    await settings.openTab("Payments");
    await expect(settings.razorpayKeyIdInput).toBeVisible();
    await settings.openTab("Shipping");
    await expect(settings.shiprocketTokenInput).toBeVisible();
    await settings.openTab("Notifications");
    await expect(settings.fcmServerKeyInput).toBeVisible();
    await settings.openTab("Tax");
    await expect(settings.gstNumberInput).toBeVisible();
    await settings.openTab("Advanced");
    await expect(settings.maintenanceMessageInput).toBeVisible();
  });

  test("Save button label changes to reflect the active tab", async ({ page }) => {
    const settings = new SettingsPage(page);
    await settings.goto();
    await settings.openTab("General");
    await expect(settings.saveButton).toHaveText("Save General");
    await settings.openTab("Shipping");
    await expect(settings.saveButton).toHaveText("Save Shipping");
    await settings.openTab("Tax");
    await expect(settings.saveButton).toHaveText("Save Tax");
  });

  test("saving the General tab persists Store Name and shows a confirmation toast @critical", async ({ page }) => {
    const settings = new SettingsPage(page);
    const storeName = `TEST_Store_${Date.now()}`;
    await settings.goto();
    await settings.openTab("General");
    await settings.storeNameInput.fill(storeName);
    await settings.save();
    await settings.expectToast("General settings saved");
    await page.reload();
    await settings.openTab("General");
    await expect(settings.storeNameInput).toHaveValue(storeName, { timeout: 10_000 });
  });

  test("Test Razorpay button fires and resolves to either a success or failure toast", async ({ page }) => {
    const settings = new SettingsPage(page);
    await settings.goto();
    await settings.openTab("Payments");
    await settings.testRazorpayButton.click();
    await expect(
      page.getByText(/OK|Test failed|failed/i)
    ).toBeVisible({ timeout: 15_000 });
  });

  test("Test Shiprocket button fires and resolves to either a success or failure toast", async ({ page }) => {
    const settings = new SettingsPage(page);
    await settings.goto();
    await settings.openTab("Shipping");
    await settings.testShiprocketButton.click();
    await expect(
      page.getByText(/OK|Test failed|failed/i)
    ).toBeVisible({ timeout: 15_000 });
  });

  test("Maintenance Mode toggle on the Advanced tab flips state", async ({ page }) => {
    const settings = new SettingsPage(page);
    await settings.goto();
    await settings.openTab("Advanced");
    const before = await settings.maintenanceModeToggle.getAttribute("class");
    await settings.maintenanceModeToggle.click();
    const after = await settings.maintenanceModeToggle.getAttribute("class");
    expect(before).not.toEqual(after);
  });

  test.describe("Cross-tab unsaved-changes behavior (REQ-021 acceptance criteria)", () => {
    test("editing a field on one tab and switching tabs does NOT discard the unsaved edit when returning", async ({ page }) => {
      // All 6 tabs read/write a single `draft` state object
      // (app/(admin)/settings/page.tsx: `merge()` patches `draft[section]`).
      // Switching tabs only changes which section renders — it never resets
      // `draft` — so an unsaved edit on General must survive a visit to
      // Shipping and back, even before clicking Save.
      const settings = new SettingsPage(page);
      const storeName = `TEST_Unsaved_${Date.now()}`;
      await settings.goto();
      await settings.openTab("General");
      await settings.storeNameInput.fill(storeName);

      await settings.openTab("Shipping");
      await expect(settings.shiprocketTokenInput).toBeVisible();

      await settings.openTab("General");
      await expect(settings.storeNameInput).toHaveValue(storeName);
    });

    test("an unsaved edit on Payments survives navigating through Notifications and Tax tabs", async ({ page }) => {
      const settings = new SettingsPage(page);
      const keyId = `TEST_rzp_key_${Date.now()}`;
      await settings.goto();
      await settings.openTab("Payments");
      await settings.razorpayKeyIdInput.fill(keyId);

      await settings.openTab("Notifications");
      await settings.openTab("Tax");
      await settings.openTab("Payments");

      await expect(settings.razorpayKeyIdInput).toHaveValue(keyId);
    });

    test("saving one tab does not wipe an unsaved edit sitting in another tab's draft", async ({ page }) => {
      const settings = new SettingsPage(page);
      const storeName = `TEST_CrossSave_${Date.now()}`;
      const smsSenderId = `TEST_SMS_${Date.now()}`;
      await settings.goto();

      await settings.openTab("General");
      await settings.storeNameInput.fill(storeName);

      await settings.openTab("Notifications");
      await settings.smsSenderIdInput.fill(smsSenderId);
      await settings.save();
      await settings.expectToast("Notifications settings saved");

      await settings.openTab("General");
      await expect(settings.storeNameInput).toHaveValue(storeName);
    });
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("type/format: Support Email accepts a malformed address with no client-side rejection (CONFIRMED GAP)", async ({ page }) => {
      // General tab's Support Email is a plain <input> with no type="email"
      // and no regex check before merge()/save — confirming the brief's
      // "no format validation found" note. Asserting the real behavior.
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("General");
      await settings.supportEmailInput.fill("not-an-email");
      await settings.save();
      await settings.expectToast("General settings saved");
    });

    test("type/format: Support Phone accepts a non-numeric, wrong-length value with no client-side rejection (CONFIRMED GAP)", async ({ page }) => {
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("General");
      await settings.supportPhoneInput.fill("phone-not-a-number");
      await settings.save();
      await settings.expectToast("General settings saved");
    });

    test("type/format: Email From (Notifications tab) accepts a malformed address with no client-side rejection (CONFIRMED GAP)", async ({ page }) => {
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("Notifications");
      await settings.emailFromInput.fill("also-not-an-email");
      await settings.save();
      await settings.expectToast("Notifications settings saved");
    });

    test("type/format: Admin Email field for Admin Users is out of scope here — see admin-users.spec.ts", async () => {
      // Placeholder note only — REQ-022's email field lives on a different
      // screen/spec; not duplicated here.
      expect(true).toBe(true);
    });

    test("COD Limit (₹): non-numeric characters are rejected at the browser level by the number input", async ({ page }) => {
      // NumField renders <Field type="number">, and the onChange callback is
      // `onChange={(v) => onChange(Number(v) || 0)}`. A native number input
      // simply refuses non-numeric keystrokes — the value stays empty/unchanged
      // rather than accepting "abc". This is the REAL behavior to assert,
      // distinct from "rejected with an inline error message" (there is none,
      // because the browser never lets the bad characters in to begin with).
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("Payments");
      await expect(settings.codLimitInput).toHaveAttribute("type", "number");
      await settings.codLimitInput.fill("abc");
      await expect(settings.codLimitInput).toHaveValue("");
    });

    test("COD Limit (₹): a valid numeric value is accepted and saved", async ({ page }) => {
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("Payments");
      await settings.codLimitInput.fill("5000");
      await settings.save();
      await settings.expectToast("Payments settings saved");
      await page.reload();
      await settings.openTab("Payments");
      await expect(settings.codLimitInput).toHaveValue("5000", { timeout: 10_000 });
    });

    test("boundary: COD Limit accepts 0 and negative numbers with no app-level guard (CONFIRMED GAP)", async ({ page }) => {
      // NumField/onChange coerces via `Number(v) || 0` — there is no check
      // anywhere in settings/page.tsx rejecting codLimit <= 0. A negative
      // COD limit is nonsensical business-wise but the UI doesn't stop it.
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("Payments");
      await settings.codLimitInput.fill("-100");
      await expect(settings.codLimitInput).toHaveValue("-100");
    });

    test("boundary: GST Percent accepts decimal values (e.g. 18.5)", async ({ page }) => {
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("Tax");
      await settings.gstPercentInput.fill("18.5");
      await expect(settings.gstPercentInput).toHaveValue("18.5");
    });

    test("no silent failure: clicking Save always surfaces a toast (success or error), never a silent no-op", async ({ page }) => {
      const settings = new SettingsPage(page);
      await settings.goto();
      await settings.openTab("Advanced");
      await settings.save();
      await expect(page.getByText(/settings saved|Save failed/i)).toBeVisible({ timeout: 10_000 });
    });
  });
});
