import { Page, Locator, expect } from "@playwright/test";

/**
 * Payments & Transactions screen (app/(admin)/payments/page.tsx).
 * Filter-only screen — no create/edit forms. All filters optional.
 */
export class PaymentsPage {
  constructor(private page: Page) {}

  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search by Razorpay ID, order, customer…");
  }

  get statusSelect(): Locator {
    // Two <select> elements with no labels — scoped by their distinct option sets.
    return this.page.locator("select").filter({ has: this.page.locator('option[value="captured"]') });
  }

  get methodSelect(): Locator {
    return this.page.locator("select").filter({ has: this.page.locator('option[value="UPI"]') });
  }

  get dateFromInput(): Locator {
    return this.page.locator('input[type="date"]').first();
  }

  get dateToInput(): Locator {
    return this.page.locator('input[type="date"]').last();
  }

  get exportButton(): Locator {
    return this.page.getByRole("button", { name: /^Export$/ });
  }

  get exportingButton(): Locator {
    return this.page.getByRole("button", { name: "Exporting…" });
  }

  get table(): Locator {
    return this.page.locator("table");
  }

  get tableRows(): Locator {
    return this.table.locator("tbody tr");
  }

  get emptyState(): Locator {
    return this.page.getByText("No transactions");
  }

  get prevPageButton(): Locator {
    return this.page.getByRole("button", { name: "Prev" });
  }

  get nextPageButton(): Locator {
    return this.page.getByRole("button", { name: "Next" });
  }

  async goto() {
    await this.page.goto("/payments");
  }

  async search(value: string) {
    await this.searchInput.fill(value);
  }

  async filterByStatus(status: string) {
    await this.statusSelect.selectOption(status);
  }

  async filterByMethod(method: string) {
    await this.methodSelect.selectOption(method);
  }

  async setDateFrom(value: string) {
    await this.dateFromInput.fill(value);
  }

  async setDateTo(value: string) {
    await this.dateToInput.fill(value);
  }

  async clickExport() {
    await this.exportButton.click();
  }

  async expectLoaded() {
    await expect(this.table).toBeVisible();
  }

  async expectRowCountAtLeast(min: number) {
    await expect(this.tableRows).toHaveCount(await this.tableRows.count());
    expect(await this.tableRows.count()).toBeGreaterThanOrEqual(min);
  }
}
