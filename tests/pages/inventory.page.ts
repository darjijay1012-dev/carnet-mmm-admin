import { Page, Locator, expect } from "@playwright/test";

/**
 * Inventory (app/(admin)/inventory/page.tsx). Status tabs are plain
 * <button>s with visible text, so getByRole("button", {name}) is exact and
 * stable. The inline stock editor is a bare <input type="number"> per row
 * with no accessible name — scoped via the row's text (product name).
 */
export class InventoryPage {
  constructor(private page: Page) {}

  statusTab(label: "All" | "In Stock" | "Low Stock" | "Out of Stock"): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }

  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search by name or SKU…");
  }

  get importCsvButton(): Locator {
    return this.page.getByRole("button", { name: /Import CSV/ });
  }

  get exportCsvButton(): Locator {
    return this.page.getByRole("button", { name: /Export CSV/ });
  }

  get emptyState(): Locator {
    return this.page.getByText("No inventory rows");
  }

  get tableRows(): Locator {
    return this.page.locator("tbody tr");
  }

  rowByName(name: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: name });
  }

  stockInputForRow(name: string): Locator {
    return this.rowByName(name).locator('input[type="number"]');
  }

  statusBadgeForRow(name: string): Locator {
    return this.rowByName(name).locator("span.rounded-pill");
  }

  get prevPageButton(): Locator {
    return this.page.getByRole("button", { name: "Prev" });
  }

  get nextPageButton(): Locator {
    return this.page.getByRole("button", { name: "Next" });
  }

  async goto() {
    await this.page.goto("/inventory");
    await expect(this.searchInput).toBeVisible();
  }

  async selectStatusTab(label: "All" | "In Stock" | "Low Stock" | "Out of Stock") {
    await this.statusTab(label).click();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  /** Commits via blur, matching the app's onBlur handler. */
  async setStockAndBlur(name: string, value: string) {
    const input = this.stockInputForRow(name);
    await input.fill(value);
    await input.blur();
  }

  async setStockAndPressEnter(name: string, value: string) {
    const input = this.stockInputForRow(name);
    await input.fill(value);
    await input.press("Enter");
  }

  async setStockAndPressEscape(name: string, value: string) {
    const input = this.stockInputForRow(name);
    await input.fill(value);
    await input.press("Escape");
  }

  async expectStockValue(name: string, value: string) {
    await expect(this.stockInputForRow(name)).toHaveValue(value);
  }

  async expectRowVisible(name: string) {
    await expect(this.rowByName(name)).toBeVisible();
  }
}
