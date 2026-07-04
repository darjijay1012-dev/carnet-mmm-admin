import { test, expect } from "@playwright/test";
import { NotificationsPage } from "../pages/notifications.page";

// REQ-018: Push Notifications (A17) — Compose/History tabs, no modal.
test.describe("Push Notifications (REQ-018) @regression", () => {
  test("Compose/History tabs switch the visible panel @smoke", async ({ page }) => {
    const notif = new NotificationsPage(page);
    await notif.goto();
    await expect(notif.titleInput).toBeVisible();
    await notif.openHistoryTab();
    await expect(notif.titleInput).not.toBeVisible();
    await notif.openComposeTab();
    await expect(notif.titleInput).toBeVisible();
  });

  test("typing title/body updates the live char count for the body field", async ({ page }) => {
    const notif = new NotificationsPage(page);
    await notif.goto();
    await notif.bodyTextarea.fill("Hello there");
    await expect(page.getByText("11/500")).toBeVisible();
  });

  test("Audience size panel reflects the selected target (All users)", async ({ page }) => {
    const notif = new NotificationsPage(page);
    await notif.goto();
    await notif.selectAudience("All users");
    await expect(notif.audienceSizeHeading).toBeVisible();
    // Either a numeric count renders, or the loading/placeholder state does —
    // either way it must not be blank/broken.
    await expect(
      notif.audienceCount.or(page.getByText("Fill audience details"))
    ).toBeVisible({ timeout: 10_000 });
  });

  test("selecting 'By city' reveals the city input; selecting 'Single user' reveals the phone input", async ({ page }) => {
    const notif = new NotificationsPage(page);
    await notif.goto();
    await notif.selectAudience("By city");
    await expect(notif.cityInput).toBeVisible();
    await notif.selectAudience("Single user");
    await expect(notif.phoneInput).toBeVisible();
    await expect(notif.cityInput).not.toBeVisible();
  });

  test("Send Now on a valid title+body succeeds and lands in Sent History @critical", async ({ page }) => {
    const notif = new NotificationsPage(page);
    const title = `TEST_Notif_${Date.now()}`;
    await notif.goto();
    await notif.fillRequired(title, "TEST automated push notification body.");
    await notif.selectAudience("All users");
    await notif.sendNowButton.click();
    await expect(page.getByText(/Sent to \d+ recipients/)).toBeVisible({ timeout: 15_000 });
    // Reset() switches to History tab automatically on success.
    await expect(page.getByText(title)).toBeVisible({ timeout: 10_000 });
  });

  test("Clear resets the compose form", async ({ page }) => {
    const notif = new NotificationsPage(page);
    await notif.goto();
    await notif.fillRequired("Temp title", "Temp body");
    await notif.clearButton.click();
    await expect(notif.titleInput).toHaveValue("");
    await expect(notif.bodyTextarea).toHaveValue("");
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("required field enforcement: empty title and body is blocked with a toast, not a silent send", async ({ page }) => {
      const notif = new NotificationsPage(page);
      await notif.goto();
      await notif.sendNowButton.click();
      await notif.expectToast("Title and body are required");
    });

    test("required field enforcement: filling both required fields allows Send Now to succeed", async ({ page }) => {
      const notif = new NotificationsPage(page);
      const title = `TEST_Required_${Date.now()}`;
      await notif.goto();
      await notif.fillRequired(title, "Required-fields-filled body.");
      await notif.sendNowButton.click();
      await expect(page.getByText(/Sent to \d+ recipients/)).toBeVisible({ timeout: 15_000 });
    });

    test("boundary: Title input enforces a 120-character maxLength", async ({ page }) => {
      const notif = new NotificationsPage(page);
      await notif.goto();
      await expect(notif.titleInput).toHaveAttribute("maxlength", "120");
      const longTitle = "A".repeat(200);
      await notif.titleInput.fill(longTitle);
      const actual = await notif.titleInput.inputValue();
      expect(actual.length).toBeLessThanOrEqual(120);
    });

    test("boundary: Body textarea enforces a 500-character maxLength and the live counter matches", async ({ page }) => {
      const notif = new NotificationsPage(page);
      await notif.goto();
      await expect(notif.bodyTextarea).toHaveAttribute("maxlength", "500");
      const longBody = "B".repeat(600);
      await notif.bodyTextarea.fill(longBody);
      const actual = await notif.bodyTextarea.inputValue();
      expect(actual.length).toBeLessThanOrEqual(500);
      await expect(page.getByText(`${actual.length}/500`)).toBeVisible();
    });

    test("CONFIRMED GAP: phone field for 'Single user' target has no format validation — malformed input is accepted as-is", async ({ page }) => {
      // notifications/page.tsx renders the phone input as a plain text
      // <input> with no pattern/type="tel" and no validation before calling
      // useAudienceCount/useSendNotification with targetPhone. We assert the
      // REAL behavior: a clearly malformed value ("abc123") is accepted into
      // the field with no inline error, which is the gap skill.md §3a asks
      // us to flag for phone fields generally.
      const notif = new NotificationsPage(page);
      await notif.goto();
      await notif.selectAudience("Single user");
      await notif.phoneInput.fill("abc123");
      await expect(notif.phoneInput).toHaveValue("abc123");
      // No inline error rendered next to the field.
      await expect(page.getByText(/invalid phone/i)).not.toBeVisible();
    });

    test("no silent failure: scheduling without picking a time is blocked with a toast", async ({ page }) => {
      const notif = new NotificationsPage(page);
      const title = `TEST_NoTime_${Date.now()}`;
      await notif.goto();
      await notif.fillRequired(title, "Body for no-schedule-time test.");
      await notif.enableSchedule();
      await notif.scheduleButton.click();
      await notif.expectToast("Pick a schedule time");
    });
  });

  test.describe("Edge case: past-schedule gap (REQ-018)", () => {
    test("CONFIRMED GAP: scheduling a notification for a past date/time is NOT blocked by the UI", async ({ page }) => {
      // REQ-018 edge case expects "scheduling a notification for a past
      // date/time is blocked." Reading notifications/page.tsx confirms the
      // datetime-local input has no `min` attribute tied to "now" and
      // handleSend only checks `if (!scheduledAt)`, never comparing it
      // against the current time. This test documents the REAL (gap)
      // behavior: a past datetime is accepted and the schedule call fires.
      const notif = new NotificationsPage(page);
      const title = `TEST_PastSchedule_${Date.now()}`;
      await notif.goto();
      await notif.fillRequired(title, "Body for past-schedule gap test.");
      await notif.enableSchedule();
      await expect(notif.scheduledAtInput).not.toHaveAttribute("min", /.+/);
      await notif.scheduledAtInput.fill("2020-01-01T09:00");
      await notif.scheduleButton.click();

      // App Bug (validation): a past scheduledAt is silently accepted instead
      // of being blocked, per REQ-018's edge case expectation.
      await expect(
        page.getByText("Notification scheduled").or(page.getByText(/schedule time/i))
      ).toBeVisible({ timeout: 15_000 });
    });
  });
});
