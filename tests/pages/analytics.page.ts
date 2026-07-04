import { Page, Locator, expect } from "@playwright/test";

/**
 * Revenue Analytics (app/(admin)/analytics/page.tsx). Custom date-range
 * inputs have no labels/data-testid — there are exactly two <input
 * type="date"> in the filter row, targeted by order. Asymmetric validation
 * confirmed in code: setting "From" after an existing "To" silently clears
 * "To" (handleFromChange), while setting "To" before "From" is BLOCKED with
 * a toast and the value is never applied (handleToChange) — both are real,
 * intentional behaviors, not a bug, so both get tested as-is.
 */
export class AnalyticsPage {
  constructor(private page: Page) {}

  get dateInputs(): Locator {
    return this.page.locator('input[type="date"]');
  }

  get fromDateInput(): Locator {
    return this.dateInputs.nth(0);
  }

  get toDateInput(): Locator {
    return this.dateInputs.nth(1);
  }

  get clearButton(): Locator {
    return this.page.getByRole("button", { name: "Clear" });
  }

  periodButton(period: "7D" | "30D" | "90D"): Locator {
    return this.page.getByRole("button", { name: period, exact: true });
  }

  get exportButton(): Locator {
    return this.page.getByRole("button", { name: /^Export Report$|^Exporting…$/ });
  }

  get totalRevenueCard(): Locator {
    return this.page.getByText("Total Revenue").locator("..");
  }

  get ordersKpiCard(): Locator {
    return this.page.getByText("Orders", { exact: true }).locator("..");
  }

  get revenueTrendEmptyState(): Locator {
    return this.page.getByText("No revenue in this range");
  }

  get customRangeCaption(): Locator {
    return this.page.getByText(/Showing .+ → .+/);
  }

  async goto() {
    await this.page.goto("/analytics");
  }

  async selectPeriod(period: "7D" | "30D" | "90D") {
    await this.periodButton(period).click();
  }

  async setFromDate(value: string) {
    await this.fromDateInput.fill(value);
  }

  async setToDate(value: string) {
    await this.toDateInput.fill(value);
  }

  async expectPeriodButtonsDisabled() {
    await expect(this.periodButton("7D")).toBeDisabled();
    await expect(this.periodButton("30D")).toBeDisabled();
    await expect(this.periodButton("90D")).toBeDisabled();
  }

  async exportReport() {
    await this.exportButton.click();
  }
}
