import { Page, Locator, expect } from "@playwright/test";

/**
 * Delivery Tracking screen (app/(admin)/delivery/page.tsx).
 * No forms here besides filters (status tabs + search) — see §3a note in
 * delivery.spec.ts. There is NO zone filter dropdown in the actual code
 * (lib/api/delivery.ts supports a `zone` query arg, but the page never
 * wires up a UI control for it) — discrepancy vs. requirement.md/REQ-006's
 * implication that zone filtering is user-facing here.
 */
export class DeliveryPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto("/delivery");
  }

  // --- Stat cards ----------------------------------------------------------
  statCard(label: string): Locator {
    return this.page.getByText(label, { exact: true });
  }

  get dispatchedStatCard(): Locator {
    return this.statCard("Dispatched (this page)");
  }

  get outForDeliveryStatCard(): Locator {
    return this.statCard("Out for Delivery");
  }

  get deliveredStatCard(): Locator {
    return this.statCard("Delivered");
  }

  // --- Status tabs ---------------------------------------------------------
  statusTab(label: string): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }

  // --- Search ----------------------------------------------------------------
  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search order, AWB, customer…");
  }

  // --- Table -----------------------------------------------------------------
  columnHeader(label: string): Locator {
    return this.page.locator("th").filter({ hasText: label });
  }

  get tableRows(): Locator {
    return this.page.locator("tbody tr");
  }

  rowByOrderNumber(orderNumber: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: orderNumber });
  }

  get noResultsEmptyState(): Locator {
    return this.page.getByText("No deliveries match");
  }

  // --- Pagination ------------------------------------------------------------
  get prevButton(): Locator {
    return this.page.getByRole("button", { name: "Prev" });
  }

  get nextButton(): Locator {
    return this.page.getByRole("button", { name: "Next" });
  }

  // --- Actions -----------------------------------------------------------
  async filterByStatus(label: string) {
    await this.statusTab(label).click();
  }

  async search(query: string) {
    await this.searchInput.fill(query);
  }

  async expectNoResults() {
    await expect(this.noResultsEmptyState).toBeVisible();
  }

  async expectColumnsVisible() {
    for (const col of ["Order", "Customer", "City", "AWB", "Agent", "Zone", "Status", "ETA"]) {
      await expect(this.columnHeader(col)).toBeVisible();
    }
  }
}
