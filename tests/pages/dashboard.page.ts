import { Page, Locator, expect } from "@playwright/test";

/**
 * Dashboard screen (app/(admin)/dashboard/page.tsx).
 * No page heading and no data-testid anywhere — every locator below falls
 * through to getByRole/getByText per skill.md's selector priority order.
 * KPI cards render via components/shared/kpi-card.tsx (label text + value
 * text, no distinguishing role besides the optional "Low Stock Alerts" one
 * which is a real button because it has an onClick).
 */
export class DashboardPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto("/dashboard");
  }

  // --- KPI cards ---------------------------------------------------------
  // Each card is a <div> containing the label <p> then the value <p> as the
  // very next sibling (kpi-card.tsx); the label text is unique on the page.
  kpiValue(label: "Orders Today" | "Today's Revenue" | "Pending Deliveries" | "Low Stock Alerts"): Locator {
    // Value is the large <p> immediately following the label <p> inside the
    // same card; targeting via xpath sibling since there's no testid/role.
    return this.page.getByText(label, { exact: true }).locator("xpath=following-sibling::p[1]");
  }

  get lowStockAlertsCard(): Locator {
    // This KPI card is the only one rendered as a clickable role="button"
    // (kpi-card.tsx sets role="button" only when onClick is passed).
    return this.page.getByRole("button").filter({ hasText: "Low Stock Alerts" });
  }

  // --- Revenue chart -------------------------------------------------------
  get revenueChartSection(): Locator {
    return this.page.getByText("Revenue Overview").locator("xpath=ancestor::div[contains(@class,'rounded-card')][1]");
  }

  periodButton(period: "7D" | "30D" | "90D"): Locator {
    return this.page.getByRole("button", { name: period, exact: true });
  }

  get ordersByCategorySection(): Locator {
    return this.page.getByText("Orders by Category");
  }

  // --- Recent orders table -------------------------------------------------
  get recentOrdersHeading(): Locator {
    return this.page.getByText("Recent Orders", { exact: true });
  }

  get viewAllOrdersLink(): Locator {
    return this.page.getByRole("link", { name: "View All →" });
  }

  recentOrderRow(orderId: string): Locator {
    return this.page.locator("tbody tr").filter({ hasText: orderId });
  }

  recentOrderRowEyeButton(orderId: string): Locator {
    return this.recentOrderRow(orderId).getByRole("link");
  }

  /** First data row in the Recent Orders table (used when the exact ID is unknown). */
  get firstRecentOrderRow(): Locator {
    return this.page.locator("tbody tr").first();
  }

  // --- Top selling -------------------------------------------------------
  get topSellingHeading(): Locator {
    return this.page.getByText("Top Selling This Week");
  }

  // --- Quick actions -------------------------------------------------------
  quickActionLink(label: string): Locator {
    return this.page.getByText(label, { exact: true }).locator("xpath=ancestor::a[1]");
  }

  async clickPeriod(period: "7D" | "30D" | "90D") {
    await this.periodButton(period).click();
  }

  async expectKpiCardsVisible() {
    for (const label of ["Orders Today", "Today's Revenue", "Pending Deliveries", "Low Stock Alerts"] as const) {
      await expect(this.page.getByText(label, { exact: true })).toBeVisible();
    }
  }

  async expectRevenueChartRendered() {
    await expect(this.revenueChartSection).toBeVisible();
  }

  async clickFirstRecentOrderRow() {
    await this.firstRecentOrderRow.getByRole("link").click();
  }
}
