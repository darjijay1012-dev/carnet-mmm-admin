import { Page, Locator, expect } from "@playwright/test";

/**
 * COD Management screen (app/(admin)/cod/page.tsx).
 * 4 KPI cards, search + status filter, per-row "Mark Collected" action.
 */
export class CodPage {
  constructor(private page: Page) {}

  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search order or customer…");
  }

  get statusSelect(): Locator {
    return this.page.locator("select");
  }

  get pendingCodKpi(): Locator {
    return this.page.getByText("Pending COD").locator("..");
  }

  get pendingAmountKpi(): Locator {
    return this.page.getByText("Pending Amount").locator("..");
  }

  get collectedTodayKpi(): Locator {
    return this.page.getByText("Collected Today").locator("..");
  }

  get collectedAmountKpi(): Locator {
    return this.page.getByText("Collected Amount").locator("..");
  }

  get table(): Locator {
    return this.page.locator("table");
  }

  get tableRows(): Locator {
    return this.table.locator("tbody tr");
  }

  get emptyState(): Locator {
    return this.page.getByText("No COD orders");
  }

  markCollectedButtonForRow(row: Locator): Locator {
    return row.getByRole("button", { name: "Mark Collected" });
  }

  async goto() {
    await this.page.goto("/cod");
  }

  async search(value: string) {
    await this.searchInput.fill(value);
  }

  async filterByStatus(status: string) {
    await this.statusSelect.selectOption(status);
  }

  async expectKpisVisible() {
    await expect(this.page.getByText("Pending COD")).toBeVisible();
    await expect(this.page.getByText("Pending Amount")).toBeVisible();
    await expect(this.page.getByText("Collected Today")).toBeVisible();
    await expect(this.page.getByText("Collected Amount")).toBeVisible();
  }

  async expectLoaded() {
    await expect(this.table).toBeVisible();
  }

  rowByOrderNumber(orderNumber: string): Locator {
    return this.tableRows.filter({ hasText: orderNumber });
  }
}
