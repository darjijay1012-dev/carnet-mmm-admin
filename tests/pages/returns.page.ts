import { Page, Locator } from "@playwright/test";

/**
 * Returns & Refunds (app/(admin)/returns/page.tsx). Approve/Reject/Process
 * Refund/Mark Completed are all native window.prompt() dialogs, not real
 * form fields — there is no field-level validation UI here at all, only a
 * generic toast on bad input (e.g. "Enter a valid amount greater than 0").
 * Handle these via page.on("dialog") in the spec, not via Locator fills.
 * StatusChip labels are intentionally reused from the order-status
 * vocabulary: picked_up → "Dispatched", refunded → "Delivered" (confirmed
 * in code, not a typo to "fix").
 */
export class ReturnsPage {
  constructor(private page: Page) {}

  statusTab(label: "All" | "Pending" | "Approved" | "Rejected" | "Picked Up" | "Refunded"): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }

  get searchInput(): Locator {
    return this.page.getByPlaceholder("Search return ID, order, customer…");
  }

  get emptyState(): Locator {
    return this.page.getByText("No return requests");
  }

  rowByReturnId(id: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: id });
  }

  rowByOrderAndReason(orderNumber: string, reason: string): Locator {
    return this.page
      .locator("tbody tr")
      .filter({ hasText: orderNumber })
      .filter({ hasText: reason });
  }

  approveButton(row: Locator): Locator {
    return row.getByTitle("Approve");
  }

  rejectButton(row: Locator): Locator {
    return row.getByTitle("Reject");
  }

  processRefundButton(row: Locator): Locator {
    return row.getByTitle("Process refund");
  }

  markCompletedButton(row: Locator): Locator {
    return row.getByTitle("Mark completed");
  }

  async goto() {
    await this.page.goto("/returns");
  }

  async filterByStatus(label: "All" | "Pending" | "Approved" | "Rejected" | "Picked Up" | "Refunded") {
    await this.statusTab(label).click();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }
}
