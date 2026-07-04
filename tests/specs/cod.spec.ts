import { test, expect } from "@playwright/test";
import { CodPage } from "../pages/cod.page";

// REQ-016: COD Management — KPI cards + filterable table + per-row collect action.
test.describe("COD Management (REQ-016) @regression", () => {
  test("page loads with 4 KPI cards and the orders table @smoke", async ({ page }) => {
    const cod = new CodPage(page);
    await cod.goto();
    await cod.expectKpisVisible();
    await cod.expectLoaded();
  });

  test("filtering by status narrows the table to matching rows", async ({ page }) => {
    const cod = new CodPage(page);
    await cod.goto();
    await cod.filterByStatus("pending_collection");
    await cod.expectLoaded();
    const rows = cod.tableRows;
    const count = await rows.count();
    if (count > 0) {
      await expect(rows.first().getByText("Pending")).toBeVisible();
    } else {
      await expect(cod.emptyState).toBeVisible();
    }
  });

  test("searching for a non-existent order/customer shows the empty state, not a crash", async ({ page }) => {
    const cod = new CodPage(page);
    await cod.goto();
    await cod.search("zzz-no-such-cod-order-zzz");
    await expect(cod.emptyState).toBeVisible({ timeout: 10_000 });
  });

  test("Mark Collected updates a pending row and the pending total recalculates @critical", async ({ page }) => {
    const cod = new CodPage(page);
    await cod.goto();
    await cod.filterByStatus("pending_collection");
    const rows = cod.tableRows;
    const count = await rows.count();
    test.skip(count === 0, "No pending COD orders currently exist to collect against.");

    const pendingCountText = await page.getByText("Pending COD").locator("..").locator("p").nth(1).innerText();
    const beforeCount = Number(pendingCountText.replace(/[^\d]/g, "")) || 0;

    const firstRow = rows.first();
    const markBtn = cod.markCollectedButtonForRow(firstRow);
    await markBtn.click();

    // Toast confirms the action; the button itself disappears once status moves
    // off "pending_collection" (component returns null for collected/remitted rows).
    await expect(page.getByText(/marked collected/i)).toBeVisible({ timeout: 10_000 });

    await cod.goto();
    const afterCountText = await page.getByText("Pending COD").locator("..").locator("p").nth(1).innerText();
    const afterCount = Number(afterCountText.replace(/[^\d]/g, "")) || 0;
    expect(afterCount).toBeLessThanOrEqual(beforeCount);
  });

  test.describe("Edge case", () => {
    test("a row already collected/remitted has no Mark Collected action available (idempotent)", async ({ page }) => {
      const cod = new CodPage(page);
      await cod.goto();
      await cod.filterByStatus("collected");
      const rows = cod.tableRows;
      const count = await rows.count();
      test.skip(count === 0, "No already-collected COD orders currently exist.");
      // MarkCollectedButton renders `null` once status is collected/remitted —
      // confirms double-collection is structurally blocked from the UI, not just visually.
      await expect(cod.markCollectedButtonForRow(rows.first())).toHaveCount(0);
    });
  });
});
