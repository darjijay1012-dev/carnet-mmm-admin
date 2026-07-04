# Requirement Document — Carnet MMM Admin Panel (Next.js)
**Project:** Carnet MMM (formerly Huseni Hub) — Admin Panel
**Codebase:** `huseni_hub_admin` (Next.js 14/15, App Router, TypeScript)
**Backend:** `huseni_hub_backend` (Node.js/Express + MongoDB, deployed on Railway)
**Tested by:** Claude Code QA Agent (Playwright + TypeScript)
**Owner:** Murtuza Valikarimwala (Super Admin)
**Document version:** 1.0 — June 2026

> ⚠️ **Important note for Claude Code before generating tests:**
> This requirement list is built from the original Carnet MMM design/knowledge base
> (28 screens + 4 modals, Firebase-era doc). The actual codebase has since moved to
> **Node/Express + MongoDB** (not Firebase) and the brand renamed Huseni Hub → Carnet MMM.
> **Before writing a single test, read the actual `huseni_hub_admin` source code
> (pages/routes, component props, API calls in `lib/api` or `services/`) and confirm:**
> - Actual route paths (may differ from `/dashboard`, `/orders`, etc. listed below)
> - Actual button text, labels, and `data-testid` attributes (or their absence)
> - Whether a screen/feature listed below has actually been built yet (some are NOT live yet — see Step Binding Migration note)
> - Real API response shapes (do NOT assume Firestore — backend is MongoDB/Express)
>
> If a screen below does not exist yet in the running app, **mark it `NOT IMPLEMENTED` in
> `traceability.md` instead of inventing a test for it.** Do not generate false-positive tests.

---

## 0. Known Current State (context for Claude Code)

- Backend deployed on Railway + MongoDB Atlas (Mumbai). Auth = JWT, not Firebase Auth.
- Image storage currently Multer (local, temporary) — Cloudflare R2 migration in progress. Tests should NOT assume R2 CDN URLs are live; check actual image URL format in the running app first.
- API data-binding migration (mock data → live API) is **active/ongoing** across admin screens. Some screens may still show static/mock data. Flag any screen showing mock data instead of live API data as a **bug**, not a test failure to ignore.
- Brand: "Carnet MMM" — Deep Navy `#1C2951`, Gold `#E8A020`, font Poppins only, no italics anywhere.

---

## 1. Scope

In scope: every Super Admin–visible screen and modal in `huseni_hub_admin`, reachable after login, running against the **local dev environment** (`npm run dev`, default `http://localhost:3000`), backend running locally or against the deployed Railway URL (confirm with project owner which `.env` is active).

Out of scope: Flutter mobile app (`huseni_hub` — covered separately via Appium per existing SOP), load/performance testing, penetration testing.

---

## 2. Authentication

### REQ-001: Admin Login
**Description:** Super Admin logs in via the admin login screen (A00).
**Acceptance Criteria:**
- Given valid Super Admin credentials, when submitted, then the user is redirected to the Dashboard and a session/JWT is stored.
- Given invalid credentials, when submitted, then an inline error message is shown and the user remains on the login page.
- Given an empty email or password field, when submitted, then client-side validation blocks submission with a visible error.
**Edge Cases:** Expired/invalid token on page load redirects to login; submitting the login form by pressing Enter works; back button after logout does not show cached dashboard.
**Priority:** Critical

---

## 3. Dashboard & Analytics

### REQ-002: Dashboard Overview (A01)
**Description:** Landing screen after login showing KPI cards, charts, recent orders, top products.
**Acceptance Criteria:**
- Given the admin is logged in, when the dashboard loads, then 4 KPI cards render with non-placeholder values sourced from the API (not hardcoded mock numbers).
- Given the revenue chart section, when it loads, then it renders without console errors and shows a legend/axis.
- Given the recent orders table, when an order row is clicked, then it navigates to that order's detail page.
**Edge Cases:** Dashboard with zero orders/zero revenue (empty state, not a broken chart); slow network — loading skeleton shown, not a blank screen.
**Priority:** Critical

### REQ-003: Revenue Analytics (A02)
**Description:** Date-range filtered revenue analytics page.
**Acceptance Criteria:**
- Given a date range is selected, when applied, then all charts and KPI cards update to reflect that range.
- Given the "Export Report" action, when clicked, then a file download is triggered (Excel/CSV).
**Edge Cases:** Date range with no data in range shows empty state, not an error; start date after end date is blocked or auto-corrected.
**Priority:** High

---

## 4. Orders

### REQ-004: All Orders List (A03)
**Description:** Filterable, sortable orders table with status tabs and CSV export.
**Acceptance Criteria:**
- Given the orders page, when a status tab (All/New/Processing/Shipped/Delivered/Cancelled) is clicked, then the table filters to only that status.
- Given a sort column header is clicked, when toggled, then rows re-order ascending then descending.
- Given multiple orders are selected via checkbox, when bulk-status-update is applied, then all selected orders update and the table refreshes.
- Given "Export CSV" is clicked, when the export completes, then a valid CSV file downloads containing the currently filtered rows.
**Edge Cases:** Empty order list (new store) shows empty state; searching for a non-existent Order ID shows "no results" not a crash; pagination at last page disables "Next."
**Priority:** Critical

### REQ-005: Order Detail (A04)
**Description:** Single order view — status stepper, items table, customer/delivery/payment cards, activity timeline, internal notes.
**Acceptance Criteria:**
- Given a valid order ID in the URL, when the page loads, then all order data (items, totals, address, payment method) renders correctly and matches the order shown in the list.
- Given the "Update Status" action is used, when a new status + AWB are submitted, then the status stepper updates and a notification toggle option is respected.
- Given an internal note is added, when saved, then it appears in the activity timeline immediately.
**Edge Cases:** Navigating directly to an order detail URL for an order ID that doesn't exist shows a clean "not found" state, not a raw error/blank page; an order with no AWB yet hides/disables tracking link gracefully.
**Priority:** Critical

### REQ-006: Delivery Tracking (A05)
**Description:** Stat cards + table with AWB, agent, zone, status; agent performance sidebar.
**Acceptance Criteria:** Table loads with correct AWB/zone/status columns; filtering by zone or status narrows results correctly.
**Edge Cases:** Orders with no AWB yet assigned are shown distinctly, not blank.
**Priority:** Medium

### REQ-007: Returns & Refunds (A06)
**Description:** Return request table with approve/reject/process actions.
**Acceptance Criteria:** Given a pending return request, when "Approve" is clicked, then status updates and the customer-visible status reflects it (verify via order detail or API); "Reject" requires a reason before submitting.
**Edge Cases:** Approving an already-processed return is blocked/disabled.
**Priority:** High

---

## 5. Catalogue

### REQ-008: Products Management (A07)
**Description:** Product list with search, filter, stock/status toggle, low-stock banner, add/edit/delete/duplicate.
**Acceptance Criteria:**
- Given the search bar, when a product name/SKU is typed, then the table filters in real time or on submit (confirm actual behavior in code) to matching products only.
- Given the "Active" toggle on a row, when switched off, then the product becomes inactive (verify via API or mobile app visibility) without a full page reload.
- Given "Delete" is clicked, when confirmed via the delete modal (M04, type-to-confirm), then the product is removed from the list and from the database.
**Edge Cases:** Deleting a product that has existing orders referencing it should NOT break those orders' historical display; duplicate action creates a new product with "(Copy)" suffix and resets the SKU/slug.
**Priority:** Critical

### REQ-009: Add / Edit Product (A08)
**Description:** Image drag-drop uploader, rich text description (no italic), pricing, variants, category, status toggles, SEO slug.
**Acceptance Criteria:**
- Given a new product form, when required fields (name, price, category, at least 1 image) are missing, then submission is blocked with field-level validation errors.
- Given images are uploaded via drag-drop, when upload completes, then thumbnails appear and the image count respects the max limit (per project: 8 images).
- Given the rich text description editor, when used, then the italic button is absent or disabled (per brand rule: Poppins only, no italics).
- Given pricing (MRP + sale price) is entered, when sale price > MRP, then a validation warning is shown.
- Given the form is submitted successfully, when redirected, then the new/edited product appears in the Products list (REQ-008) with correct data.
**Edge Cases:** Uploading a non-image file is rejected with a clear message; uploading an image larger than the size limit is rejected, not silently failed; variant rows can be added and removed dynamically without losing other entered data.
**Priority:** Critical

### REQ-010: Categories (A09)
**Description:** Two-panel parent/subcategory management with drag-to-reorder and icon upload.
**Acceptance Criteria:** Creating a new parent category appears immediately in the left panel; reordering via drag persists after page refresh; deleting a category with existing products attached shows a warning before allowing deletion.
**Edge Cases:** Attempting to create a duplicate category name/slug is blocked with a clear error.
**Priority:** High

### REQ-011: Inventory Management (A10)
**Description:** Stock alert banner, stat cards, inline quick-edit stock, import/export CSV.
**Acceptance Criteria:** Editing stock quantity inline and pressing Enter/blur saves the new value without a full page reload; the low-stock banner count matches the actual number of products below threshold.
**Edge Cases:** Setting stock to a negative number is blocked; setting stock to 0 correctly flags the product as "Out of Stock" elsewhere in the app.
**Priority:** High

---

## 6. Customers

### REQ-012: Customer List (A11)
**Description:** Summary cards, filterable customer table, view/block/unblock.
**Acceptance Criteria:** Given "Block" is clicked on a customer, when confirmed, then that customer's status updates to Blocked and (per RBAC) is only available to Super Admin, not regular Admin.
**Edge Cases:** Blocking a customer with an active in-progress order does not delete/break that order.
**Priority:** High

### REQ-013: Feedback & Reviews (A12)
**Description:** Rating stats, review cards with approve/reject/flag, verified purchase badge.
**Acceptance Criteria:** Given a pending review, when "Approve" is clicked, then it becomes visible on the customer-facing product page (cross-check if feasible) and the review list updates.
**Edge Cases:** A review with uploaded photos renders all photos without broken image icons.
**Priority:** Medium

### REQ-014: Inbox & Queries (A13)
**Description:** Two-panel conversation list + chat view, tabs (All/Open/Bulk/Resolved), reply box.
**Acceptance Criteria:** Selecting a conversation loads its full message history in the right panel; sending a reply appends it to the thread and clears the input.
**Edge Cases:** Switching tabs while a reply is mid-typed does not lose the draft unexpectedly (verify actual intended behavior with product owner) — confirm whether this is expected.
**Priority:** Medium

---

## 7. Finance

### REQ-015: Payments & Transactions (A14)
**Description:** Stat cards, payment method breakdown, transaction table with Razorpay IDs.
**Acceptance Criteria:** Transaction table shows correct Razorpay order/payment IDs matching the corresponding order; filtering by payment method (Razorpay/COD) correctly narrows results.
**Edge Cases:** A failed/refunded Razorpay payment displays a distinct status, not "Success."
**Priority:** Critical

### REQ-016: COD Management (A15)
**Description:** COD orders table, confirm-collection action, pending total summary.
**Acceptance Criteria:** Given "Confirm Collection" is clicked on a COD order, when confirmed, then it's marked collected and removed from (or visually distinguished in) the pending list; the pending total recalculates correctly.
**Edge Cases:** Confirming collection twice on the same order is blocked/idempotent.
**Priority:** High

---

## 8. Marketing

### REQ-017: Coupons (A16)
**Description:** Coupon card grid — code, discount, usage bar, expiry; create/edit/delete/toggle.
**Acceptance Criteria:** Given the Create Coupon modal (M03), when a valid code + discount + expiry are submitted, then the new coupon appears in the grid with a correctly calculated usage bar (0% initially); toggling a coupon inactive removes it from the customer-facing app's available list (cross-check if feasible).
**Edge Cases:** Creating a coupon with a duplicate code is blocked; setting expiry date in the past is blocked or auto-flagged as expired immediately.
**Priority:** High

### REQ-018: Push Notifications (A17)
**Description:** Compose form (title/body/image/deeplink/target/schedule), live preview, sent history.
**Acceptance Criteria:** Given title + body are filled, when typed, then the live preview mock updates in real time; "Send Now" triggers an actual send (verify via FCM/backend log) and the notification appears in Sent History.
**Edge Cases:** Submitting with an empty title/body is blocked; scheduling a notification for a past date/time is blocked.
**Priority:** Medium

### REQ-019: Banners & Offers (A18)
**Description:** Banner cards with image, title, link, position, date range, active toggle, drag reorder.
**Acceptance Criteria:** Uploading a banner image and saving makes it appear in the customer-facing app within the configured date range; drag-reordering persists after refresh.
**Edge Cases:** A banner with an end date in the past does not display on the customer app even if marked active.
**Priority:** Medium

---

## 9. Settings

### REQ-020: Delivery Zones (A19)
**Description:** Zones table (coverage/days/charge/free-above), inline edit, pincode checker.
**Acceptance Criteria:** Editing a zone's "free delivery above" value and saving updates checkout calculations correctly (cross-check against known business rules: Godhra always free, Panchmahal ₹499+, rest of Gujarat ₹799+).
**Edge Cases:** Pincode checker correctly identifies an out-of-coverage pincode with a clear message.
**Priority:** High — Super Admin only (verify RBAC: this screen must NOT be accessible to regular Admin role)

### REQ-021: Store Settings (A20)
**Description:** Tabbed settings — General/Payments/Shipping/Notifications/Advanced.
**Acceptance Criteria:** Each tab loads its own fields without losing unsaved changes in other tabs unexpectedly; saving the COD limit value enforces that limit at checkout (cross-check, if testable).
**Edge Cases:** Entering a non-numeric value in the COD limit field is rejected.
**Priority:** High — Super Admin only

### REQ-022: Admin Users (A21)
**Description:** Admin accounts table — add/edit/deactivate, role assignment.
**Acceptance Criteria:** Given a new admin user is created with role "Admin," when they log in, then they do NOT see Super-Admin-only screens (Revenue Analytics, Delivery Zones, Store Settings, Admin Users) per the RBAC matrix.
**Edge Cases:** Deactivating your own currently-logged-in admin account is blocked or logs you out safely, not into a broken state.
**Priority:** Critical (RBAC correctness is a security requirement, not just a UX one)

---

## 10. Modals (cross-cutting — test wherever they're triggered)

### REQ-023: Confirm Delete Modal (M04)
**Acceptance Criteria:** Type-to-confirm pattern blocks the Delete button until the exact confirmation text is typed; canceling the modal performs no deletion.
**Priority:** Critical

### REQ-024: Update Order Status Modal (M02)
**Acceptance Criteria:** AWB field and "notify customer" toggle both function and persist correctly when status is updated.
**Priority:** High

---

## 11. Cross-Cutting Non-Functional Requirements

### REQ-025: Brand & UI Consistency
**Acceptance Criteria:** No italic text anywhere in the UI; Poppins is the only font loaded (check computed styles in at least 3 screens); background is never pure white at the page level (`#F5F3EF` expected); primary buttons are gold `#E8A020`.
**Priority:** Medium

### REQ-026: Responsive Behavior
**Acceptance Criteria:** All data tables remain usable (horizontal scroll, not broken layout) at a 768px viewport width; sidebar collapses or remains usable on smaller viewports.
**Priority:** Medium

### REQ-027: No Console Errors
**Acceptance Criteria:** No uncaught JavaScript errors or failed network requests (4xx/5xx other than expected validation 4xxs) appear in the browser console on any of the screens above during normal navigation.
**Priority:** High

### REQ-028: RBAC Enforcement (Security)
**Acceptance Criteria:** Directly navigating (via URL) to a Super-Admin-only route while logged in as a regular Admin redirects away or shows a clean "access denied" — never the protected content.
**Priority:** Critical

---

## 12. Priority Summary

| Priority | Count | REQ-IDs |
|---|---|---|
| Critical | 9 | REQ-001, 002, 004, 005, 008, 009, 015, 022, 023, 028 |
| High | 10 | REQ-003, 007, 010, 011, 012, 017, 020, 021, 024, 027 |
| Medium | 7 | REQ-006, 013, 014, 018, 019, 025, 026 |

---

*End of requirement.md — generated for Carnet MMM Admin Panel QA cycle, June 2026.*
