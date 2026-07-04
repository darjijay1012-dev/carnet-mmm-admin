import { test, expect } from "@playwright/test";
import { InboxPage } from "../pages/inbox.page";

// REQ-014: Inbox & Queries. Seed data (tests/test-data/seed-test-conversations.json)
// includes a real "Open" conversation from "dharmesh vaghela" mentioning
// order TEST_CN-000001 — reused here instead of fabricating a conversation.
const OPEN_CUSTOMER = "dharmesh vaghela";
const RESOLVED_CUSTOMER = "jay";

test.describe("Inbox & Queries (REQ-014) @regression", () => {
  test("selecting a conversation loads its full message history in the right panel @smoke", async ({ page }) => {
    const inbox = new InboxPage(page);
    await inbox.goto();
    await inbox.selectConversation(OPEN_CUSTOMER);
    await inbox.expectMessageVisible("TEST_When will my order be delivered?");
  });

  test("sending a reply appends it to the thread and clears the input", async ({ page }) => {
    const inbox = new InboxPage(page);
    await inbox.goto();
    await inbox.selectConversation(OPEN_CUSTOMER);

    const replyText = `TEST_Reply ${Date.now()}`;
    await inbox.sendReply(replyText);

    await inbox.expectMessageVisible(replyText);
    await inbox.expectReplyBoxEmpty();
  });

  test("Send button is disabled while the reply box is empty (no-silent-failure: can't submit nothing)", async ({ page }) => {
    const inbox = new InboxPage(page);
    await inbox.goto();
    await inbox.selectConversation(OPEN_CUSTOMER);
    await inbox.typeReply("");
    await inbox.expectSendDisabled();
  });

  test("status tab filters the conversation list to only that status", async ({ page }) => {
    const inbox = new InboxPage(page);
    await inbox.goto();
    await inbox.selectTab("Resolved");
    await expect(inbox.conversationListItem(RESOLVED_CUSTOMER)).toBeVisible();
    await expect(inbox.conversationListItem(OPEN_CUSTOMER)).toHaveCount(0);
  });

  test("Mark Resolved transitions an Open conversation out of the Open tab", async ({ page }) => {
    const inbox = new InboxPage(page);
    await inbox.goto();
    await inbox.selectTab("Open");
    await inbox.selectConversation(OPEN_CUSTOMER);
    await inbox.markResolvedButton.click();

    await inbox.selectTab("Resolved");
    await expect(inbox.conversationListItem(OPEN_CUSTOMER)).toBeVisible();
  });

  test("search narrows the conversation list", async ({ page }) => {
    const inbox = new InboxPage(page);
    await inbox.goto();
    await inbox.conversationSearchInput.fill(OPEN_CUSTOMER);
    await expect(inbox.conversationListItem(OPEN_CUSTOMER)).toBeVisible();
  });

  test("no conversation selected shows an explicit empty state, not a blank panel", async ({ page }) => {
    const inbox = new InboxPage(page);
    await inbox.goto();
    await expect(inbox.noConversationSelectedState).toBeVisible();
  });

  test("REQ-014 edge case: switching tabs mid-draft — documenting actual behavior, not assumed intent", async ({ page }) => {
    // requirement.md explicitly says to "confirm whether this is expected"
    // rather than asserting a specific answer. We record what the app
    // actually does: the reply textarea is local state scoped to whichever
    // conversation is selected, so switching the LEFT-PANEL TAB (not the
    // conversation itself) does not unmount the thread/textarea, and the
    // draft survives. This is the actual behavior as written; flag to the
    // product owner for a expected-behavior decision, don't fail on it.
    const inbox = new InboxPage(page);
    await inbox.goto();
    await inbox.selectTab("Open");
    await inbox.selectConversation(OPEN_CUSTOMER);
    const draft = `TEST_Draft ${Date.now()}`;
    await inbox.typeReply(draft);

    await inbox.selectTab("All");
    await inbox.selectTab("Open");

    await expect(inbox.replyTextarea).toHaveValue(draft);
  });
});
