import { Page, Locator, expect } from "@playwright/test";

/**
 * Customers (app/(admin)/customers/page.tsx). 3 stat cards (Total
 * Customers / Active (this page) / Blocked (this page)), search, a free-text
 * city filter <input> (not a dropdown, despite the requirement doc implying
 * one — verified directly in code), a status <select>, Export button, and a
 * per-row Block/Unblock icon button with a `title` attribute (no visible
 * text) so it's targeted via getByTitle.
 */
export class CustomersPage {
  constructor(private page: Page) {}

  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search by name, phone, email, city…");
  }

  get cityFilterInput(): Locator {
    return this.page.getByPlaceholder("Filter by city");
  }

  get statusFilterSelect(): Locator {
    return this.page.getByRole("combobox");
  }

  get exportButton(): Locator {
    return this.page.getByRole("button", { name: /Export/ });
  }

  get totalCustomersCard(): Locator {
    return this.page.getByText("Total Customers").locator("..");
  }

  get activeCard(): Locator {
    return this.page.getByText("Active (this page)").locator("..");
  }

  get blockedCard(): Locator {
    return this.page.getByText("Blocked (this page)").locator("..");
  }

  get emptyState(): Locator {
    return this.page.getByText("No customers found");
  }

  get tableRows(): Locator {
    return this.page.locator("tbody tr");
  }

  rowByName(name: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: name });
  }

  blockButtonForRow(name: string): Locator {
    return this.rowByName(name).getByTitle("Block customer");
  }

  unblockButtonForRow(name: string): Locator {
    return this.rowByName(name).getByTitle("Unblock customer");
  }

  statusChipForRow(name: string): Locator {
    return this.rowByName(name).getByText(/^(Active|Blocked)$/);
  }

  async goto() {
    await this.page.goto("/customers");
    await expect(this.searchInput).toBeVisible();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async filterByCity(city: string) {
    await this.cityFilterInput.fill(city);
  }

  async filterByStatus(label: "All Status" | "Active" | "Blocked" | "Inactive") {
    await this.statusFilterSelect.selectOption({ label });
  }

  async blockCustomer(name: string) {
    await this.blockButtonForRow(name).click();
  }

  async unblockCustomer(name: string) {
    await this.unblockButtonForRow(name).click();
  }

  async expectRowVisible(name: string) {
    await expect(this.rowByName(name)).toBeVisible();
  }

  async expectRowHidden(name: string) {
    await expect(this.rowByName(name)).toHaveCount(0);
  }

  async expectCustomerStatus(name: string, status: "Active" | "Blocked") {
    await expect(this.statusChipForRow(name)).toHaveText(status);
  }
}
