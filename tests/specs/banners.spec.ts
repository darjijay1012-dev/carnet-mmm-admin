import { test, expect } from "@playwright/test";
import { BannersPage } from "../pages/banners.page";
import { ConfirmDeleteModalPage } from "../pages/confirm-delete-modal.page";
import seedBanners from "../test-data/seed-test-banners.json";

const SEEDED_BANNER_TITLE = seedBanners[0].title; // "TEST_Back to School Sale 2026"

// REQ-019: Banners & Offers (A18) — card grid, drag reorder, Add/Edit Banner modal.
test.describe("Banners & Offers (REQ-019) @regression", () => {
  test("banner grid renders seeded banners @smoke", async ({ page }) => {
    const banners = new BannersPage(page);
    await banners.goto();
    await expect(page.getByText(SEEDED_BANNER_TITLE)).toBeVisible({ timeout: 10_000 });
  });

  test("create banner: valid title + image succeeds and the new banner appears in the grid @critical", async ({ page }) => {
    const banners = new BannersPage(page);
    const title = `TEST_Banner_${Date.now()}`;

    await banners.goto();
    await banners.openCreateModal();
    const modal = banners.modal("Add Banner");
    await banners.titleInput(modal).fill(title);
    await banners.imageUrlInput(modal).fill("https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1200&q=80");
    await banners.saveButton(modal).click();

    await banners.expectToast("Banner created");
    await expect(page.getByText(title, { exact: true })).toBeVisible({ timeout: 10_000 });

    const card = banners.cardByTitle(title);
    await banners.deleteButtonForCard(card).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("banner", title);
  });

  test("Placement select offers all 4 placements (Home Hero/Home Grid/Category/Checkout)", async ({ page }) => {
    const banners = new BannersPage(page);
    await banners.goto();
    await banners.openCreateModal();
    const modal = banners.modal("Add Banner");
    const select = banners.placementSelect(modal);
    await expect(select.locator("option")).toHaveCount(4);
    for (const label of ["Home Hero", "Home Grid", "Category", "Checkout"]) {
      await expect(select.locator("option", { hasText: label })).toHaveCount(1);
    }
    await banners.cancelButton(modal).click();
  });

  test("toggling Active on a banner card flips its state @regression", async ({ page }) => {
    const banners = new BannersPage(page);
    const title = `TEST_BannerToggle_${Date.now()}`;
    await banners.goto();
    await banners.openCreateModal();
    let modal = banners.modal("Add Banner");
    await banners.titleInput(modal).fill(title);
    await banners.imageUrlInput(modal).fill("https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1200&q=80");
    await banners.saveButton(modal).click();
    await banners.expectToast("Banner created");

    const card = banners.cardByTitle(title);
    await card.scrollIntoViewIfNeeded();
    const toggle = banners.toggleForCard(card);
    await toggle.click();
    // No toast on banner toggle (per source, BannerToggle's onClick has no
    // success toast — only an error one) — assert the visual state instead.
    await expect(card.locator(".bg-accent")).toHaveCount(0, { timeout: 10_000 });

    await banners.editButtonForCard(card).click();
    modal = banners.modal("Edit Banner");
    await banners.cancelButton(modal).click();
    await banners.deleteButtonForCard(card).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("banner", title);
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("required field enforcement: submitting with title/image empty is blocked with a toast", async ({ page }) => {
      const banners = new BannersPage(page);
      await banners.goto();
      await banners.openCreateModal();
      const modal = banners.modal("Add Banner");
      await banners.saveButton(modal).click();
      await banners.expectToast("Title and image are required");
      await expect(modal).toBeVisible();
      await banners.cancelButton(modal).click();
    });

    test("required field enforcement: title filled but image missing is still blocked", async ({ page }) => {
      const banners = new BannersPage(page);
      await banners.goto();
      await banners.openCreateModal();
      const modal = banners.modal("Add Banner");
      await banners.titleInput(modal).fill("TEST_NoImage");
      await banners.saveButton(modal).click();
      await banners.expectToast("Title and image are required");
      await banners.cancelButton(modal).click();
    });

    test("required field enforcement: image filled but title missing is still blocked", async ({ page }) => {
      const banners = new BannersPage(page);
      await banners.goto();
      await banners.openCreateModal();
      const modal = banners.modal("Add Banner");
      await banners.imageUrlInput(modal).fill("https://example.com/x.jpg");
      await banners.saveButton(modal).click();
      await banners.expectToast("Title and image are required");
      await banners.cancelButton(modal).click();
    });

    test("type/format: a non-image URL pasted into the image field is accepted as-is (no URL/format validation found)", async ({ page }) => {
      // BannerModal's handleSave only checks `!imageUrl.trim()`, never
      // validating the string actually looks like an image URL — flagged
      // as a gap, asserting the real (permissive) behavior here.
      const banners = new BannersPage(page);
      const title = `TEST_BadImgUrl_${Date.now()}`;
      await banners.goto();
      await banners.openCreateModal();
      const modal = banners.modal("Add Banner");
      await banners.titleInput(modal).fill(title);
      await banners.imageUrlInput(modal).fill("not-a-valid-url");
      await banners.saveButton(modal).click();
      await banners.expectToast("Banner created");

      const card = banners.cardByTitle(title);
      await banners.deleteButtonForCard(card).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("banner", title);
    });

    test("no silent failure: an invalid submit always surfaces a toast and keeps the modal open", async ({ page }) => {
      const banners = new BannersPage(page);
      await banners.goto();
      await banners.openCreateModal();
      const modal = banners.modal("Add Banner");
      await banners.ctaTextInput(modal).fill("Shop Now");
      await banners.saveButton(modal).click();
      await banners.expectToast("Title and image are required");
      await expect(modal).toBeVisible();
      await banners.cancelButton(modal).click();
    });
  });

  test.describe("Edge case (REQ-019)", () => {
    test("the Banner modal has no start/end date fields at all — date-range expiry cannot be tested from the admin UI", async ({ page }) => {
      // REQ-019 edge case: "A banner with an end date in the past does not
      // display on the customer app even if marked active." The AdminBanner
      // type (lib/api/banners.ts) carries startsAt/expiresAt, and the banner
      // CARD displays them read-only when present on seeded data — but the
      // create/edit BannerModal itself exposes no date inputs to set them.
      // This is therefore NOT testable end-to-end from the admin UI alone;
      // documenting that explicitly here rather than asserting something
      // the UI has no control for.
      const banners = new BannersPage(page);
      await banners.goto();
      await banners.openCreateModal();
      const modal = banners.modal("Add Banner");
      await expect(modal.locator('input[type="date"]')).toHaveCount(0);
      await banners.cancelButton(modal).click();

      // What IS verifiable: the seeded past-dated banner ("TEST_Diwali
      // Offers (Past — Expired)") still renders on its card with a
      // read-only date range, even though no UI control could have set it.
      await expect(page.getByText("TEST_Diwali Offers (Past — Expired)")).toBeVisible({
        timeout: 10_000,
      });
    });
  });
});
