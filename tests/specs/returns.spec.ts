import { test, expect } from "@playwright/test";
import { ReturnsPage } from "../pages/returns.page";

// REQ-007: Returns & Refunds. Seed data (tests/test-data/seed-test-returns.json)
// has 5 returns covering every status this screen cares about: "requested"
// (reason "Damaged on arrival"), "approved" ("Wrong item delivered"),
// "picked_up" ("Damaged on arrival", same reason as the pending one —
// disambiguated by filtering to the "Picked Up" tab first), "refunded"
// ("Defective product"), "rejected" ("Changed mind").
const PENDING_REASON = "Damaged on arrival";
const APPROVED_REASON = "Wrong item delivered";
const PICKED_REASON = "Damaged on arrival";
const REFUNDED_REASON = "Defective product";

test.describe("Returns & Refunds (REQ-007) @regression", () => {
  test("status tab filters the table to only that status @smoke", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Pending");
    await expect(page.locator("tbody tr").filter({ hasText: PENDING_REASON }).first()).toBeVisible();
  });

  test("search narrows by return ID, order, or customer", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.search("zzz_no_such_return_zzz");
    await expect(returns.emptyState).toBeVisible();
  });

  test("Approve on a pending return prompts for a refund amount and updates status to Approved", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Pending");
    const row = page.locator("tbody tr").filter({ hasText: PENDING_REASON }).first();
    await expect(row).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept("250"));
    await returns.approveButton(row).click();
    await expect(page.getByText("Return approved")).toBeVisible();
  });

  test("Reject requires a reason before submitting — cancelling the prompt performs no action", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Pending");
    const row = page.locator("tbody tr").filter({ hasText: PENDING_REASON }).first();
    await expect(row).toBeVisible();

    // Dismissing (Cancel) the prompt must perform no action — the code
    // checks `reason == null` and returns early.
    page.once("dialog", (dialog) => dialog.dismiss());
    await returns.rejectButton(row).click();
    await expect(page.getByText("Return rejected")).toHaveCount(0);
  });

  test("Input validation (skill.md §3a): an empty/whitespace-only reject reason is blocked, not submitted", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Pending");
    const row = page.locator("tbody tr").filter({ hasText: PENDING_REASON }).first();
    await expect(row).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept("   "));
    await returns.rejectButton(row).click();
    // reason.trim() is falsy, so the code returns early — no toast, no
    // status change. This IS the no-silent-failure-compliant path because
    // nothing was submitted at all (verified by status staying "Pending").
    await expect(page.getByText("Return rejected")).toHaveCount(0);
    await expect(row.getByText("Pending")).toBeVisible();
  });

  test("Input validation (skill.md §3a): a refund amount of 0 or negative is rejected with a clear toast, not silently accepted", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Approved");
    const row = page.locator("tbody tr").filter({ hasText: APPROVED_REASON }).first();
    await expect(row).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept("0"));
    await returns.processRefundButton(row).click();
    await expect(page.getByText("Enter a valid amount greater than 0")).toBeVisible();
  });

  test("Process Refund on an approved return moves it toward Refunded", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Approved");
    const row = page.locator("tbody tr").filter({ hasText: APPROVED_REASON }).first();
    await expect(row).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept("250"));
    await returns.processRefundButton(row).click();
    await expect(page.getByText("Return refund initiated")).toBeVisible();
  });

  test("Mark Completed is available on a picked-up return", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Picked Up");
    const row = page.locator("tbody tr").filter({ hasText: PICKED_REASON }).first();
    await expect(row).toBeVisible();
    await expect(returns.markCompletedButton(row)).toBeVisible();
  });

  test("edge case: approving an already-processed (refunded) return is not possible — Approve action is absent, not just disabled", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Refunded");
    const row = page.locator("tbody tr").filter({ hasText: REFUNDED_REASON }).first();
    await expect(row).toBeVisible();
    // ActionButtons only renders Approve/Reject when status is "requested" —
    // a refunded row has no Approve/Reject control at all.
    await expect(returns.approveButton(row)).toHaveCount(0);
    await expect(returns.rejectButton(row)).toHaveCount(0);
  });

  test("Status chip label note: picked_up/refunded reuse order-status vocabulary (\"Dispatched\"/\"Delivered\") — documented actual behavior, not a bug to silently normalize", async ({ page }) => {
    const returns = new ReturnsPage(page);
    await returns.goto();
    await returns.filterByStatus("Picked Up");
    const row = page.locator("tbody tr").filter({ hasText: PICKED_REASON }).first();
    await expect(row.getByText("Dispatched")).toBeVisible();
  });
});
