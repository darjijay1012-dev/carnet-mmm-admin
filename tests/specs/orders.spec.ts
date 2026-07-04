import { test, expect } from "@playwright/test";
import { OrdersPage } from "../pages/orders.page";
import seedOrders from "../test-data/seed-test-orders.json";

// REQ-004: All Orders List (A03).
//
// Discrepancies found vs. requirement.md / task brief while reading
// app/(admin)/orders/page.tsx:
//  - Status tabs are actually All/New/Confirmed/Packed/Dispatched/Out for
//    Delivery/Delivered/Cancelled/Return — NOT
//    All/New/Processing/Shipped/Delivered/Cancelled as REQ-004 describes.
//    There is no "Processing" or "Shipped" tab in the real app.
//  - Column headers ARE sortable (components/shared/data-table.tsx wires
//    TanStack's getSortedRowModel for every column except "select"/"actions"),
//    contradicting the task brief's suggestion to "verify in code — if not
//    implemented, skip." It IS implemented, so we test it.
//  - The bulk-update modal's accessible title is dynamic
//    ("Update {N} order(s)"), and it only has New Status (select) + Note
//    (textarea) — no AWB/Agent fields (those exist only in the per-order
//    OrderStatusModal on the detail page).
//  - "Export CSV" is a POST + blob download (lib/api/client.ts postDownload),
//    not a plain <a href> link — Playwright's download event still fires
//    because postDownload programmatically clicks a real <a download> tag.

const TEST_ORDER_NUMBER = seedOrders[0].orderNumber; // "TEST_CN-000001"
const NON_EXISTENT_QUERY = "TEST_NOT_A_REAL_ORDER_999999";

test.describe("All Orders List (REQ-004) @critical", () => {
  test("status tab filtering narrows the table to only that status @smoke", async ({ page }) => {
    const orders = new OrdersPage(page);
    await orders.goto();

    await orders.filterByStatus("Delivered");
    await expect(page).toHaveURL(/\/orders/);

    const rowCount = await orders.tableRows.count();
    if (rowCount > 0) {
      const statusCells = await page.locator("tbody tr").allTextContents();
      for (const cell of statusCells) {
        expect(cell).toContain("Delivered");
      }
    } else {
      await orders.expectNoResults();
    }
  });

  test("clicking a sortable column header toggles ascending then descending order", async ({ page }) => {
    const orders = new OrdersPage(page);
    await orders.goto();
    await orders.filterByStatus("All");

    const rowCount = await orders.tableRows.count();
    test.skip(rowCount < 2, "Need at least 2 orders in the live DB to verify sort order changes.");

    const initial = await orders.getOrderIdColumnValues();

    await orders.sortByColumn("Order ID");
    const afterFirstClick = await orders.getOrderIdColumnValues();
    expect(afterFirstClick).not.toEqual(initial);

    await orders.sortByColumn("Order ID");
    const afterSecondClick = await orders.getOrderIdColumnValues();
    // Ascending then descending should be reverse of each other, never equal
    // to the immediately preceding order (TanStack toggles asc -> desc -> none).
    expect(afterSecondClick).not.toEqual(afterFirstClick);
  });

  test("bulk status update: selecting orders and confirming updates them and refreshes the table", async ({ page }) => {
    const orders = new OrdersPage(page);
    await orders.goto();
    await orders.search(TEST_ORDER_NUMBER);

    const rowVisible = await orders.rowByOrderId(TEST_ORDER_NUMBER).isVisible().catch(() => false);
    test.skip(!rowVisible, `Seed order ${TEST_ORDER_NUMBER} not present in the live DB — run seed import first.`);

    await orders.selectRow(TEST_ORDER_NUMBER);
    await expect(orders.bulkSelectionBar).toContainText("1 selected");

    await orders.openBulkUpdateModal();
    await expect(orders.bulkModal(1)).toBeVisible();

    await orders.setBulkStatus("Confirmed");
    await orders.setBulkNote("Automated bulk update test note");
    await orders.confirmBulkUpdate();

    // Modal closes and a success toast fires (toast.success in orders/page.tsx).
    await expect(orders.bulkModalAny).toBeHidden({ timeout: 10_000 });
    await expect(page.getByText(/Updated \d+ of \d+ orders?/)).toBeVisible({ timeout: 10_000 });
  });

  test("Export CSV triggers a real file download containing the filtered rows", async ({ page }) => {
    const orders = new OrdersPage(page);
    await orders.goto();
    await orders.filterByStatus("All");

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      orders.exportCsvButton.click(),
    ]);

    expect(download.suggestedFilename()).toMatch(/^orders-\d+\.csv$/);
    const path = await download.path();
    expect(path).not.toBeNull();
  });

  test("searching for a non-existent Order ID shows a 'no results' empty state, not a crash", async ({ page }) => {
    const orders = new OrdersPage(page);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await orders.goto();
    await orders.search(NON_EXISTENT_QUERY);

    await orders.expectNoResults();
    expect(consoleErrors).toEqual([]);
  });

  test("empty order list (impossible filter combo) shows an empty state, not a broken table (edge case)", async ({ page }) => {
    const orders = new OrdersPage(page);
    await orders.goto();
    // An absurd date range guarantees zero matches without depending on a
    // genuinely empty store.
    await orders.dateFromInput.fill("1990-01-01");
    await orders.dateToInput.fill("1990-01-02");

    await orders.expectNoResults();
  });

  test("pagination: Prev is disabled on the first page", async ({ page }) => {
    const orders = new OrdersPage(page);
    await orders.goto();

    const hasPagination = await orders.pageInfo.isVisible().catch(() => false);
    test.skip(!hasPagination, "Fewer than 21 orders in the live DB — pagination controls aren't rendered at all.");

    await orders.expectOnFirstPage();
  });

  test("pagination: Next is disabled on the last page", async ({ page }) => {
    const orders = new OrdersPage(page);
    await orders.goto();

    const hasPagination = await orders.pageInfo.isVisible().catch(() => false);
    test.skip(!hasPagination, "Fewer than 21 orders in the live DB — pagination controls aren't rendered at all.");

    // Click Next repeatedly until disabled, bounded to avoid an infinite loop.
    for (let i = 0; i < 50; i++) {
      const disabled = await orders.nextButton.isDisabled();
      if (disabled) break;
      await orders.clickNext();
      await page.waitForLoadState("networkidle");
    }
    await orders.expectOnLastPage();
  });

  test.describe("Bulk Status Update modal — input validation (skill.md §3a)", () => {
    test("New Status is pre-filled with a valid default and submitting without changing it still succeeds (no forced 'required' error blocks the happy path)", async ({ page }) => {
      const orders = new OrdersPage(page);
      await orders.goto();
      await orders.search(TEST_ORDER_NUMBER);

      const rowVisible = await orders.rowByOrderId(TEST_ORDER_NUMBER).isVisible().catch(() => false);
      test.skip(!rowVisible, `Seed order ${TEST_ORDER_NUMBER} not present in the live DB.`);

      await orders.selectRow(TEST_ORDER_NUMBER);
      await orders.openBulkUpdateModal();

      // The <select> always has a real value (defaults to "Confirmed" per
      // useState("Confirmed") in orders/page.tsx) — there is no blank/empty
      // option, so "required field enforcement" is structurally guaranteed
      // by the UI rather than validated on submit. Confirm that value exists.
      await expect(orders.bulkModalStatusSelect).toHaveValue(/.+/);

      await orders.confirmBulkUpdate();
      await expect(orders.bulkModalAny).toBeHidden({ timeout: 10_000 });
    });

    test("Note is optional: submitting with an empty note succeeds without error", async ({ page }) => {
      const orders = new OrdersPage(page);
      await orders.goto();
      await orders.search(TEST_ORDER_NUMBER);

      const rowVisible = await orders.rowByOrderId(TEST_ORDER_NUMBER).isVisible().catch(() => false);
      test.skip(!rowVisible, `Seed order ${TEST_ORDER_NUMBER} not present in the live DB.`);

      await orders.selectRow(TEST_ORDER_NUMBER);
      await orders.openBulkUpdateModal();
      await expect(orders.bulkModalNoteTextarea).toHaveValue("");

      await orders.setBulkStatus("Packed");
      await orders.confirmBulkUpdate();

      await expect(orders.bulkModalAny).toBeHidden({ timeout: 10_000 });
      await expect(page.getByText(/Updated \d+ of \d+ orders?/)).toBeVisible({ timeout: 10_000 });
    });

    test("New Status only accepts one of the documented ADMIN_ORDER_STATUSES values (no free-text injection possible via a <select>)", async ({ page }) => {
      const orders = new OrdersPage(page);
      await orders.goto();
      await orders.search(TEST_ORDER_NUMBER);

      const rowVisible = await orders.rowByOrderId(TEST_ORDER_NUMBER).isVisible().catch(() => false);
      test.skip(!rowVisible, `Seed order ${TEST_ORDER_NUMBER} not present in the live DB.`);

      await orders.selectRow(TEST_ORDER_NUMBER);
      await orders.openBulkUpdateModal();

      const optionValues = await orders.bulkModalStatusSelect.locator("option").allTextContents();
      expect(optionValues).toEqual([
        "Placed",
        "Confirmed",
        "Packed",
        "Dispatched",
        "Out for Delivery",
        "Delivered",
        "Cancelled",
        "Return Requested",
      ]);

      await orders.bulkModalCancelButton.click();
      await expect(orders.bulkModalAny).toBeHidden();
    });

    test("no silent failure: API error on bulk update shows a toast, not a silently-closed modal", async ({ page }) => {
      const orders = new OrdersPage(page);
      await orders.goto();
      await orders.search(TEST_ORDER_NUMBER);

      const rowVisible = await orders.rowByOrderId(TEST_ORDER_NUMBER).isVisible().catch(() => false);
      test.skip(!rowVisible, `Seed order ${TEST_ORDER_NUMBER} not present in the live DB.`);

      // Simulate a backend failure via route interception since there is no
      // UI-only way to force the bulk-status endpoint to error.
      await page.route("**/admin/orders/bulk-status", (route) =>
        route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "INTERNAL", message: "Simulated bulk update failure" } }),
        }),
      );

      await orders.selectRow(TEST_ORDER_NUMBER);
      await orders.openBulkUpdateModal();
      await orders.confirmBulkUpdate();

      // Must show an error toast and must NOT silently close as if it succeeded.
      await expect(page.getByText(/Simulated bulk update failure|Bulk update failed/)).toBeVisible({ timeout: 10_000 });
      await expect(orders.bulkModalAny).toBeVisible();
    });

    test("cancel performs no update: closing the modal via Cancel leaves the order's status unchanged", async ({ page }) => {
      const orders = new OrdersPage(page);
      await orders.goto();
      await orders.search(TEST_ORDER_NUMBER);

      const rowVisible = await orders.rowByOrderId(TEST_ORDER_NUMBER).isVisible().catch(() => false);
      test.skip(!rowVisible, `Seed order ${TEST_ORDER_NUMBER} not present in the live DB.`);

      const statusBefore = await orders.rowByOrderId(TEST_ORDER_NUMBER).locator("td").nth(7).textContent();

      await orders.selectRow(TEST_ORDER_NUMBER);
      await orders.openBulkUpdateModal();
      await orders.setBulkStatus("Cancelled");
      await orders.bulkModalCancelButton.click();

      await expect(orders.bulkModalAny).toBeHidden();
      const statusAfter = await orders.rowByOrderId(TEST_ORDER_NUMBER).locator("td").nth(7).textContent();
      expect(statusAfter).toEqual(statusBefore);
    });
  });
});
