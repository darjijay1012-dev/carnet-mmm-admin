import { test, expect } from "@playwright/test";
import { AnalyticsPage } from "../pages/analytics.page";

test.describe("Revenue Analytics (REQ-003) @regression", () => {
  test("KPI cards and revenue trend chart render without console errors @smoke", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    const analytics = new AnalyticsPage(page);
    await analytics.goto();
    await expect(analytics.totalRevenueCard).toBeVisible();
    await expect(page.getByText("Revenue Trend")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("switching period (7D/30D/90D) updates the active period button", async ({ page }) => {
    const analytics = new AnalyticsPage(page);
    await analytics.goto();
    // Every period button also carries "hover:bg-accent/10" regardless of
    // active state, so a bare /bg-accent/ regex would match active AND
    // inactive buttons alike — anchor away from the hover-state utility.
    const activeClass = /(?<!hover:)bg-accent(?!\/)/;
    await analytics.selectPeriod("7D");
    await expect(analytics.periodButton("7D")).toHaveClass(activeClass);
    await analytics.selectPeriod("90D");
    await expect(analytics.periodButton("90D")).toHaveClass(activeClass);
  });

  test("Export Report triggers a file download", async ({ page }) => {
    const analytics = new AnalyticsPage(page);
    await analytics.goto();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      analytics.exportReport(),
    ]);
    expect(download.suggestedFilename()).toBeTruthy();
  });

  test.describe("Custom date range (skill.md §3a)", () => {
    test("a custom range with no data in it shows an empty state, not an error", async ({ page }) => {
      const analytics = new AnalyticsPage(page);
      await analytics.goto();
      // A range far in the past, before this store had any seeded activity.
      await analytics.setFromDate("2020-01-01");
      await analytics.setToDate("2020-01-07");
      await expect(analytics.revenueTrendEmptyState).toBeVisible();
    });

    test("setting a custom range disables the 7D/30D/90D period buttons", async ({ page }) => {
      const analytics = new AnalyticsPage(page);
      await analytics.goto();
      await analytics.setFromDate("2026-01-01");
      await analytics.setToDate("2026-01-31");
      await analytics.expectPeriodButtonsDisabled();
      await expect(analytics.customRangeCaption).toBeVisible();
    });

    test("setting To before From is blocked with a toast and the invalid value is rejected", async ({ page }) => {
      const analytics = new AnalyticsPage(page);
      await analytics.goto();
      await analytics.setFromDate("2026-06-15");
      await analytics.setToDate("2026-06-01");
      await expect(page.getByText("End date can't be before the start date")).toBeVisible();
      // No silent failure: the rejected value must not have been applied.
      await expect(analytics.toDateInput).not.toHaveValue("2026-06-01");
    });

    test("changing From to a date after the existing To auto-clears To (documented auto-correction, not a bug)", async ({ page }) => {
      const analytics = new AnalyticsPage(page);
      await analytics.goto();
      await analytics.setFromDate("2026-06-01");
      await analytics.setToDate("2026-06-10");
      await analytics.setFromDate("2026-06-20");
      await expect(analytics.toDateInput).toHaveValue("");
    });

    test("Clear button resets both date fields and re-enables period buttons", async ({ page }) => {
      const analytics = new AnalyticsPage(page);
      await analytics.goto();
      await analytics.setFromDate("2026-06-01");
      await analytics.setToDate("2026-06-10");
      await analytics.clearButton.click();
      await expect(analytics.fromDateInput).toHaveValue("");
      await expect(analytics.toDateInput).toHaveValue("");
      await expect(analytics.periodButton("30D")).toBeEnabled();
    });
  });
});
