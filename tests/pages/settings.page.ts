import { Page, Locator, expect } from "@playwright/test";

/**
 * Store Settings screen (app/(admin)/settings/page.tsx).
 * 6 tabs (General/Payments/Shipping/Notifications/Tax/Advanced) sharing a
 * SINGLE `draft` state object and a SINGLE Save button at the bottom whose
 * label changes to "Save {ActiveTabLabel}" — there are NOT 6 independent
 * Save buttons. Because `draft` is one merged object across all sections,
 * switching tabs does NOT lose unsaved edits in other tabs (confirmed by
 * reading the source: `merge()` patches `draft[section]`, and tab switches
 * only change which section renders — `draft` itself is untouched).
 */
export class SettingsPage {
  constructor(private page: Page) {}

  tabButton(label: "General" | "Payments" | "Shipping" | "Notifications" | "Tax" | "Advanced"): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }

  get saveButton(): Locator {
    return this.page.getByRole("button", { name: /^Save / });
  }

  // ---- General tab ----
  get storeNameInput(): Locator {
    return this.page.getByText("Store Name", { exact: true }).locator("..").locator("input");
  }

  get supportEmailInput(): Locator {
    return this.page.getByText("Support Email", { exact: true }).locator("..").locator("input");
  }

  get supportPhoneInput(): Locator {
    return this.page.getByText("Support Phone", { exact: true }).locator("..").locator("input");
  }

  get addressInput(): Locator {
    return this.page.getByText("Address", { exact: true }).locator("..").locator("input");
  }

  get storeHoursInput(): Locator {
    return this.page.getByText("Store Hours", { exact: true }).locator("..").locator("input");
  }

  // ---- Payments tab ----
  get razorpayKeyIdInput(): Locator {
    return this.page.getByText("Razorpay Key ID", { exact: true }).locator("..").locator("input");
  }

  get razorpayWebhookSecretInput(): Locator {
    return this.page.getByText("Razorpay Webhook Secret", { exact: true }).locator("..").locator("input");
  }

  get onlinePaymentsToggle(): Locator {
    return this.page.getByText("Online payments enabled").locator("../..").locator("button");
  }

  get codEnabledToggle(): Locator {
    return this.page.getByText("Cash on Delivery enabled").locator("../..").locator("button");
  }

  get codLimitInput(): Locator {
    return this.page.getByText("COD Limit (₹)", { exact: true }).locator("..").locator("input");
  }

  get testRazorpayButton(): Locator {
    return this.page.getByRole("button", { name: /^(Test Razorpay|Testing…)$/ });
  }

  // ---- Shipping tab ----
  get shiprocketTokenInput(): Locator {
    return this.page.getByText("Shiprocket Token", { exact: true }).locator("..").locator("input");
  }

  get defaultDeliveryChargeInput(): Locator {
    return this.page.getByText("Default Delivery Charge (₹)", { exact: true }).locator("..").locator("input");
  }

  get freeAboveShippingInput(): Locator {
    return this.page.getByText("Free Above (₹)", { exact: true }).locator("..").locator("input");
  }

  get pickupPincodeInput(): Locator {
    return this.page.getByText("Pickup Pincode", { exact: true }).locator("..").locator("input");
  }

  get testShiprocketButton(): Locator {
    return this.page.getByRole("button", { name: /^(Test Shiprocket|Testing…)$/ });
  }

  // ---- Notifications tab ----
  get fcmServerKeyInput(): Locator {
    return this.page.getByText("FCM Server Key", { exact: true }).locator("..").locator("input");
  }

  get smsSenderIdInput(): Locator {
    return this.page.getByText("SMS Sender ID", { exact: true }).locator("..").locator("input");
  }

  get emailFromInput(): Locator {
    return this.page.getByText("Email From", { exact: true }).locator("..").locator("input");
  }

  // ---- Tax tab ----
  get gstEnabledToggle(): Locator {
    return this.page.getByText("GST enabled").locator("../..").locator("button");
  }

  get gstNumberInput(): Locator {
    return this.page.getByText("GST Number", { exact: true }).locator("..").locator("input");
  }

  get gstPercentInput(): Locator {
    return this.page.getByText("GST Percent", { exact: true }).locator("..").locator("input");
  }

  // ---- Advanced tab ----
  get maintenanceModeToggle(): Locator {
    return this.page.getByText("Maintenance Mode").locator("../..").locator("button");
  }

  get maintenanceMessageInput(): Locator {
    return this.page.getByText("Maintenance Message", { exact: true }).locator("..").locator("input");
  }

  get minSupportedVersionInput(): Locator {
    return this.page.getByText("Min Supported Version", { exact: true }).locator("..").locator("input");
  }

  get forceUpdateToggle(): Locator {
    return this.page.getByText("Force update").locator("../..").locator("button");
  }

  async goto() {
    await this.page.goto("/settings");
  }

  async openTab(label: "General" | "Payments" | "Shipping" | "Notifications" | "Tax" | "Advanced") {
    await this.tabButton(label).click();
  }

  async save() {
    await this.saveButton.click();
  }

  async expectToast(text: string) {
    await expect(this.page.getByText(text)).toBeVisible();
  }
}
