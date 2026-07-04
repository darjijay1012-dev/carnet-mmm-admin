import { test, expect, Page } from "@playwright/test";
import { InventoryPage } from "../pages/inventory.page";
import { ProductFormPage } from "../pages/product-form.page";
import { ProductsPage } from "../pages/products.page";
import { ConfirmDeleteModalPage } from "../pages/confirm-delete-modal.page";

// REQ-011: Inventory Management (A10) @regression
// app/(admin)/inventory/page.tsx has no low-stock banner of its own — that
// banner only exists on /products (see "View Low Stock →" link there). This
// suite does NOT invent a banner-count test on /inventory; the count check
// is performed on the Products page banner instead, which is the actual
// implementation.
//
// CONFIRMED GAP: StockEditor's commit() (app/(admin)/inventory/page.tsx)
// only guards `Number.isNaN(n) || n === row.stock` — there is no `n < 0`
// check anywhere. The negative-stock test below asserts the REQUIRED
// behavior (blocked); if the app accepts a negative value, that confirms
// this gap.

async function firstAvailableCategory(page: Page): Promise<string> {
  const form = new ProductFormPage(page);
  const options = await form.categorySelect.locator("option").allTextContents();
  const real = options.find((o) => o.trim() && o.trim() !== "Select category");
  if (!real) throw new Error("No categories exist — create one before running this suite.");
  return real;
}

async function createTestProduct(page: Page, stock: number, lowStockThreshold = 5): Promise<string> {
  const name = `TEST_Product_${Date.now()}`;
  const form = new ProductFormPage(page);
  await form.gotoNew();
  await form.nameInput.fill(name);
  await form.brandInput.fill("TEST_Brand");
  await form.categorySelect.selectOption({ label: await firstAvailableCategory(page) });
  await form.mrpInput.fill("100");
  await form.salePriceInput.fill("80");
  await form.stockQtyInput.fill(String(stock));
  await form.lowThresholdInput.fill(String(lowStockThreshold));
  await form.publishButton.click();
  await form.expectOnProductDetail();
  return name;
}

async function deleteProduct(page: Page, name: string) {
  const products = new ProductsPage(page);
  await products.goto();
  await products.search(name);
  if (await products.rowByName(name).count()) {
    await products.clickDelete(name);
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("product", name);
  }
}

test.describe("Inventory Management (REQ-011) @regression", () => {
  test("inline stock edit saves on blur without a full page reload @critical", async ({ page }) => {
    const name = await createTestProduct(page, 20);
    const inventory = new InventoryPage(page);
    await inventory.goto();
    await inventory.search(name);
    await inventory.expectRowVisible(name);

    let navigated = false;
    page.on("framenavigated", () => (navigated = true));

    await inventory.setStockAndBlur(name, "35");
    await expect(page.getByText(`${name} → 35 units`)).toBeVisible();
    await inventory.expectStockValue(name, "35");
    expect(navigated).toBe(false);

    await deleteProduct(page, name);
  });

  test("inline stock edit commits on Enter", async ({ page }) => {
    const name = await createTestProduct(page, 10);
    const inventory = new InventoryPage(page);
    await inventory.goto();
    await inventory.search(name);

    await inventory.setStockAndPressEnter(name, "42");
    await expect(page.getByText(`${name} → 42 units`)).toBeVisible();
    await inventory.expectStockValue(name, "42");

    await deleteProduct(page, name);
  });

  test("inline stock edit cancels on Escape, reverting the displayed value", async ({ page }) => {
    const name = await createTestProduct(page, 15);
    const inventory = new InventoryPage(page);
    await inventory.goto();
    await inventory.search(name);

    await inventory.setStockAndPressEscape(name, "999");
    // Escape resets the local `val` state back to row.stock, but does not
    // blur the input — verify the displayed value reverted.
    await inventory.expectStockValue(name, "15");

    await deleteProduct(page, name);
  });

  test("setting stock to 0 flags the product as Out of Stock elsewhere in the app", async ({ page }) => {
    const name = await createTestProduct(page, 10);
    const inventory = new InventoryPage(page);
    await inventory.goto();
    await inventory.search(name);
    await inventory.setStockAndBlur(name, "0");
    await expect(inventory.statusBadgeForRow(name)).toHaveText("Out of Stock");

    // Cross-check on the Products page too (StockBadge renders "Out of
    // Stock" when stock === 0).
    const products = new ProductsPage(page);
    await products.goto();
    await products.search(name);
    await expect(products.rowByName(name).getByText("Out of Stock")).toBeVisible();

    await deleteProduct(page, name);
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("App Bug (validation) gap: a negative stock value is NOT blocked by the inline editor @critical", async ({ page }) => {
      // commit() in app/(admin)/inventory/page.tsx only checks
      // Number.isNaN(n) and n === row.stock — there is no `n < 0` guard.
      // REQ-011's edge case requires negative stock to be blocked. Tested
      // against the REQUIRED behavior: the UI should show an error and/or
      // refuse to save -50. If it saves successfully instead, that IS the
      // confirmed bug, not a mistake in this test.
      const name = await createTestProduct(page, 10);
      const inventory = new InventoryPage(page);
      await inventory.goto();
      await inventory.search(name);

      await inventory.setStockAndBlur(name, "-50");

      // REQUIRED: either an error toast appears, or the value is rejected
      // and reverted to the prior stock (10) — never silently saved as -50.
      const revertedToPrior = inventory.stockInputForRow(name);
      await expect(revertedToPrior).not.toHaveValue("-50");

      await deleteProduct(page, name);
    });

    test("type correctness: a non-numeric paste into the stock input is rejected by the number input itself", async ({ page }) => {
      const name = await createTestProduct(page, 10);
      const inventory = new InventoryPage(page);
      await inventory.goto();
      await inventory.search(name);

      const input = inventory.stockInputForRow(name);
      await input.fill("abc");
      // type="number" leaves this empty rather than literal "abc".
      await expect(input).toHaveValue("");

      await deleteProduct(page, name);
    });

    test("no silent failure: blurring with the value unchanged makes no update call and shows no toast", async ({ page }) => {
      const name = await createTestProduct(page, 25);
      const inventory = new InventoryPage(page);
      await inventory.goto();
      await inventory.search(name);

      const input = inventory.stockInputForRow(name);
      await input.click();
      await input.blur();

      // n === row.stock short-circuits commit() — no success toast, no
      // error toast, value remains 25. This IS the correct/expected no-op,
      // distinct from the negative-stock silent-failure gap above.
      await expect(page.getByText(`${name} →`)).toHaveCount(0);
      await inventory.expectStockValue(name, "25");

      await deleteProduct(page, name);
    });
  });

  test.describe("Status tabs and search", () => {
    test("status tabs filter the table to the matching stock status @regression", async ({ page }) => {
      const lowName = await createTestProduct(page, 2, 5); // 2 <= 5 -> Low Stock
      const inventory = new InventoryPage(page);
      await inventory.goto();
      await inventory.search(lowName);
      await inventory.selectStatusTab("Low Stock");
      await inventory.expectRowVisible(lowName);

      await inventory.selectStatusTab("Out of Stock");
      await expect(inventory.rowByName(lowName)).toHaveCount(0);

      await deleteProduct(page, lowName);
    });

    test("empty state renders for a search with no matches, not a crash", async ({ page }) => {
      const inventory = new InventoryPage(page);
      await inventory.goto();
      await inventory.search(`TEST_DOES_NOT_EXIST_${Date.now()}`);
      await expect(inventory.emptyState).toBeVisible();
    });
  });
});
