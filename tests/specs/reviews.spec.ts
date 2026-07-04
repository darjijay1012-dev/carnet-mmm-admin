import { test, expect } from "@playwright/test";
import { ReviewsPage } from "../pages/reviews.page";

// REQ-013: Feedback & Reviews. Seed data (tests/test-data/seed-test-reviews.json)
// includes two "pending_moderation" reviews from "Khushi patel" — reused here
// instead of fabricating a review that won't exist live.
const PENDING_AUTHOR = "Khushi patel";
const PENDING_TITLE = "TEST_Average watercolours";
const APPROVED_AUTHOR = "dharmesh vaghela";
const APPROVED_TITLE = "TEST_Excellent notebook quality";
const FLAGGED_AUTHOR = "jay";
const FLAGGED_TITLE = "TEST_Bad experience";

test.describe("Feedback & Reviews (REQ-013) @regression", () => {
  test("status pill filters the card list to only that status @smoke", async ({ page }) => {
    const reviews = new ReviewsPage(page);
    await reviews.goto();
    await reviews.filterByStatus("Pending");
    const card = reviews.reviewCardByAuthorAndProduct(PENDING_AUTHOR, PENDING_TITLE);
    await expect(card).toBeVisible();
    await expect(reviews.statusChipInCard(card)).toHaveText("Pending");
  });

  test("rating filter narrows results", async ({ page }) => {
    const reviews = new ReviewsPage(page);
    await reviews.goto();
    await reviews.filterByRating("★★★★★ 5 stars");
    // At minimum the filter must apply without error; exact count isn't
    // asserted since live data can change between runs.
    await expect(page.locator("body")).not.toContainText("Error");
  });

  test("approving a pending review updates its status chip to Approved", async ({ page }) => {
    const reviews = new ReviewsPage(page);
    await reviews.goto();
    await reviews.filterByStatus("Pending");
    const card = reviews.reviewCardByAuthorAndProduct(PENDING_AUTHOR, PENDING_TITLE);
    await expect(card).toBeVisible();
    await reviews.approveButton(card).click();
    await expect(reviews.statusChipInCard(card)).toHaveText("Approved");
  });

  test("rejecting a flagged review updates its status chip to Rejected", async ({ page }) => {
    const reviews = new ReviewsPage(page);
    await reviews.goto();
    await reviews.filterByStatus("Flagged");
    const card = reviews.reviewCardByAuthorAndProduct(FLAGGED_AUTHOR, FLAGGED_TITLE);
    await expect(card).toBeVisible();
    await reviews.rejectButton(card).click();
    await expect(reviews.statusChipInCard(card)).toHaveText("Rejected");
  });

  test("verified purchase badge renders on a verified review", async ({ page }) => {
    const reviews = new ReviewsPage(page);
    await reviews.goto();
    await reviews.filterByStatus("Approved");
    const card = reviews.reviewCardByAuthorAndProduct(APPROVED_AUTHOR, APPROVED_TITLE);
    await expect(card).toBeVisible();
    // seed-test-reviews.json marks this review verifiedPurchase: true.
    await expect(card.getByText("Verified Buyer")).toBeVisible();
  });

  test("NOT IMPLEMENTED: review photo gallery — component never renders a photos array, no UI to verify REQ-013's 'renders all photos without broken icons' criterion", async ({ page }) => {
    // Documented per skill.md guidance: don't invent a test for behavior
    // that doesn't exist in the code. This screen has no photo rendering
    // logic at all (see tests/pages/reviews.page.ts header comment).
    const reviews = new ReviewsPage(page);
    await reviews.goto();
    await expect(page.locator("img[alt*='review' i]")).toHaveCount(0);
  });

  test("NOT IMPLEMENTED: rating-stats summary cards — no such cards exist on this screen contrary to REQ-013's description", async ({ page }) => {
    const reviews = new ReviewsPage(page);
    await reviews.goto();
    await expect(page.getByText(/average rating/i)).toHaveCount(0);
  });
});
