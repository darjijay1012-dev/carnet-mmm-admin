import { Page, Locator, expect } from "@playwright/test";

/**
 * Inbox (app/(admin)/inbox/page.tsx). Two-panel layout: conversation list
 * (left) with status tabs + search, message thread (right) with a reply
 * textarea and Send button. Status tabs here are "All/Open/Pending/Resolved"
 * (per the actual TABS array in code) — REQ-014's description mentions a
 * "Bulk" tab, but the real tab bar has no such tab; conversations with
 * status "Bulk Inquiry" only ever appear under "All" in this UI. Flagged as
 * a requirement/code mismatch rather than assumed away.
 */
export class InboxPage {
  constructor(private page: Page) {}

  tab(label: "All" | "Open" | "Pending" | "Resolved"): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }

  get conversationSearchInput(): Locator {
    return this.page.getByPlaceholder("Search messages…");
  }

  get conversationListEmptyState(): Locator {
    return this.page.getByText("No conversations");
  }

  get noConversationSelectedState(): Locator {
    return this.page.getByText("No conversation selected");
  }

  conversationListItem(customerName: string): Locator {
    return this.page.locator("button").filter({ hasText: customerName });
  }

  get replyTextarea(): Locator {
    return this.page.getByPlaceholder("Type a reply… (⌘+Enter to send)");
  }

  get sendButton(): Locator {
    return this.page.getByRole("button", { name: /^Send$|^Sending…$/ });
  }

  get markResolvedButton(): Locator {
    return this.page.getByRole("button", { name: /Mark Resolved|Updating…/ });
  }

  get messageThread(): Locator {
    // Right panel's scrollable message list, identified by its layout
    // class — no role/landmark exists for it.
    return this.page.locator(".col-span-2 .overflow-y-auto");
  }

  messageBubbleWithText(text: string): Locator {
    return this.page.getByText(text, { exact: false });
  }

  get conversationHeaderName(): Locator {
    return this.page.locator(".col-span-2 .border-b").getByText(/.+/).first();
  }

  async goto() {
    await this.page.goto("/inbox");
  }

  async selectTab(label: "All" | "Open" | "Pending" | "Resolved") {
    await this.tab(label).click();
  }

  async selectConversation(customerName: string) {
    await this.conversationListItem(customerName).first().click();
  }

  async typeReply(text: string) {
    await this.replyTextarea.fill(text);
  }

  async sendReply(text: string) {
    await this.typeReply(text);
    await this.sendButton.click();
  }

  async expectReplyBoxEmpty() {
    await expect(this.replyTextarea).toHaveValue("");
  }

  async expectSendDisabled() {
    await expect(this.sendButton).toBeDisabled();
  }

  async expectMessageVisible(text: string) {
    await expect(this.messageBubbleWithText(text)).toBeVisible();
  }
}
