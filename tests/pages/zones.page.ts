import { Page, Locator, expect } from "@playwright/test";

/**
 * Delivery Zones screen (app/(admin)/zones/page.tsx).
 * 2/3 zone list + 1/3 Pincode Checker. ZoneModal is defined inline in the
 * page file — Radix Dialog, role="dialog" with accessible name
 * "Add Delivery Zone" / "Edit Delivery Zone".
 */
export class ZonesPage {
  constructor(private page: Page) {}

  get addZoneButton(): Locator {
    return this.page.getByRole("button", { name: "Add Zone" });
  }

  get emptyState(): Locator {
    return this.page.getByText("No delivery zones yet");
  }

  rowByName(name: string): Locator {
    return this.page.getByText(name, { exact: true }).locator("../..");
  }

  editButtonForRow(row: Locator): Locator {
    // Edit icon button has no accessible name — second-to-last button in the row.
    return row.locator("button").nth(-2);
  }

  deleteButtonForRow(row: Locator): Locator {
    return row.locator("button").last();
  }

  toggleForRow(row: Locator): Locator {
    return row.locator("button").first();
  }

  // ---- Modal ----
  modal(title: "Add Delivery Zone" | "Edit Delivery Zone"): Locator {
    return this.page.getByRole("dialog", { name: title });
  }

  letterInput(modal: Locator): Locator {
    return modal.getByText("Letter (A, B, …)").locator("..").locator("input");
  }

  zoneNameInput(modal: Locator): Locator {
    return modal.getByText("Zone Name").locator("..").locator("input");
  }

  coverageInput(modal: Locator): Locator {
    return modal.getByPlaceholder("Inner Godhra, MG Road, Pinjarwad");
  }

  pincodesTextarea(modal: Locator): Locator {
    return modal.getByPlaceholder("389001, 389002, 389003");
  }

  daysInput(modal: Locator): Locator {
    return modal.locator('input[type="number"]').nth(0);
  }

  chargeInput(modal: Locator): Locator {
    return modal.locator('input[type="number"]').nth(1);
  }

  freeAboveInput(modal: Locator): Locator {
    return modal.locator('input[type="number"]').nth(2);
  }

  activeToggle(modal: Locator): Locator {
    return modal.getByText("Active", { exact: true }).locator("..").locator("div").first();
  }

  saveButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: /^(Save Zone|Saving…)$/ });
  }

  cancelButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: "Cancel" });
  }

  // ---- Pincode Checker ----
  get pincodeCheckerInput(): Locator {
    return this.page.getByPlaceholder("389001");
  }

  get checkButton(): Locator {
    return this.page.getByRole("button", { name: /^(Check|…)$/ });
  }

  get pincodeResult(): Locator {
    return this.page.getByText(/Serviceable|Not serviceable/);
  }

  async goto() {
    await this.page.goto("/zones");
  }

  async openCreateModal() {
    await this.addZoneButton.click();
    await expect(this.modal("Add Delivery Zone")).toBeVisible();
  }

  async expectToast(text: string) {
    await expect(this.page.getByText(text)).toBeVisible();
  }

  async checkPincode(pincode: string) {
    await this.pincodeCheckerInput.fill(pincode);
    await this.checkButton.click();
  }
}
