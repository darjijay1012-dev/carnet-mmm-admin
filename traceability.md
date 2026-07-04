# Traceability Matrix — Carnet MMM Admin Panel

Status is **"Not Run"** for every row below — the suite has not been executed yet (Phase 2 deliverable, execution is Phase 3+ and requires the user to confirm the app/backend are running locally first). After the first real run, update each Status to `Pass` / `Fail` / `Not Implemented` / `Blocked` per skill.md §6. Rows pre-flagged below as **anticipated App Bug** were identified by reading the actual source code during the Phase 1/2 audit (not from a test run) — they are expected to fail on first execution; confirm or retract them once real results are in.

| REQ-ID | Requirement Title | TC-ID(s) | Spec File | Status |
|---|---|---|---|---|
| REQ-001 | Admin Login | TC-001-01..05 | `auth.spec.ts` | Not Run |
| REQ-002 | Dashboard Overview | TC-002-01..04 | `dashboard.spec.ts` | Not Run |
| REQ-003 | Revenue Analytics | TC-003-01..06 | `analytics.spec.ts` | Not Run |
| REQ-004 | All Orders List | TC-004-01..07 | `orders.spec.ts` | Not Run |
| REQ-005 | Order Detail | TC-005-01..06 | `order-detail.spec.ts` | Not Run |
| REQ-006 | Delivery Tracking | TC-006-01..03 | `delivery.spec.ts` | Not Run — TC-006-03 anticipated **Not Implemented** (zone filter UI absent) |
| REQ-007 | Returns & Refunds | TC-007-01..06 | `returns.spec.ts` | Not Run |
| REQ-008 | Products Management | TC-008-01..05 | `products.spec.ts` | Not Run |
| REQ-009 | Add / Edit Product | TC-009-01..10 | `product-form.spec.ts` | Not Run — TC-009-04/05/09 anticipated **App Bug (validation): generic toast instead of field-level errors; no sale-price>MRP check; no client-side file-size enforcement** |
| REQ-010 | Categories | TC-010-01..05 | `categories.spec.ts` | Not Run |
| REQ-011 | Inventory Management | TC-011-01..04 | `inventory.spec.ts` | Not Run — TC-011-03 anticipated **App Bug (validation): negative stock not blocked** |
| REQ-012 | Customer List | TC-012-01..04 | `customers.spec.ts` | Not Run |
| REQ-013 | Feedback & Reviews | TC-013-01..04 | `reviews.spec.ts` | Not Run — TC-013-04 anticipated **Not Implemented** (no photo gallery, no rating-stats cards) |
| REQ-014 | Inbox & Queries | TC-014-01..05 | `inbox.spec.ts` | Not Run |
| REQ-015 | Payments & Transactions | TC-015-01..02 | `payments.spec.ts` | Not Run |
| REQ-016 | COD Management | TC-016-01..03 | `cod.spec.ts` | Not Run |
| REQ-017 | Coupons | TC-017-01..05 | `coupons.spec.ts` | Not Run — TC-017-03 anticipated **App Bug (validation): past expiry date not blocked** |
| REQ-018 | Push Notifications | TC-018-01..04 | `notifications.spec.ts` | Not Run — TC-018-02/03 anticipated **App Bug (validation): past schedule not blocked; phone target not format-checked** |
| REQ-019 | Banners & Offers | TC-019-01..03 | `banners.spec.ts` | Not Run — TC-019-02 anticipated **Not Implemented** (no date-range fields in the modal) |
| REQ-020 | Delivery Zones | TC-020-01..05 | `zones.spec.ts` | Not Run — TC-020-02/03 anticipated **App Bug (validation): negative-charge error message mismatch; invalid pincodes silently dropped** |
| REQ-021 | Store Settings | TC-021-01..05 | `settings.spec.ts` | Not Run — TC-021-03/05 anticipated **App Bug (validation): email fields not format-checked; COD Limit accepts 0/negative** |
| REQ-022 | Admin Users | TC-022-01..06 | `admin-users.spec.ts` | Not Run — TC-022-03 anticipated **App Bug (validation): email/phone not format-checked** |
| REQ-023 | Confirm Delete Modal (M04) | TC-023-01..03 | covered inline in `products.spec.ts`, `categories.spec.ts`, `coupons.spec.ts`, `banners.spec.ts`, `zones.spec.ts` via `pages/confirm-delete-modal.page.ts` | Not Run |
| REQ-024 | Update Order Status Modal (M02) | TC-024-01..02 | `order-detail.spec.ts` (per-order modal), `orders.spec.ts` (bulk modal) | Not Run |
| REQ-025 | Brand & UI Consistency | TC-025-01..04 | `cross-cutting.spec.ts` | Not Run |
| REQ-026 | Responsive Behavior | TC-026-01..02 | `cross-cutting.spec.ts` | Not Run |
| REQ-027 | No Console Errors | TC-027-01 | `cross-cutting.spec.ts` | Not Run |
| REQ-028 | RBAC Enforcement (Security) | TC-028-01..04 | `rbac.spec.ts` | Not Run — TC-028-02/03/04 anticipated **App Bug (RBAC): `/analytics`, `/zones`, `/settings` have zero role guard — `AdminRouteGuard` only checks for a present JWT cookie, and no `middleware.ts` exists; only `/admin-users` actually enforces Super-Admin-only access** |

---

## Coverage notes

- **No REQ-IDs are `Not Implemented` at the screen level.** All 22 main screens + 2 cross-cutting modals from `requirement.md` exist and are live-API-backed (confirmed during the Phase 1 audit — the mock→live migration described in requirement.md §0 is complete).
- Three **sub-feature** gaps are marked `Not Implemented` rather than tested as failures, per skill.md's instruction not to invent tests for behavior that doesn't exist: the Delivery zone filter control (REQ-006), the review photo gallery + rating-stats cards (REQ-013), and Banner start/end date input fields (REQ-019).
- REQ-028 is the most significant finding from this regeneration: a confirmed, reproducible RBAC gap affecting 3 of 4 Super-Admin-only screens. This should be triaged as a priority fix regardless of the rest of the suite's results.
- Settings has an undocumented 6th tab ("Tax") not present in `requirement.md` — tested anyway since it exists in the running app, but it has no REQ-ID; folded into REQ-021's `settings.spec.ts` coverage.
