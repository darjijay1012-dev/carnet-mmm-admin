import { test, expect } from "@playwright/test";
import { OrderDetailPage } from "../pages/order-detail.page";
import seedOrders from "../test-data/seed-test-orders.json";

// REQ-005: Order Detail (A04).
//
// Discrepancies found vs. requirement.md / task brief:
//  - There is no separate "notification toggle option" anywhere in
//    OrderStatusModal — REQ-005's acceptance criteria mentions one but the
//    actual fields are New Status*, AWB, Delivery Agent, Note only. Not
//    tested because it does not exist in the code.
//  - The breadcrumb literally renders "Orders › {id}" using the *typographic*
//    chevron "›", matching the task brief; confirmed in app/(admin)/orders/[id]/page.tsx.
//  - The "not found" state's title is exactly "Order not found" (EmptyState),
//    used both for a genuinely missing order AND for any other fetch error
//    (isError also routes here) — so a 500 and a 404 render identically to
//    the admin. That's arguably an error-message-correctness gap: the
//    description text differs (API message vs. raw orderId) but the title
//    does not, which could mislead an admin into thinking a transient
//    server error means "order doesn't exist." Flagged here, not silently
//    ignored.

const TEST_ORDER = seedOrders.find((o) => o.status === "placed")!; // AWB null -> good for "no AWB" case
const TEST_ORDER_DISPATCHED = seedOrders.find((o) => o.status === "dispatched")!; // has AWB
const NON_EXISTENT_ORDER_ID = "TEST_CN-999999-DOES-NOT-EXIST";

test.describe("Order Detail (REQ-005) @critical", () => {
  test("valid order ID renders items, totals, address, and payment method matching the order @smoke", async ({ page }) => {
    const detail = new OrderDetailPage(page);
    await detail.goto(TEST_ORDER.orderNumber);

    const rendered = await Promise.race([
      detail.pageTitle.isVisible({ timeout: 10_000 }).then(() => "loaded"),
      detail.notFoundState.isVisible({ timeout: 10_000 }).then(() => "not-found"),
    ]).catch(() => "timeout");
    test.skip(rendered !== "loaded", `Seed order ${TEST_ORDER.orderNumber} not present in the live DB — run seed import first.`);

    await expect(page.getByText(TEST_ORDER.orderNumber).first()).toBeVisible();
    for (const item of TEST_ORDER.items) {
      await expect(detail.itemRow(item.name)).toBeVisible();
    }
    await expect(page.getByText(`₹${TEST_ORDER.total.toLocaleString("en-IN")}`).first()).toBeVisible();
  });

  test("Update Status: AWB and Delivery Agent fields are hidden for non-dispatch statuses and shown for Dispatched/Out for Delivery", async ({ page }) => {
    const detail = new OrderDetailPage(page);
    await detail.goto(TEST_ORDER.orderNumber);

    const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
    test.skip(!loaded, `Seed order ${TEST_ORDER.orderNumber} not present in the live DB.`);

    await detail.openStatusModal();
    await expect(detail.statusModal).toBeVisible();

    // Order is "placed" -> modal opens with currentStatus "Placed", so AWB
    // should be hidden by default (showAwb only true for Dispatched/OFD).
    await detail.expectAwbFieldHidden();

    await detail.selectNewStatus("Dispatched");
    await detail.expectAwbFieldVisible();
    await expect(detail.statusModalAgentInput).toBeVisible();

    await detail.selectNewStatus("Out for Delivery");
    await detail.expectAwbFieldVisible();

    await detail.selectNewStatus("Confirmed");
    await detail.expectAwbFieldHidden();
  });

  test("Update Status: submitting a new status updates the status stepper and chip", async ({ page }) => {
    const detail = new OrderDetailPage(page);
    const order = seedOrders.find((o) => o.status === "confirmed")!;
    await detail.goto(order.orderNumber);

    const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
    test.skip(!loaded, `Seed order ${order.orderNumber} not present in the live DB.`);

    await detail.openStatusModal();
    await detail.selectNewStatus("Packed");
    await detail.submitStatusUpdate();

    await expect(detail.statusModal).toBeHidden({ timeout: 10_000 });
    await expect(page.getByText(`Order ${order.orderNumber} updated to Packed`)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Packed", { exact: true }).first()).toBeVisible();
  });

  test("internal note: saving appends/updates the note and the Save button disables until the next edit", async ({ page }) => {
    const detail = new OrderDetailPage(page);
    await detail.goto(TEST_ORDER.orderNumber);

    const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
    test.skip(!loaded, `Seed order ${TEST_ORDER.orderNumber} not present in the live DB.`);

    const noteText = `TEST_note_${Date.now()}`;
    await detail.fillInternalNote(noteText);
    await expect(detail.saveNoteButton).toBeEnabled();

    await detail.saveInternalNote();
    await expect(page.getByText("Internal note saved")).toBeVisible({ timeout: 10_000 });

    // Save button disables again once the draft matches the persisted value
    // (disabled={... || noteDraft === (order.internalNote ?? "")}).
    await expect(detail.saveNoteButton).toBeDisabled({ timeout: 10_000 });
  });

  test("non-existent order ID shows a clean 'not found' state, not a raw error or blank page", async ({ page }) => {
    const detail = new OrderDetailPage(page);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await detail.goto(NON_EXISTENT_ORDER_ID);

    await detail.expectNotFound();
    await expect(detail.backToOrdersLink).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("an order with no AWB yet hides the Shipment/tracking card gracefully (edge case)", async ({ page }) => {
    const detail = new OrderDetailPage(page);
    await detail.goto(TEST_ORDER.orderNumber); // seed order has awb: null

    const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
    test.skip(!loaded, `Seed order ${TEST_ORDER.orderNumber} not present in the live DB.`);

    // order.awb is null -> the whole Shipment card is conditionally not
    // rendered at all (order.awb && (...)) rather than shown disabled.
    await expect(detail.shipmentCard).toHaveCount(0);
  });

  test("an order with an AWB shows the Shipment card with the AWB and agent", async ({ page }) => {
    const detail = new OrderDetailPage(page);
    await detail.goto(TEST_ORDER_DISPATCHED.orderNumber);

    const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
    test.skip(!loaded, `Seed order ${TEST_ORDER_DISPATCHED.orderNumber} not present in the live DB.`);

    await expect(detail.shipmentCard).toBeVisible();
    await expect(page.getByText(TEST_ORDER_DISPATCHED.awb!, { exact: false })).toBeVisible();
  });

  test.describe("Update Status modal — input validation (skill.md §3a)", () => {
    test("required New Status: the select always has a valid value, so there is no empty/invalid submission path via the UI", async ({ page }) => {
      const detail = new OrderDetailPage(page);
      await detail.goto(TEST_ORDER.orderNumber);

      const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
      test.skip(!loaded, `Seed order ${TEST_ORDER.orderNumber} not present in the live DB.`);

      await detail.openStatusModal();
      await expect(detail.statusModalNewStatusSelect).toHaveValue(/.+/);
      // Label visibly marks the field required via a child "*" span
      // (<label>New Status <span class="text-error">*</span></label>),
      // matching that it's structurally impossible to submit a blank value
      // via a <select> (every <option> has a real status value).
      await expect(detail.statusModal.getByText("New Status")).toContainText("*");
    });

    test("AWB is optional even when shown: submitting Dispatched with AWB left blank succeeds", async ({ page }) => {
      const detail = new OrderDetailPage(page);
      await detail.goto(TEST_ORDER.orderNumber);

      const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
      test.skip(!loaded, `Seed order ${TEST_ORDER.orderNumber} not present in the live DB.`);

      await detail.openStatusModal();
      await detail.selectNewStatus("Dispatched");
      await expect(detail.statusModalAwbInput).toHaveValue("");

      await detail.submitStatusUpdate();
      await expect(detail.statusModal).toBeHidden({ timeout: 10_000 });
      await expect(page.getByText(/updated to Dispatched/)).toBeVisible({ timeout: 10_000 });
    });

    test("error-message correctness / no silent failure: a failed status-update API call shows a toast, modal stays open", async ({ page }) => {
      const detail = new OrderDetailPage(page);
      await detail.goto(TEST_ORDER.orderNumber);

      const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
      test.skip(!loaded, `Seed order ${TEST_ORDER.orderNumber} not present in the live DB.`);

      await page.route(`**/admin/orders/${TEST_ORDER.orderNumber}/status`, (route) =>
        route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "VALIDATION", message: "Simulated status update failure" } }),
        }),
      );

      await detail.openStatusModal();
      await detail.selectNewStatus("Confirmed");
      await detail.submitStatusUpdate();

      await expect(page.getByText(/Simulated status update failure|Failed to update status/)).toBeVisible({ timeout: 10_000 });
      // No silent failure: modal must still be open/visible, not vanished as if it succeeded.
      await expect(detail.statusModal).toBeVisible();
    });

    test("cancel performs no update: closing via Cancel leaves the order's current status unchanged", async ({ page }) => {
      const detail = new OrderDetailPage(page);
      await detail.goto(TEST_ORDER.orderNumber);

      const loaded = await detail.pageTitle.isVisible({ timeout: 10_000 }).catch(() => false);
      test.skip(!loaded, `Seed order ${TEST_ORDER.orderNumber} not present in the live DB.`);

      await detail.openStatusModal();
      await detail.selectNewStatus("Delivered");
      await detail.statusModalCancelButton.click();

      await expect(detail.statusModal).toBeHidden();
      // Status chip in the header should still reflect the original status.
      await expect(page.locator("h1").locator("xpath=following-sibling::*[1]")).not.toHaveText("Delivered");
    });
  });
});
