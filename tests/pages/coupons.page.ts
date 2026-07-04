import { Page, Locator, expect } from "@playwright/test";

/**
 * Coupons screen (app/(admin)/coupons/page.tsx) + Create/Edit Coupon modal
 * (components/features/coupons/coupon-modal.tsx).
 * Modal is a Radix Dialog — role="dialog" with accessible name from
 * <Dialog.Title> ("Create Coupon" / "Edit Coupon").
 */
export class CouponsPage {
  constructor(private page: Page) {}

  tabButton(label: "All" | "Active" | "Paused" | "Expired" | "Scheduled"): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }

  get createCouponButton(): Locator {
    return this.page.getByRole("button", { name: "Create Coupon" });
  }

  get emptyState(): Locator {
    return this.page.getByText("No coupons yet");
  }

  cardByCode(code: string): Locator {
    return this.page.getByText(code, { exact: true }).locator("../..");
  }

  activeToggleForCard(card: Locator): Locator {
    return card.getByRole("switch");
  }

  editButtonForCard(card: Locator): Locator {
    // Edit/Delete icon buttons have no accessible name; scoped within the
    // card's own footer row as a last resort (no data-testid exists here).
    return card.locator("button").nth(-2);
  }

  deleteButtonForCard(card: Locator): Locator {
    return card.locator("button").last();
  }

  // ---- Modal ----
  modal(title: "Create Coupon" | "Edit Coupon"): Locator {
    return this.page.getByRole("dialog", { name: title });
  }

  codeInput(modal: Locator): Locator {
    return modal.getByPlaceholder("e.g. BACK2SCHOOL");
  }

  titleInput(modal: Locator): Locator {
    return modal.getByPlaceholder("e.g. 20% off school stationery");
  }

  discountTypeButton(modal: Locator, type: "Percentage (%)" | "Flat Amount (₹)" | "Free Shipping"): Locator {
    return modal.getByRole("button", { name: type });
  }

  discountValueInput(modal: Locator): Locator {
    // Label text varies with discount type ("Discount %"/"Discount ₹"/"Value");
    // it's always the first number input in the modal.
    return modal.locator('input[type="number"]').first();
  }

  minOrderInput(modal: Locator): Locator {
    return modal.locator('input[type="number"]').nth(1);
  }

  maxDiscountInput(modal: Locator): Locator {
    // Only rendered for percentage type — 3rd number input when present.
    return modal.locator('input[type="number"]').nth(2);
  }

  usageLimitInput(modal: Locator): Locator {
    // Last number input regardless of whether Max Discount is shown.
    return modal.locator('input[type="number"]').last();
  }

  expiryDateInput(modal: Locator): Locator {
    return modal.locator('input[type="date"]');
  }

  activeToggle(modal: Locator): Locator {
    return modal.getByRole("switch");
  }

  saveButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: /^(Create Coupon|Save Coupon|Saving…)$/ });
  }

  cancelButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: "Cancel" });
  }

  async goto() {
    await this.page.goto("/coupons");
  }

  async openCreateModal() {
    await this.createCouponButton.click();
    await expect(this.modal("Create Coupon")).toBeVisible();
  }

  async fillRequiredFields(modal: Locator, code: string, title: string, value: string) {
    await this.codeInput(modal).fill(code);
    await this.titleInput(modal).fill(title);
    await this.discountValueInput(modal).fill(value);
  }

  async save(modal: Locator) {
    await this.saveButton(modal).click();
  }

  async expectToast(text: string) {
    await expect(this.page.getByText(text)).toBeVisible();
  }
}
