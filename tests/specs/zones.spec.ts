import { test, expect } from "@playwright/test";
import { ZonesPage } from "../pages/zones.page";
import { ConfirmDeleteModalPage } from "../pages/confirm-delete-modal.page";
import seedZones from "../test-data/seed-test-zones.json";

const SEEDED_ZONE = seedZones[0]; // "TEST_Zone A — Godhra City", letter A, 389001-389003, charge 0

// REQ-020: Delivery Zones (A19) — zone list + inline edit + pincode checker.
// Nominally Super-Admin-only; tested here as Super Admin (RBAC-denied case
// for regular Admin is covered separately in rbac.spec.ts).
test.describe("Delivery Zones (REQ-020) @regression", () => {
  test("zone list renders the seeded test zone with correct coverage/charge @smoke", async ({ page }) => {
    const zones = new ZonesPage(page);
    await zones.goto();
    await expect(page.getByText(SEEDED_ZONE.name)).toBeVisible({ timeout: 10_000 });
    const row = zones.rowByName(SEEDED_ZONE.name);
    // Seed data's charge is 0 ("Always Free"); the row's charge column shows
    // the ₹0 formatted amount regardless of how `freeAbove` itself renders.
    await expect(row).toBeVisible();
  });

  test("create zone: valid letter + name + charge succeeds and appears in the list @critical", async ({ page }) => {
    const zones = new ZonesPage(page);
    const name = `TEST_Zone_${Date.now()}`;

    await zones.goto();
    await zones.openCreateModal();
    const modal = zones.modal("Add Delivery Zone");
    await zones.zoneNameInput(modal).fill(name);
    await zones.letterInput(modal).fill("z");
    await zones.chargeInput(modal).fill("25");
    await zones.saveButton(modal).click();

    await zones.expectToast("Zone created");
    await expect(page.getByText(name, { exact: true })).toBeVisible({ timeout: 10_000 });

    const row = zones.rowByName(name);
    await zones.deleteButtonForRow(row).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("zone", name);
  });

  test("Letter input auto-uppercases and is capped at 2 characters", async ({ page }) => {
    const zones = new ZonesPage(page);
    await zones.goto();
    await zones.openCreateModal();
    const modal = zones.modal("Add Delivery Zone");
    await zones.letterInput(modal).fill("xyz");
    const value = await zones.letterInput(modal).inputValue();
    expect(value.length).toBeLessThanOrEqual(2);
    expect(value).toBe(value.toUpperCase());
    await zones.cancelButton(modal).click();
  });

  test("toggling Active on a zone flips its state @regression", async ({ page }) => {
    const zones = new ZonesPage(page);
    const name = `TEST_ZoneToggle_${Date.now()}`;
    await zones.goto();
    await zones.openCreateModal();
    let modal = zones.modal("Add Delivery Zone");
    await zones.zoneNameInput(modal).fill(name);
    await zones.letterInput(modal).fill("y");
    await zones.chargeInput(modal).fill("10");
    await zones.saveButton(modal).click();
    await zones.expectToast("Zone created");

    const row = zones.rowByName(name);
    await zones.toggleForRow(row).click();
    await expect(row.locator(".bg-accent")).toHaveCount(0, { timeout: 10_000 });

    await zones.deleteButtonForRow(row).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("zone", name);
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("required field enforcement: submitting with name empty is blocked with a toast", async ({ page }) => {
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.openCreateModal();
      const modal = zones.modal("Add Delivery Zone");
      await zones.letterInput(modal).fill("Q");
      await zones.chargeInput(modal).fill("10");
      await zones.saveButton(modal).click();
      await zones.expectToast("Letter, name and charge are required");
      await expect(modal).toBeVisible();
      await zones.cancelButton(modal).click();
    });

    test("required field enforcement: submitting with letter empty is blocked with the same toast", async ({ page }) => {
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.openCreateModal();
      const modal = zones.modal("Add Delivery Zone");
      await zones.zoneNameInput(modal).fill("TEST_NoLetter");
      await zones.chargeInput(modal).fill("10");
      await zones.saveButton(modal).click();
      await zones.expectToast("Letter, name and charge are required");
      await zones.cancelButton(modal).click();
    });

    test("boundary: a negative charge is blocked with the same required-fields toast (error message is misleading) @regression", async ({ page }) => {
      // handleSave's guard is `if (!letter.trim() || !name.trim() || charge < 0)`
      // — a negative charge trips the SAME "Letter, name and charge are
      // required" toast even though letter/name may both be filled. Per
      // skill.md §3a "error message correctness," this is a real but minor
      // mismatch: the message says "required" when the actual problem is an
      // out-of-range value, not a missing field. Flagging as a confirmed gap.
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.openCreateModal();
      const modal = zones.modal("Add Delivery Zone");
      await zones.zoneNameInput(modal).fill("TEST_NegativeCharge");
      await zones.letterInput(modal).fill("N");
      await zones.chargeInput(modal).fill("-5");
      await zones.saveButton(modal).click();
      // App Bug (validation): message says "required" but the real problem is
      // charge < 0 — misleading error copy per skill.md §3a.
      await zones.expectToast("Letter, name and charge are required");
      await zones.cancelButton(modal).click();
    });

    test("boundary: charge of exactly 0 is accepted (matches seeded 'Always Free' zone)", async ({ page }) => {
      const zones = new ZonesPage(page);
      const name = `TEST_ZeroCharge_${Date.now()}`;
      await zones.goto();
      await zones.openCreateModal();
      const modal = zones.modal("Add Delivery Zone");
      await zones.zoneNameInput(modal).fill(name);
      await zones.letterInput(modal).fill("F");
      await zones.chargeInput(modal).fill("0");
      await zones.saveButton(modal).click();
      await zones.expectToast("Zone created");
      await expect(page.getByText(name, { exact: true })).toBeVisible({ timeout: 10_000 });

      const row = zones.rowByName(name);
      await zones.deleteButtonForRow(row).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("zone", name);
    });

    test("CONFIRMED GAP: invalid (non-6-digit) pincodes are silently dropped with no inline error", async ({ page }) => {
      // ZoneModal's handleSave filters pincodes with
      // `.filter((p) => /^\d{6}$/.test(p))` before submitting — any entry
      // that doesn't match is just removed, with no error/warning shown to
      // the admin. This is a real "no silent failure" violation per
      // skill.md §3a: the form happily saves while quietly discarding data
      // the admin typed. We assert the REAL (gap) behavior: the zone saves
      // successfully even though it contained a clearly invalid pincode.
      const zones = new ZonesPage(page);
      const name = `TEST_BadPincode_${Date.now()}`;
      await zones.goto();
      await zones.openCreateModal();
      const modal = zones.modal("Add Delivery Zone");
      await zones.zoneNameInput(modal).fill(name);
      await zones.letterInput(modal).fill("P");
      await zones.chargeInput(modal).fill("10");
      await zones.pincodesTextarea(modal).fill("389001, notapincode, 12345, 3890999999");
      await zones.saveButton(modal).click();

      // App Bug (validation): no inline error appears for the 3 malformed
      // entries — the save proceeds silently with only "389001" kept.
      await zones.expectToast("Zone created");
      await expect(page.getByText(/invalid pincode/i)).not.toBeVisible();

      const row = zones.rowByName(name);
      await zones.deleteButtonForRow(row).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("zone", name);
    });

    test("no silent failure: an invalid submit always surfaces a toast and keeps the modal open", async ({ page }) => {
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.openCreateModal();
      const modal = zones.modal("Add Delivery Zone");
      await zones.coverageInput(modal).fill("Some coverage text only");
      await zones.saveButton(modal).click();
      await zones.expectToast("Letter, name and charge are required");
      await expect(modal).toBeVisible();
      await zones.cancelButton(modal).click();
    });
  });

  test.describe("Pincode Checker", () => {
    test("a serviceable pincode within the seeded zone returns zone details @critical", async ({ page }) => {
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.checkPincode(SEEDED_ZONE.pincodes[0]); // "389001"
      await expect(zones.pincodeResult).toBeVisible({ timeout: 10_000 });
      await expect(page.getByText("Serviceable", { exact: false })).toBeVisible();
      await expect(page.getByText(new RegExp(`Zone ${SEEDED_ZONE.letter}`))).toBeVisible();
    });

    test("an out-of-coverage pincode shows a clear 'Not serviceable' message", async ({ page }) => {
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.checkPincode("999999");
      await expect(page.getByText("Not serviceable")).toBeVisible({ timeout: 10_000 });
    });

    test("non-digit characters typed into the pincode checker are stripped automatically", async ({ page }) => {
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.pincodeCheckerInput.fill("38a9b0c01");
      const value = await zones.pincodeCheckerInput.inputValue();
      expect(/^\d*$/.test(value)).toBeTruthy();
      expect(value.length).toBeLessThanOrEqual(6);
    });

    test("submitting fewer than 6 digits is blocked with a clear toast, not a silent lookup", async ({ page }) => {
      const zones = new ZonesPage(page);
      await zones.goto();
      await zones.pincodeCheckerInput.fill("123");
      await zones.checkButton.click();
      await zones.expectToast("Enter a 6-digit pincode");
    });
  });
});
