import { test, expect } from "@playwright/test";
import { ProductsPage } from "../pages/products.page";
import { ProductFormPage } from "../pages/product-form.page";
import { ConfirmDeleteModalPage } from "../pages/confirm-delete-modal.page";

// REQ-008: Products Management (A07) @critical
// All data here is live (real API via React Query/axios), so every test
// creates its own TEST_-prefixed product and cleans it up rather than
// relying on existing catalogue rows that may or may not exist.

test.describe("Products list (REQ-008) @critical", () => {
  test("search filters the table to matching products only @smoke", async ({ page }) => {
    const productName = `TEST_Product_${Date.now()}`;
    const form = new ProductFormPage(page);
    await form.gotoNew();
    await form.fillRequiredFields({
      name: productName,
      brand: "TEST_Brand",
      category: await firstAvailableCategory(page),
      mrp: 100,
      salePrice: 80,
    });
    await form.publishButton.click();
    await form.expectOnProductDetail();

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(productName);
    await products.expectRowVisible(productName);

    await products.search(`NOT_A_REAL_PRODUCT_${Date.now()}`);
    await products.expectEmptyState();

    // Cleanup via the shared delete-modal flow.
    await products.search(productName);
    await products.clickDelete(productName);
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("product", productName);
    await products.expectRowHidden(productName);
  });

  test("Active toggle deactivates a product without a full page reload @critical", async ({ page }) => {
    const productName = `TEST_Product_${Date.now()}`;
    const form = new ProductFormPage(page);
    await form.gotoNew();
    await form.fillRequiredFields({
      name: productName,
      brand: "TEST_Brand",
      category: await firstAvailableCategory(page),
      mrp: 100,
      salePrice: 80,
    });
    await form.publishButton.click();
    await form.expectOnProductDetail();

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(productName);
    await products.expectStatusToggleChecked(productName, true);

    // Track whether a full navigation/reload happens during the toggle.
    let navigated = false;
    page.on("framenavigated", () => (navigated = true));

    await products.toggleStatusForRow(productName);
    await products.expectStatusToggleChecked(productName, false);
    expect(navigated).toBe(false);

    // Cleanup.
    await products.clickDelete(productName);
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("product", productName);
  });

  test("Delete via the shared confirm-delete modal removes the product from the list @critical", async ({ page }) => {
    const productName = `TEST_Product_${Date.now()}`;
    const form = new ProductFormPage(page);
    await form.gotoNew();
    await form.fillRequiredFields({
      name: productName,
      brand: "TEST_Brand",
      category: await firstAvailableCategory(page),
      mrp: 150,
      salePrice: 120,
    });
    await form.publishButton.click();
    await form.expectOnProductDetail();

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(productName);
    await products.expectRowVisible(productName);

    await products.clickDelete(productName);
    const deleteModal = new ConfirmDeleteModalPage(page);
    // Type-to-confirm: wrong text keeps Delete disabled (REQ-023).
    await deleteModal.typeWrongNameAndExpectStillDisabled("product", productName);
    await deleteModal.confirmDelete("product", productName);

    await products.search(productName);
    await products.expectRowHidden(productName);
  });

  test("Duplicate action creates a second product entry @regression", async ({ page }) => {
    const runId = Date.now();
    const productName = `TEST_Product_${runId}`;
    const uniqueBrand = `TEST_Brand_${runId}`;
    const form = new ProductFormPage(page);
    await form.gotoNew();
    await form.fillRequiredFields({
      name: productName,
      brand: uniqueBrand,
      category: await firstAvailableCategory(page),
      mrp: 200,
      salePrice: 150,
    });
    await form.publishButton.click();
    await form.expectOnProductDetail();

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(productName);
    await products.clickDuplicate(productName);

    // useDuplicateProduct() only invalidates the products query; the actual
    // duplicate name (e.g. with a "(Copy)" suffix per REQ-008's edge case)
    // is decided server-side, not by client code we can read here — so we
    // assert the requirement's documented behavior (a second row appears)
    // without hardcoding an exact suffix string we haven't verified exists.
    // Searching by the run-unique brand (not the product name) ensures we
    // catch the duplicate even if its name differs from the original.
    await products.search(uniqueBrand);
    await expect(products.tableRows).toHaveCount(2, { timeout: 10_000 });

    // Cleanup both rows.
    const rows = products.tableRows;
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      const name = await rows.nth(0).locator("p").first().innerText();
      await products.clickDelete(name);
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("product", name);
    }
  });

  test("no-search-results shows an empty state, not a crash or blank table @regression", async ({ page }) => {
    const products = new ProductsPage(page);
    await products.goto();
    await products.search(`TEST_DOES_NOT_EXIST_${Date.now()}`);
    await products.expectEmptyState();
  });

  test("status filter narrows the table to only that status @regression", async ({ page }) => {
    const productName = `TEST_Product_${Date.now()}`;
    const form = new ProductFormPage(page);
    await form.gotoNew();
    await form.fillRequiredFields({
      name: productName,
      brand: "TEST_Brand",
      category: await firstAvailableCategory(page),
      mrp: 100,
      salePrice: 80,
    });
    await form.saveDraftButton.click();
    await form.expectOnProductDetail();

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(productName);
    await products.filterByStatus("Draft");
    await products.expectRowVisible(productName);

    await products.filterByStatus("Active");
    await products.expectRowHidden(productName);

    await products.filterByStatus("All Status");
    await products.search(productName);
    await products.clickDelete(productName);
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("product", productName);
  });
});

/** Reads the first real category option so tests don't hardcode catalogue data. */
async function firstAvailableCategory(page: import("@playwright/test").Page): Promise<string> {
  const form = new ProductFormPage(page);
  const options = await form.categorySelect.locator("option").allTextContents();
  const real = options.find((o) => o.trim() && o.trim() !== "Select category");
  if (!real) {
    throw new Error(
      "No categories exist in this environment — create at least one category before running product tests."
    );
  }
  return real;
}
