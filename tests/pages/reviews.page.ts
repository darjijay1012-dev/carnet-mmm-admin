import { Page, Locator, expect } from "@playwright/test";

/**
 * Reviews (app/(admin)/reviews/page.tsx). Status filter is a row of pill
 * <button>s with exact visible text; rating filter is a real <select>.
 * Review cards have no data-testid/role grouping — each card is identified
 * by its author name + product name text, since review bodies can repeat
 * but author+product pairs are unique in the seed data.
 *
 * CONFIRMED GAP: the component never renders `review.productImageUrl` or
 * any "photos" array anywhere in the JSX (see lib/api/reviews.ts type vs.
 * actual render in app code) — there is no photo gallery on this screen at
 * all, contradicting REQ-013's "renders all photos" acceptance criterion.
 * No rating-stats cards exist either. Both are NOT IMPLEMENTED, not tested
 * here as failures.
 */
export class ReviewsPage {
  constructor(private page: Page) {}

  statusPill(label: "All" | "Pending" | "Approved" | "Rejected" | "Flagged"): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }

  get ratingFilterSelect(): Locator {
    return this.page.getByRole("combobox");
  }

  get emptyState(): Locator {
    return this.page.getByText("No reviews found");
  }

  reviewCardByAuthorAndProduct(author: string, product: string): Locator {
    return this.page
      .locator(".rounded-card.shadow-card")
      .filter({ hasText: author })
      .filter({ hasText: product });
  }

  get verifiedBuyerBadges(): Locator {
    return this.page.getByText("Verified Buyer");
  }

  approveButton(card: Locator): Locator {
    return card.getByRole("button", { name: "Approve" });
  }

  rejectButton(card: Locator): Locator {
    return card.getByRole("button", { name: "Reject" });
  }

  flagButton(card: Locator): Locator {
    return card.getByRole("button", { name: "Flag" });
  }

  statusChipInCard(card: Locator): Locator {
    return card.getByText(/^(Pending|Approved|Rejected|Flagged)$/);
  }

  async goto() {
    await this.page.goto("/reviews");
  }

  async filterByStatus(label: "All" | "Pending" | "Approved" | "Rejected" | "Flagged") {
    await this.statusPill(label).click();
  }

  async filterByRating(label: string) {
    await this.ratingFilterSelect.selectOption({ label });
  }
}
