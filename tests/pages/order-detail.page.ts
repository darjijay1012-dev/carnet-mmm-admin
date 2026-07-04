import { Page, Locator, expect } from "@playwright/test";

/**
 * Order detail screen (app/(admin)/orders/[id]/page.tsx) and the
 * OrderStatusModal it renders (components/features/orders/order-status-modal.tsx).
 *
 * Unlike the bulk-update modal on the list page, this modal's Dialog.Title
 * is the static string "Update Order Status", so getByRole("dialog", { name })
 * is exact and stable here.
 */
export class OrderDetailPage {
  constructor(private page: Page) {}

  async goto(orderId: string) {
    await this.page.goto(`/orders/${orderId}`);
  }

  // --- Header / breadcrumb ------------------------------------------------
  get breadcrumb(): Locator {
    return this.page.getByText("Orders").locator("xpath=..");
  }

  get pageTitle(): Locator {
    return this.page.getByRole("heading", { level: 1 });
  }

  get updateStatusButton(): Locator {
    return this.page.getByRole("button", { name: "Update Status" });
  }

  get notFoundState(): Locator {
    return this.page.getByText("Order not found");
  }

  get backToOrdersLink(): Locator {
    return this.page.getByRole("link", { name: "← Back to Orders" });
  }

  get loadingIndicator(): Locator {
    return this.page.getByText("Loading order…");
  }

  // --- Items / totals ------------------------------------------------------
  get itemsTable(): Locator {
    return this.page.getByText("Order Items").locator("xpath=ancestor::div[contains(@class,'rounded-card')][1]");
  }

  itemRow(productName: string): Locator {
    return this.itemsTable.locator("tbody tr").filter({ hasText: productName });
  }

  get orderTotal(): Locator {
    return this.page.getByText("Total", { exact: true }).locator("xpath=ancestor::div[contains(@class,'flex justify-between')][1]");
  }

  // --- Shipment / AWB ------------------------------------------------------
  get shipmentCard(): Locator {
    return this.page.getByText("Shipment", { exact: true });
  }

  get awbValue(): Locator {
    return this.page.getByText("AWB", { exact: true }).locator("xpath=following-sibling::span[1]");
  }

  // --- Activity timeline ---------------------------------------------------
  get activityTimelineHeading(): Locator {
    return this.page.getByText("Activity Timeline");
  }

  timelineEntry(text: string): Locator {
    return this.page.getByText(text);
  }

  // --- Internal note ---------------------------------------------------------
  get internalNoteTextarea(): Locator {
    return this.page.getByPlaceholder("Add a private note about this order…");
  }

  get saveNoteButton(): Locator {
    return this.page.getByRole("button", { name: /Save Note|Saving…/ });
  }

  // --- OrderStatusModal (Radix Dialog, static title) ------------------------
  get statusModal(): Locator {
    return this.page.getByRole("dialog", { name: "Update Order Status" });
  }

  get statusModalNewStatusSelect(): Locator {
    return this.statusModal.locator("select");
  }

  get statusModalAwbInput(): Locator {
    return this.statusModal.getByPlaceholder("e.g. SR8290183928");
  }

  get statusModalAgentInput(): Locator {
    return this.statusModal.getByPlaceholder("e.g. Riyaz Khan");
  }

  get statusModalNoteTextarea(): Locator {
    return this.statusModal.getByPlaceholder("Add a note about this status update…");
  }

  get statusModalSubmitButton(): Locator {
    return this.statusModal.getByRole("button", { name: /Update Status|Updating…/ });
  }

  get statusModalCancelButton(): Locator {
    return this.statusModal.getByRole("button", { name: "Cancel" });
  }

  // --- Actions -----------------------------------------------------------
  async openStatusModal() {
    await this.updateStatusButton.click();
  }

  async selectNewStatus(status: string) {
    await this.statusModalNewStatusSelect.selectOption(status);
  }

  async fillAwb(awb: string) {
    await this.statusModalAwbInput.fill(awb);
  }

  async submitStatusUpdate() {
    await this.statusModalSubmitButton.click();
  }

  async fillInternalNote(note: string) {
    await this.internalNoteTextarea.fill(note);
  }

  async saveInternalNote() {
    await this.saveNoteButton.click();
  }

  async expectNotFound() {
    await expect(this.notFoundState).toBeVisible();
  }

  async expectAwbFieldVisible() {
    await expect(this.statusModalAwbInput).toBeVisible();
  }

  async expectAwbFieldHidden() {
    await expect(this.statusModalAwbInput).toHaveCount(0);
  }
}
