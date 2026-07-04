import { test, expect } from "@playwright/test";
import { CouponsPage } from "../pages/coupons.page";
import { ConfirmDeleteModalPage } from "../pages/confirm-delete-modal.page";

// REQ-017: Coupons (A16) — card grid + Create/Edit Coupon modal (M03).
test.describe("Coupons (REQ-017) @regression", () => {
  test("status tabs filter the coupon grid @smoke", async ({ page }) => {
    const coupons = new CouponsPage(page);
    await coupons.goto();
    await expect(coupons.tabButton("All")).toBeVisible();
    await coupons.tabButton("Active").click();
    await coupons.tabButton("Paused").click();
    await coupons.tabButton("Expired").click();
    await coupons.tabButton("Scheduled").click();
    await coupons.tabButton("All").click();
    // Grid or empty state must render after every tab switch — proves no crash.
    await expect(
      page.locator(".grid.grid-cols-1.md\\:grid-cols-2").or(coupons.emptyState)
    ).toBeVisible();
  });

  test("create coupon: valid code + title + discount value succeeds and the new coupon appears with a 0% usage bar @critical", async ({ page }) => {
    const coupons = new CouponsPage(page);
    const code = `TESTCPN${Date.now()}`;
    const title = `TEST_Coupon ${Date.now()}`;

    await coupons.goto();
    await coupons.openCreateModal();
    const modal = coupons.modal("Create Coupon");
    await coupons.fillRequiredFields(modal, code, title, "15");
    await coupons.usageLimitInput(modal).fill("100");
    await coupons.save(modal);

    await coupons.expectToast("Coupon created");
    await expect(page.getByText(code, { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("0/100")).toBeVisible();

    // Cleanup via UI delete flow.
    const card = coupons.cardByCode(code);
    await coupons.deleteButtonForCard(card).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("coupon", code);
    await expect(page.getByText(code, { exact: true })).not.toBeVisible({ timeout: 10_000 });
  });

  test("the coupon code is auto-uppercased as it's typed", async ({ page }) => {
    const coupons = new CouponsPage(page);
    await coupons.goto();
    await coupons.openCreateModal();
    const modal = coupons.modal("Create Coupon");
    await coupons.codeInput(modal).fill("lowercasecode");
    await expect(coupons.codeInput(modal)).toHaveValue("LOWERCASECODE");
    await coupons.cancelButton(modal).click();
  });

  test("the coupon code field is disabled when editing an existing coupon", async ({ page }) => {
    const coupons = new CouponsPage(page);
    const code = `TESTLOCK${Date.now()}`;
    const title = `TEST_Lock ${Date.now()}`;

    await coupons.goto();
    await coupons.openCreateModal();
    let modal = coupons.modal("Create Coupon");
    await coupons.fillRequiredFields(modal, code, title, "10");
    await coupons.save(modal);
    await coupons.expectToast("Coupon created");

    const card = coupons.cardByCode(code);
    await coupons.editButtonForCard(card).click();
    modal = coupons.modal("Edit Coupon");
    await expect(coupons.codeInput(modal)).toBeDisabled();
    await coupons.cancelButton(modal).click();

    await coupons.deleteButtonForCard(coupons.cardByCode(code)).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("coupon", code);
  });

  test("toggling the active switch pauses/activates a coupon @regression", async ({ page }) => {
    const coupons = new CouponsPage(page);
    const code = `TESTTGL${Date.now()}`;
    const title = `TEST_Toggle ${Date.now()}`;

    await coupons.goto();
    await coupons.openCreateModal();
    const modal = coupons.modal("Create Coupon");
    await coupons.fillRequiredFields(modal, code, title, "10");
    await coupons.save(modal);
    await coupons.expectToast("Coupon created");

    const card = coupons.cardByCode(code);
    const toggle = coupons.activeToggleForCard(card);
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false", { timeout: 10_000 });
    await coupons.expectToast("paused");

    await coupons.deleteButtonForCard(card).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("coupon", code);
  });

  test("delete coupon uses the shared type-to-confirm modal", async ({ page }) => {
    const coupons = new CouponsPage(page);
    const code = `TESTDEL${Date.now()}`;
    const title = `TEST_Delete ${Date.now()}`;

    await coupons.goto();
    await coupons.openCreateModal();
    const modal = coupons.modal("Create Coupon");
    await coupons.fillRequiredFields(modal, code, title, "10");
    await coupons.save(modal);
    await coupons.expectToast("Coupon created");

    const card = coupons.cardByCode(code);
    await coupons.deleteButtonForCard(card).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.typeWrongNameAndExpectStillDisabled("coupon", code);
    await deleteModal.confirmDelete("coupon", code);
    await expect(page.getByText(code, { exact: true })).not.toBeVisible({ timeout: 10_000 });
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("required field enforcement: submitting with code/title/value empty is blocked with a toast, not a silent no-op", async ({ page }) => {
      const coupons = new CouponsPage(page);
      await coupons.goto();
      await coupons.openCreateModal();
      const modal = coupons.modal("Create Coupon");
      await coupons.save(modal);
      await coupons.expectToast("Code, title and discount value are required");
      // Modal must remain open — no silent partial submission.
      await expect(modal).toBeVisible();
      await coupons.cancelButton(modal).click();
    });

    test("required field enforcement: filling all three required fields allows submission to succeed", async ({ page }) => {
      const coupons = new CouponsPage(page);
      const code = `TESTREQ${Date.now()}`;
      const title = `TEST_Required ${Date.now()}`;
      await coupons.goto();
      await coupons.openCreateModal();
      const modal = coupons.modal("Create Coupon");
      await coupons.fillRequiredFields(modal, code, title, "5");
      await coupons.save(modal);
      await coupons.expectToast("Coupon created");

      const card = coupons.cardByCode(code);
      await coupons.deleteButtonForCard(card).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("coupon", code);
    });

    test("type/format correctness: discount value field is type=number and rejects non-numeric keystrokes at the browser level", async ({ page }) => {
      const coupons = new CouponsPage(page);
      await coupons.goto();
      await coupons.openCreateModal();
      const modal = coupons.modal("Create Coupon");
      await expect(coupons.discountValueInput(modal)).toHaveAttribute("type", "number");
      // Playwright's .fill() refuses to even attempt setting non-numeric
      // text into a type="number" input (throws "Cannot type text into
      // input[type=number]") — that's a Playwright-side guard, not the
      // browser's. pressSequentially() simulates real keystrokes instead,
      // which IS subject to the browser's native number-input filtering.
      await coupons.discountValueInput(modal).pressSequentially("abc");
      // Native number inputs reject non-numeric text entirely (value stays empty).
      await expect(coupons.discountValueInput(modal)).toHaveValue("");
      await coupons.cancelButton(modal).click();
    });

    test("boundary: a negative discount value is technically accepted by the number input (real behavior, no app-level guard found)", async ({ page }) => {
      const coupons = new CouponsPage(page);
      const code = `TESTNEG${Date.now()}`;
      const title = `TEST_Negative ${Date.now()}`;
      await coupons.goto();
      await coupons.openCreateModal();
      const modal = coupons.modal("Create Coupon");
      await coupons.fillRequiredFields(modal, code, title, "-10");
      // No client-side guard against negative discount values exists in
      // coupon-modal.tsx (handleSave only checks `!value`, not value <= 0).
      await expect(coupons.discountValueInput(modal)).toHaveValue("-10");
      await coupons.cancelButton(modal).click();
    });

    test("cross-field: Max Discount field only appears for Percentage discount type", async ({ page }) => {
      const coupons = new CouponsPage(page);
      await coupons.goto();
      await coupons.openCreateModal();
      const modal = coupons.modal("Create Coupon");
      // Default type is "percentage" — Max Discount ₹ should be present.
      await expect(modal.getByText("Max Discount ₹")).toBeVisible();
      await coupons.discountTypeButton(modal, "Flat Amount (₹)").click();
      await expect(modal.getByText("Max Discount ₹")).not.toBeVisible();
      await coupons.discountTypeButton(modal, "Free Shipping").click();
      await expect(modal.getByText("Max Discount ₹")).not.toBeVisible();
      await coupons.cancelButton(modal).click();
    });

    test("no silent failure: an invalid submit always surfaces a toast and keeps the modal open", async ({ page }) => {
      const coupons = new CouponsPage(page);
      await coupons.goto();
      await coupons.openCreateModal();
      const modal = coupons.modal("Create Coupon");
      await coupons.codeInput(modal).fill("ONLYCODE");
      await coupons.save(modal);
      await coupons.expectToast("Code, title and discount value are required");
      await expect(modal).toBeVisible();
      await coupons.cancelButton(modal).click();
    });
  });

  test.describe("Edge case: expiry date gap (REQ-017)", () => {
    test("CONFIRMED GAP: setting expiry date in the past is NOT blocked by the UI", async ({ page }) => {
      // REQ-017 edge case expects "setting expiry date in the past is blocked
      // or auto-flagged as expired immediately." Reading coupon-modal.tsx
      // confirms there is no min-date constraint on the date input and no
      // client-side check comparing `expiry` against "today" in handleSave.
      // This test documents the REAL (gap) behavior: a past date is accepted
      // and the coupon is created successfully rather than being blocked.
      const coupons = new CouponsPage(page);
      const code = `TESTEXP${Date.now()}`;
      const title = `TEST_PastExpiry ${Date.now()}`;
      await coupons.goto();
      await coupons.openCreateModal();
      const modal = coupons.modal("Create Coupon");
      await coupons.fillRequiredFields(modal, code, title, "10");
      await coupons.expiryDateInput(modal).fill("2020-01-01");
      await coupons.save(modal);

      // App Bug (validation): a past expiry date is silently accepted instead
      // of being blocked or immediately flagged "expired" per REQ-017.
      await coupons.expectToast("Coupon created");
      await expect(page.getByText(code, { exact: true })).toBeVisible({ timeout: 10_000 });

      const card = coupons.cardByCode(code);
      await coupons.deleteButtonForCard(card).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("coupon", code);
    });
  });
});
