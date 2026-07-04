import { Page, Locator, expect } from "@playwright/test";

/**
 * Push Notifications screen (app/(admin)/notifications/page.tsx).
 * Compose / History tabs — no separate modal, the form lives inline on
 * the Compose tab.
 */
export class NotificationsPage {
  constructor(private page: Page) {}

  get composeTabButton(): Locator {
    return this.page.getByRole("button", { name: "Compose" });
  }

  get historyTabButton(): Locator {
    return this.page.getByRole("button", { name: "History" });
  }

  get titleInput(): Locator {
    return this.page.getByPlaceholder("Up to 120 characters");
  }

  get bodyTextarea(): Locator {
    return this.page.getByPlaceholder("Push notification body — keep it punchy");
  }

  get charCount(): Locator {
    return this.page.getByText(/^\d+\/500$/);
  }

  get imageUrlInput(): Locator {
    return this.page.getByPlaceholder("https://…");
  }

  get deepLinkInput(): Locator {
    return this.page.getByPlaceholder("/products/123");
  }

  audienceButton(label: "All users" | "By city" | "Inactive 30+ days" | "Single user"): Locator {
    return this.page.getByRole("button", { name: label });
  }

  get cityInput(): Locator {
    return this.page.getByPlaceholder("Godhra, Halol, Vadodara");
  }

  get phoneInput(): Locator {
    return this.page.getByPlaceholder("+919876543210");
  }

  get scheduleCheckbox(): Locator {
    return this.page.getByText("Schedule for later").locator("..").locator('input[type="checkbox"]');
  }

  get scheduledAtInput(): Locator {
    return this.page.locator('input[type="datetime-local"]');
  }

  get clearButton(): Locator {
    return this.page.getByRole("button", { name: "Clear" });
  }

  get sendNowButton(): Locator {
    return this.page.getByRole("button", { name: "Send Now" });
  }

  get scheduleButton(): Locator {
    return this.page.getByRole("button", { name: "Schedule", exact: true });
  }

  get audienceSizeHeading(): Locator {
    return this.page.getByText("Audience size");
  }

  get audienceCount(): Locator {
    return this.page.getByText("will receive this notification").locator("..");
  }

  get historyEmptyState(): Locator {
    return this.page.getByText("No notifications sent yet");
  }

  async goto() {
    await this.page.goto("/notifications");
  }

  async openComposeTab() {
    await this.composeTabButton.click();
  }

  async openHistoryTab() {
    await this.historyTabButton.click();
  }

  async fillRequired(title: string, body: string) {
    await this.titleInput.fill(title);
    await this.bodyTextarea.fill(body);
  }

  async selectAudience(label: "All users" | "By city" | "Inactive 30+ days" | "Single user") {
    await this.audienceButton(label).click();
  }

  async enableSchedule() {
    await this.scheduleCheckbox.check();
  }

  async expectToast(text: string) {
    await expect(this.page.getByText(text)).toBeVisible();
  }
}
