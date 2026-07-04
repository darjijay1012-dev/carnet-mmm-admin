import { Page, Locator, expect } from "@playwright/test";

/**
 * Banners & Offers screen (app/(admin)/banners/page.tsx).
 * Modal is defined inline in the page file (BannerModal) — Radix Dialog,
 * role="dialog" with accessible name "Add Banner" / "Edit Banner".
 * NOTE: the modal has NO start/end date fields despite REQ-019 describing a
 * "date range" — only Title, Image, Placement, Subtitle, CTA Text/URL, Active.
 */
export class BannersPage {
  constructor(private page: Page) {}

  get addBannerButton(): Locator {
    return this.page.getByRole("button", { name: "Add Banner" });
  }

  get emptyState(): Locator {
    return this.page.getByText("No banners yet");
  }

  cardByTitle(title: string): Locator {
    return this.page.getByText(title, { exact: true }).locator("../..");
  }

  editButtonForCard(card: Locator): Locator {
    return card.getByRole("button", { name: "Edit" });
  }

  deleteButtonForCard(card: Locator): Locator {
    // Trash icon button has no accessible name — last button in the card footer.
    return card.locator(".border-t button").last();
  }

  toggleForCard(card: Locator): Locator {
    // BannerToggle is a plain <button>, not role="switch" (unlike Coupons).
    return card.locator("button").first();
  }

  // ---- Modal ----
  modal(title: "Add Banner" | "Edit Banner"): Locator {
    return this.page.getByRole("dialog", { name: title });
  }

  imageUrlInput(modal: Locator): Locator {
    return modal.getByPlaceholder("Or paste image URL");
  }

  fileInput(modal: Locator): Locator {
    return modal.locator('input[type="file"]');
  }

  titleInput(modal: Locator): Locator {
    return modal.getByText("Title", { exact: true }).locator("..").locator("input");
  }

  placementSelect(modal: Locator): Locator {
    return modal.locator("select");
  }

  subtitleInput(modal: Locator): Locator {
    return modal.getByText("Subtitle (optional)").locator("..").locator("input");
  }

  ctaTextInput(modal: Locator): Locator {
    return modal.getByPlaceholder("Shop Now");
  }

  ctaUrlInput(modal: Locator): Locator {
    return modal.getByPlaceholder("/products/123");
  }

  activeToggle(modal: Locator): Locator {
    return modal.getByText("Active", { exact: true }).locator("..").locator("div").first();
  }

  saveButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: /^(Save Banner|Saving…)$/ });
  }

  cancelButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: "Cancel" });
  }

  async goto() {
    await this.page.goto("/banners");
  }

  async openCreateModal() {
    await this.addBannerButton.click();
    await expect(this.modal("Add Banner")).toBeVisible();
  }

  async expectToast(text: string) {
    await expect(this.page.getByText(text)).toBeVisible();
  }
}
