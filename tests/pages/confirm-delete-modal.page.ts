import { Page, Locator, expect } from "@playwright/test";

/**
 * Shared type-to-confirm delete modal (components/shared/confirm-delete-modal.tsx).
 * Used from Products, Categories, Coupons, Banners, Zones.
 * Built on Radix Dialog, so it exposes role="dialog" with an accessible
 * name from <Dialog.Title>, e.g. "Delete product?" / "Delete coupon?".
 */
export class ConfirmDeleteModalPage {
  constructor(private page: Page) {}

  dialog(itemType: string): Locator {
    return this.page.getByRole("dialog", { name: new RegExp(`Delete ${itemType}\\??`, "i") });
  }

  confirmInput(itemType: string): Locator {
    return this.dialog(itemType).getByPlaceholder("", { exact: false }).first();
  }

  /** The input's placeholder equals the exact item name, so target it directly when known. */
  confirmInputByItemName(itemType: string, itemName: string): Locator {
    return this.dialog(itemType).getByPlaceholder(itemName, { exact: true });
  }

  deleteButton(itemType: string): Locator {
    return this.dialog(itemType).getByRole("button", { name: "Delete Permanently" });
  }

  cancelButton(itemType: string): Locator {
    return this.dialog(itemType).getByRole("button", { name: "Cancel" });
  }

  async expectDeleteDisabled(itemType: string) {
    await expect(this.deleteButton(itemType)).toBeDisabled();
  }

  async typeWrongNameAndExpectStillDisabled(itemType: string, itemName: string) {
    await this.confirmInputByItemName(itemType, itemName).fill(itemName.slice(0, -1));
    await expect(this.deleteButton(itemType)).toBeDisabled();
  }

  async confirmDelete(itemType: string, itemName: string) {
    await this.confirmInputByItemName(itemType, itemName).fill(itemName);
    await expect(this.deleteButton(itemType)).toBeEnabled();
    await this.deleteButton(itemType).click();
  }

  async cancel(itemType: string) {
    await this.cancelButton(itemType).click();
  }
}
