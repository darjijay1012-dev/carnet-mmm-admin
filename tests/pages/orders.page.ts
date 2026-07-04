import { Page, Locator, expect } from "@playwright/test";

/**
 * Orders list screen (app/(admin)/orders/page.tsx).
 * Status tabs are plain <button>s with visible text (incl. a count badge),
 * so getByRole("button", { name }) matches reliably since the count is a
 * separate child <span> and does not get concatenated into the accessible
 * name in a way that breaks an exact-prefix match — we use a regex anchor
 * instead of `exact: true` to tolerate the trailing count badge text.
 *
 * The bulk-update modal is a Radix Dialog (components/shared/modal-wrapper.tsx)
 * whose accessible name is the *dynamic* title `Update {N} order(s)` — NOT
 * "Update Order Status" (that title belongs only to the per-order modal on
 * the order detail page, components/features/orders/order-status-modal.tsx).
 * This is a real discrepancy vs. the task brief's assumption that the bulk
 * modal opens with the same title/shape as the single-order modal: the bulk
 * modal has no AWB/Agent fields at all, only New Status (select) + Note.
 */
export class OrdersPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto("/orders");
  }

  // --- Status tabs ---------------------------------------------------------
  statusTab(label: string): Locator {
    return this.page.getByRole("button", { name: new RegExp(`^${label}\\b`) });
  }

  // --- Filters -------------------------------------------------------------
  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search order ID or customer…");
  }

  get dateFromInput(): Locator {
    return this.page.locator('input[type="date"]').first();
  }

  get dateToInput(): Locator {
    return this.page.locator('input[type="date"]').nth(1);
  }

  get exportCsvButton(): Locator {
    return this.page.getByRole("button", { name: /Export CSV|Exporting…/ });
  }

  // --- Table -----------------------------------------------------------------
  columnHeader(label: string): Locator {
    return this.page.locator("th").filter({ hasText: label });
  }

  get tableRows(): Locator {
    return this.page.locator("tbody tr");
  }

  rowByOrderId(orderId: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: orderId });
  }

  rowCheckbox(orderId: string): Locator {
    return this.rowByOrderId(orderId).locator('input[type="checkbox"]');
  }

  get selectAllCheckbox(): Locator {
    return this.page.locator('thead input[type="checkbox"]');
  }

  get noResultsEmptyState(): Locator {
    return this.page.getByText("No orders found");
  }

  // --- Pagination ------------------------------------------------------------
  get prevButton(): Locator {
    return this.page.getByRole("button", { name: "Prev" });
  }

  get nextButton(): Locator {
    return this.page.getByRole("button", { name: "Next" });
  }

  get pageInfo(): Locator {
    return this.page.getByText(/^Page \d+ of \d+/);
  }

  // --- Bulk action bar -------------------------------------------------------
  get bulkSelectionBar(): Locator {
    return this.page.getByText(/\d+ selected/);
  }

  get bulkUpdateStatusButton(): Locator {
    // Scoped to the bulk bar specifically (not the order-detail page's
    // "Update Status" button, which lives in a different layout entirely
    // and is never present on this screen).
    return this.page.getByRole("button", { name: "Update Status" });
  }

  get clearSelectionButton(): Locator {
    return this.page.getByRole("button", { name: "Clear" });
  }

  // --- Bulk status modal -------------------------------------------------
  bulkModal(selectedCount: number): Locator {
    const noun = selectedCount === 1 ? "order" : "orders";
    return this.page.getByRole("dialog", { name: `Update ${selectedCount} ${noun}` });
  }

  /** Use when the exact selected count isn't known up front. */
  get bulkModalAny(): Locator {
    return this.page.getByRole("dialog", { name: /^Update \d+ orders?$/ });
  }

  get bulkModalStatusSelect(): Locator {
    return this.bulkModalAny.locator("select");
  }

  get bulkModalNoteTextarea(): Locator {
    return this.bulkModalAny.locator("textarea");
  }

  get bulkModalCancelButton(): Locator {
    return this.bulkModalAny.getByRole("button", { name: "Cancel" });
  }

  get bulkModalConfirmButton(): Locator {
    return this.bulkModalAny.getByRole("button", { name: /Confirm Update|Updating…/ });
  }

  // --- Actions -----------------------------------------------------------
  async filterByStatus(label: string) {
    await this.statusTab(label).click();
  }

  async search(query: string) {
    await this.searchInput.fill(query);
  }

  async openRow(orderId: string) {
    await this.rowByOrderId(orderId).getByRole("link").first().click();
  }

  async selectRow(orderId: string) {
    await this.rowCheckbox(orderId).check();
  }

  async openBulkUpdateModal() {
    await this.bulkUpdateStatusButton.click();
  }

  async setBulkStatus(status: string) {
    await this.bulkModalStatusSelect.selectOption(status);
  }

  async setBulkNote(note: string) {
    await this.bulkModalNoteTextarea.fill(note);
  }

  async confirmBulkUpdate() {
    await this.bulkModalConfirmButton.click();
  }

  async sortByColumn(label: string) {
    await this.columnHeader(label).click();
  }

  async clickNext() {
    await this.nextButton.click();
  }

  async clickPrev() {
    await this.prevButton.click();
  }

  async expectOnFirstPage() {
    await expect(this.prevButton).toBeDisabled();
  }

  async expectOnLastPage() {
    await expect(this.nextButton).toBeDisabled();
  }

  async expectNoResults() {
    await expect(this.noResultsEmptyState).toBeVisible();
  }

  /** Returns sort direction indicator state isn't exposed via text, so we
   *  read the column header's aria-sort-equivalent via the chevron icon
   *  count is not reliable — instead callers should assert row order
   *  directly (see orders.spec.ts) rather than introspecting the chevron. */
  async getOrderIdColumnValues(): Promise<string[]> {
    return this.page.locator("tbody tr td:nth-child(2)").allTextContents();
  }
}
