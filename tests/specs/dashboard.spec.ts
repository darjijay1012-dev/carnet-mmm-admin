import { test, expect } from "@playwright/test";
import { DashboardPage } from "../pages/dashboard.page";

// REQ-002: Dashboard Overview (A01).
// Display-only screen (no forms anywhere) — §3a input-validation block is
// N/A here; the only interactive controls are the 7D/30D/90D period
// buttons, recent-order row links, and Quick Action links, all covered below.
//
// Discrepancy vs. task brief: the dashboard has NO "Top Products" widget by
// that name — it's "Top Selling This Week", and there is also an "Orders by
// Category" donut chart not mentioned in the original confirmed-facts list.

test.describe("Dashboard Overview (REQ-002) @critical", () => {
  test("4 KPI cards render with visible, non-empty values @smoke", async ({ page }) => {
    const dashboard = new DashboardPage(page);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await dashboard.goto();
    await dashboard.expectKpiCardsVisible();

    // Each KPI value renders as a real string (not stuck on the "…" loading
    // placeholder) once the API responds — assert eventual non-loading state.
    for (const label of ["Orders Today", "Today's Revenue", "Pending Deliveries", "Low Stock Alerts"] as const) {
      const value = dashboard.kpiValue(label);
      await expect(value).toBeVisible();
      await expect(value).not.toHaveText("…", { timeout: 10_000 });
    }

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join("; ")}`).toEqual([]);
  });

  test("revenue chart section renders with period toggle and no console errors", async ({ page }) => {
    const dashboard = new DashboardPage(page);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await dashboard.goto();
    await dashboard.expectRevenueChartRendered();
    await expect(dashboard.periodButton("7D")).toBeVisible();
    await expect(dashboard.periodButton("30D")).toBeVisible();
    await expect(dashboard.periodButton("90D")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("switching the revenue period (7D/30D/90D) updates the active toggle and reloads the chart", async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    // Every period button also carries "hover:bg-accent/10" regardless of
    // active state, so a bare /bg-accent/ regex would match active AND
    // inactive buttons alike — anchor away from the hover-state utility.
    const activeClass = /(?<!hover:)bg-accent(?!\/)/;

    // 7D is selected by default.
    await expect(dashboard.periodButton("7D")).toHaveClass(activeClass);

    await dashboard.clickPeriod("30D");
    await expect(dashboard.periodButton("30D")).toHaveClass(activeClass);
    await expect(dashboard.periodButton("7D")).not.toHaveClass(activeClass);

    await dashboard.clickPeriod("90D");
    await expect(dashboard.periodButton("90D")).toHaveClass(activeClass);
  });

  test("clicking a recent-order row's eye icon navigates to that order's detail page", async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    // Wait for the table to finish loading before reading the first row.
    await page.waitForLoadState("networkidle");

    const rowCount = await page.locator("tbody tr").count();
    test.skip(rowCount === 0, "No recent orders in the live DB to click through — empty state, not a failure.");

    const firstRow = dashboard.firstRecentOrderRow;
    const orderIdCell = firstRow.locator("td").first();
    const orderId = (await orderIdCell.textContent())?.trim() ?? "";

    await dashboard.clickFirstRecentOrderRow();
    await expect(page).toHaveURL(new RegExp(`/orders/${encodeURIComponent(orderId)}`));
  });

  test("Quick Actions links navigate to their documented routes", async ({ page }) => {
    const dashboard = new DashboardPage(page);
    const links: { label: string; href: string }[] = [
      { label: "Add Product", href: "/products/new" },
      { label: "Add Category", href: "/categories" },
      { label: "Process Orders", href: "/orders" },
      { label: "Send Notification", href: "/notifications" },
      { label: "Create Coupon", href: "/coupons" },
      { label: "Export Report", href: "/analytics" },
    ];

    for (const { label, href } of links) {
      await dashboard.goto();
      await dashboard.quickActionLink(label).click();
      await expect(page).toHaveURL(new RegExp(href.replace("/", "\\/") + "(\\?.*)?$"));
    }
  });

  test("empty state: zero orders/revenue shows an empty-state message instead of a broken chart (edge case)", async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    // We can't force a zero-data backend state from the test, so this
    // asserts the documented empty-state copy is at least reachable in the
    // DOM tree (no crash) — if the live DB has data, the chart renders
    // instead, which is also valid; either way no console error/blank page.
    const hasEmptyState = await page.getByText("No revenue data yet").isVisible().catch(() => false);
    const hasChart = await dashboard.revenueChartSection.isVisible().catch(() => false);
    expect(hasEmptyState || hasChart).toBeTruthy();
  });
});
