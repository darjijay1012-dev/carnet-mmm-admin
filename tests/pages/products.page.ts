import { Page, Locator, expect } from "@playwright/test";

/**
 * Products list (app/(admin)/products/page.tsx). No page heading. Plain
 * <select> filters (no role="combobox"), so they're targeted by their
 * default-option text via getByRole("combobox") falls back to label-less
 * <select> -- Playwright still exposes a <select> as role="combobox".
 */
export class ProductsPage {
  constructor(private page: Page) {}

  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search by name, brand, SKU…");
  }

  get categoryFilterSelect(): Locator {
    return this.page.getByRole("combobox").nth(0);
  }

  get statusFilterSelect(): Locator {
    return this.page.getByRole("combobox").nth(1);
  }

  get addNewProductLink(): Locator {
    return this.page.getByRole("link", { name: "Add New Product" });
  }

  get importCsvButton(): Locator {
    return this.page.getByRole("button", { name: /Import CSV/ });
  }

  get templateButton(): Locator {
    return this.page.getByRole("button", { name: "Template" });
  }

  get lowStockBanner(): Locator {
    return this.page.getByText(/products need restocking/);
  }

  get emptyState(): Locator {
    return this.page.getByText("No products found");
  }

  get tableRows(): Locator {
    // Header row lives in <thead>; data rows are the only <tr>s in <tbody>.
    return this.page.locator("tbody tr");
  }

  get prevPageButton(): Locator {
    return this.page.getByRole("button", { name: "Prev" });
  }

  get nextPageButton(): Locator {
    return this.page.getByRole("button", { name: "Next" });
  }

  rowByName(name: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: name });
  }

  statusToggleForRow(name: string): Locator {
    return this.rowByName(name).getByRole("switch");
  }

  editButtonForRow(name: string): Locator {
    return this.rowByName(name).getByTitle("Edit");
  }

  duplicateButtonForRow(name: string): Locator {
    return this.rowByName(name).getByTitle(/Duplicate/);
  }

  deleteButtonForRow(name: string): Locator {
    return this.rowByName(name).getByTitle("Delete");
  }

  async goto() {
    await this.page.goto("/products");
    await expect(this.searchInput).toBeVisible();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async filterByStatus(label: "All Status" | "Active" | "Draft" | "Out of Stock") {
    await this.statusFilterSelect.selectOption({ label });
  }

  async filterByCategory(name: string) {
    await this.categoryFilterSelect.selectOption({ label: name });
  }

  async toggleStatusForRow(name: string) {
    await this.statusToggleForRow(name).click();
  }

  async clickEdit(name: string) {
    await this.editButtonForRow(name).click();
  }

  async clickDuplicate(name: string) {
    await this.duplicateButtonForRow(name).click();
  }

  async clickDelete(name: string) {
    await this.deleteButtonForRow(name).click();
  }

  async expectRowVisible(name: string) {
    await expect(this.rowByName(name)).toBeVisible();
  }

  async expectRowHidden(name: string) {
    await expect(this.rowByName(name)).toHaveCount(0);
  }

  async expectEmptyState() {
    await expect(this.emptyState).toBeVisible();
  }

  async expectStatusToggleChecked(name: string, checked: boolean) {
    await expect(this.statusToggleForRow(name)).toHaveAttribute(
      "aria-checked",
      String(checked)
    );
  }
}
