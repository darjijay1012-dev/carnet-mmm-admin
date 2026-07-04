# Manual Test Cases — Carnet MMM Admin Panel

Generated against the live `huseni_hub_admin` codebase (Phase 1 audit, June 2026). Every row maps 1:1 to an automated test in `tests/specs/` — see `traceability.md` for the REQ-ID → TC-ID → spec file mapping. Rows marked **(App Bug)** describe behavior that the requirement expects but the current code does not enforce; the automated test exists and is written against the *required* behavior, so it is expected to fail until fixed.

| TC-ID | Title | Steps | Expected Result | Priority |
|---|---|---|---|---|
| TC-001-01 | Valid login redirects to dashboard | 1. Go to /login 2. Enter valid Super Admin email+password 3. Submit | Redirected to /dashboard, session cookie set | Critical |
| TC-001-02 | Invalid credentials show inline error | 1. Go to /login 2. Enter wrong email/password 3. Submit | Inline error shown, stays on /login | Critical |
| TC-001-03 | Empty email/password blocked client-side | 1. Go to /login 2. Submit with both fields empty | "Please enter both email and password." shown, no API call | Critical |
| TC-001-04 | Submit via Enter key works | 1. Fill credentials 2. Press Enter in password field | Redirected to /dashboard | Critical |
| TC-001-05 | Back button after logout does not show cached dashboard | 1. Log in 2. Log out 3. Press browser Back | Redirected to /login, dashboard not shown | Critical |
| TC-002-01 | Dashboard KPI cards render live data | 1. Log in 2. Land on /dashboard | 4 KPI cards visible, no console errors | Critical |
| TC-002-02 | Recent Orders row navigates to order detail | 1. On dashboard, click a recent order row | Navigates to /orders/{id} | Critical |
| TC-002-03 | Quick Action links navigate correctly | 1. Click each Quick Action link | Each navigates to its mapped route | Critical |
| TC-002-04 | Revenue chart renders without console errors | 1. Load dashboard 2. Inspect console | No uncaught errors, chart legend/axis visible | Critical |
| TC-003-01 | Period buttons (7D/30D/90D) update KPIs/charts | 1. Click each period button | Active state changes, data refetches | High |
| TC-003-02 | Custom date range disables period buttons | 1. Set From + To dates | 7D/30D/90D become disabled, range caption shown | High |
| TC-003-03 | To-date before From-date is blocked | 1. Set From 2. Set To earlier than From | Toast "End date can't be before the start date", value rejected | High |
| TC-003-04 | From-date after existing To auto-clears To | 1. Set From+To 2. Set From to a later date | To field clears automatically | High |
| TC-003-05 | Empty-range custom dates show empty state | 1. Pick a date range with no historical data | "No revenue in this range" shown, not an error | High |
| TC-003-06 | Export Report triggers a file download | 1. Click "Export Report" | Browser download event fires | High |
| TC-004-01 | Status tabs filter the orders table | 1. Click each status tab | Table shows only matching-status orders | Critical |
| TC-004-02 | Sortable column header toggles asc/desc | 1. Click "Order ID" header twice | Rows re-order ascending then descending | Critical |
| TC-004-03 | Bulk status update applies to all selected rows | 1. Select multiple orders 2. Bulk Update Status → choose status → submit | All selected rows update, table refreshes | Critical |
| TC-004-04 | Export CSV downloads the filtered rows | 1. Apply a filter 2. Click "Export CSV" | Download triggered (POST + blob) | Critical |
| TC-004-05 | Searching a non-existent Order ID shows no-results, not a crash | 1. Search a bogus order ID | "No orders found"-style empty state | Critical |
| TC-004-06 | Pagination disables Prev on first page / Next on last page | 1. Go to first page 2. Go to last page | Prev disabled at page 1, Next disabled at last page | Critical |
| TC-004-07 (§3a) | Bulk Status modal requires a status selection | 1. Open Bulk Update modal 2. Submit without changing status | Default (current) status is pre-selected and valid; explicit "no selection" state is not reachable since it's a `<select>` | Critical |
| TC-005-01 | Order detail renders all data matching the list | 1. Open an order from the list | Items, totals, address, payment match the list row | Critical |
| TC-005-02 | Update Status modal: AWB/Agent fields appear only for Dispatched/Out for Delivery | 1. Open Update Status 2. Select "Dispatched" | AWB + Agent fields appear; for other statuses they're hidden | Critical |
| TC-005-03 | Internal note saves and appears immediately | 1. Type a note 2. Click Save Note | Note persists, Save button disables until changed again | Critical |
| TC-005-04 | Non-existent order ID shows a clean not-found state | 1. Navigate to /orders/does-not-exist | "Order not found" EmptyState, not a raw error | Critical |
| TC-005-05 | Order with no AWB hides tracking link gracefully | 1. Open an order with no AWB | No broken tracking link/section shown | Critical |
| TC-005-06 (§3a) | Update Status requires selecting New Status | 1. Open modal — New Status is required (asterisk) | Select is pre-filled with current status and cannot be left empty (native `<select>`) | Critical |
| TC-006-01 | Delivery table loads correct AWB/zone/status columns | 1. Go to /delivery | Order/Customer/City/AWB/Agent/Zone/Status/ETA columns populated | Medium |
| TC-006-02 | Status tabs filter delivery list | 1. Click each status tab | Table narrows to matching status | Medium |
| TC-006-03 (App Bug) | Zone filter — NOT IMPLEMENTED in UI despite REQ-006 description | 1. Look for a zone filter control on /delivery | No zone filter control exists in the rendered UI (backend supports the param, frontend doesn't expose it) | Medium |
| TC-007-01 | Status tabs filter the returns table | 1. Click each status tab (All/Pending/Approved/Rejected/Picked Up/Refunded) | Table narrows correctly | High |
| TC-007-02 | Approve prompts for refund amount and updates status | 1. Click Approve on a pending return 2. Enter a valid amount | Status becomes Approved, success toast | High |
| TC-007-03 | Reject requires a non-empty reason | 1. Click Reject 2. Submit with blank/whitespace reason | No action taken, return stays Pending | High |
| TC-007-04 (§3a) | Refund amount ≤ 0 is rejected | 1. Click Approve/Process Refund 2. Enter 0 or negative | Toast "Enter a valid amount greater than 0", no status change | High |
| TC-007-05 | Already-processed (Refunded) return has no Approve/Reject control | 1. Filter to Refunded 2. Inspect Actions column | No Approve/Reject buttons rendered at all | High |
| TC-007-06 | Mark Completed available on Picked Up / Refunded rows | 1. Filter to Picked Up | "Mark completed" button visible | High |
| TC-008-01 | Search filters products by name/brand/SKU | 1. Type a product name in search | Table narrows to matches | Critical |
| TC-008-02 | Active toggle deactivates without full reload | 1. Toggle a product's Active switch | Status flips to Draft, no page navigation | Critical |
| TC-008-03 | Delete via type-to-confirm removes the product | 1. Click Delete 2. Type exact product name 3. Confirm | Product removed from list and DB | Critical |
| TC-008-04 | Duplicate action creates a "(Copy)" product | 1. Click duplicate/copy icon | New product row appears with "(Copy)" suffix, new SKU/slug | High |
| TC-008-05 | Empty search results shows empty state | 1. Search a bogus term | Empty state, not a blank/broken table | Critical |
| TC-009-01 | Happy path: create a product with all required fields | 1. Fill Name/Brand/Category/MRP/Sale Price/Image 2. Publish | Redirects to detail, appears in Products list | Critical |
| TC-009-02 | Happy path: edit an existing product | 1. Open an existing product 2. Change a field 3. Save | Change persists, "Product updated" toast | Critical |
| TC-009-03 (§3a) | Required fields blocked with field-level errors | 1. Submit with Name/Brand/MRP/Sale Price empty | Per REQ-009 AC, expects field-level errors | Critical |
| TC-009-04 (App Bug) | Actual behavior: required-field validation is one generic toast | 1. Submit empty form | Single toast "Fill name, brand, category, MRP and sale price", not field-level — contradicts REQ-009 AC | Critical |
| TC-009-05 (App Bug) | Sale Price > MRP is NOT blocked | 1. Set MRP=100, Sale Price=200 2. Save | REQUIRED: validation warning shown. ACTUAL: no warning, saves silently | Critical |
| TC-009-06 | MRP/Sale Price reject 0 and negative values | 1. Enter 0 or -1 in MRP/Sale Price 2. Submit | Blocked: "must be > 0" | Critical |
| TC-009-07 | Image upload: non-image file rejected | 1. Attempt to upload a .txt file | "Only image files are allowed" | Critical |
| TC-009-08 | Image upload: >8 images rejected | 1. Attempt to upload 9 images at once | "Maximum 8 images" / excess skipped | Critical |
| TC-009-09 (App Bug) | Image upload: oversized (>5MB) file is NOT rejected client-side | 1. Upload a >5MB image | REQUIRED: rejected. ACTUAL: accepted (5MB is UI copy only, never enforced in code) | Critical |
| TC-009-10 | URL Slug live preview updates as typed | 1. Edit the Slug field | Preview text below updates live | Medium |
| TC-010-01 | Create parent category appears immediately | 1. Add Category → fill Name → Save | New category appears in left panel without refresh | High |
| TC-010-02 | Drag-to-reorder persists after refresh | 1. Drag a category to reorder 2. Refresh page | New order persists | High |
| TC-010-03 | Delete category with attached products shows a warning | 1. Delete a category that has products | Warning shown before deletion proceeds | High |
| TC-010-04 (§3a) | Required Category Name blocked | 1. Submit modal with empty name | "Name is required" | High |
| TC-010-05 (§3a) | Required Parent Category when creating a subcategory | 1. Select Type=Subcategory 2. Submit without parent | "Pick a parent category" | High |
| TC-011-01 | Inline stock edit saves on blur/Enter without full reload | 1. Click a stock cell 2. Change value 3. Blur/Enter | Value persists, no page navigation | High |
| TC-011-02 | Low-stock banner count matches actual count | 1. Compare banner count to filtered Low Stock tab count | Counts match | High |
| TC-011-03 (App Bug) | Negative stock is NOT blocked | 1. Inline-edit stock to -5 | REQUIRED: blocked. ACTUAL: no min/0 guard found, accepted | High |
| TC-011-04 | Stock = 0 flags product Out of Stock elsewhere | 1. Set stock to 0 2. Check Products list | Status badge shows "Out of Stock" | High |
| TC-012-01 | Block customer updates status | 1. Click Block on a customer row | Status chip → Blocked | High |
| TC-012-02 | Unblock restores Active status | 1. Click Unblock | Status chip → Active | High |
| TC-012-03 | Search/city/status filters narrow the table | 1. Apply each filter independently | Table narrows correctly for each | High |
| TC-012-04 | Blocking a customer doesn't break their existing order | 1. Block a customer with an order 2. Check /orders | Order still listed normally | High |
| TC-013-01 | Approve a pending review updates its status chip | 1. Filter Pending 2. Click Approve | Chip → Approved | Medium |
| TC-013-02 | Reject/Flag updates status chip accordingly | 1. Click Reject or Flag | Chip updates to match action | Medium |
| TC-013-03 | Verified Buyer badge renders on verified reviews | 1. View an approved, verified review | "Verified Buyer" badge visible | Medium |
| TC-013-04 (App Bug) | Review photo gallery — NOT IMPLEMENTED | 1. Look for review photos on screen | No photo rendering exists at all, contradicts REQ-013 AC | Medium |
| TC-014-01 | Selecting a conversation loads full message history | 1. Click a conversation in the left panel | Right panel shows all messages | Medium |
| TC-014-02 | Sending a reply appends it and clears the input | 1. Type a reply 2. Click Send | New message appears, textarea clears | Medium |
| TC-014-03 | Send button disabled when reply box is empty | 1. Leave reply box empty | Send button disabled | Medium |
| TC-014-04 | Status tabs filter conversation list | 1. Click Open/Resolved/All tabs | List narrows accordingly | Medium |
| TC-014-05 | Mark Resolved transitions conversation out of Open | 1. Click "Mark Resolved" on an Open conversation | Conversation now appears under Resolved tab | Medium |
| TC-015-01 | Status/Method/date filters narrow the payments table | 1. Apply each filter | Table narrows correctly | Critical |
| TC-015-02 | Failed/refunded payment shows a distinct status, not "Success" | 1. View a failed/refunded transaction | Status badge is visually distinct | Critical |
| TC-016-01 | Mark Collected updates a pending COD order | 1. Click "Mark Collected" | Order marked collected, removed/distinguished from pending list | High |
| TC-016-02 | Pending total recalculates after collection | 1. Note pending total 2. Mark one collected | Total decreases by that order's amount | High |
| TC-016-03 | Confirming collection twice is blocked/idempotent | 1. Mark Collected 2. Attempt again on same row | Action unavailable or no-ops safely | High |
| TC-017-01 | Create Coupon with valid code+title+value succeeds | 1. Fill required fields 2. Save | Appears in grid with 0% usage bar | High |
| TC-017-02 (§3a) | Missing code/title/value blocked | 1. Submit with any of the three empty | Toast "Code, title and discount value are required" | High |
| TC-017-03 (App Bug) | Past expiry date is NOT blocked | 1. Set Expiry Date to yesterday 2. Save | REQUIRED: blocked/flagged. ACTUAL: accepted silently | High |
| TC-017-04 | Toggling a coupon inactive updates its switch state | 1. Click the active toggle | `aria-checked` flips, card visually updates | High |
| TC-017-05 | Duplicate coupon code — verify actual behavior | 1. Create a coupon with an existing code | Verify whether backend/frontend blocks it (document actual result) | High |
| TC-018-01 (§3a) | Title/Body required, with maxLength enforced | 1. Submit with Title/Body empty; then exceed 120/500 chars | Blocked when empty; input capped at maxLength | Medium |
| TC-018-02 (App Bug) | Scheduling a past datetime is NOT blocked | 1. Enable Schedule 2. Pick a past date/time 3. Submit | REQUIRED: blocked. ACTUAL: no check against "now" | Medium |
| TC-018-03 (App Bug) | Single-user phone target accepts malformed input | 1. Select "Single user" 2. Enter a non-phone string | REQUIRED: rejected per §3a. ACTUAL: plain text input, no validation | Medium |
| TC-018-04 | Audience size live-updates as targeting changes | 1. Change audience type/city | Right panel count updates live | Medium |
| TC-019-01 (§3a) | Missing Title/Image blocked | 1. Submit banner modal with either empty | Toast "Title and image are required" | Medium |
| TC-019-02 (App Bug) | No date-range fields exist in the Banner modal | 1. Open Add/Edit Banner | No start/end date inputs exist despite REQ-019 description; dates are read-only display only | Medium |
| TC-019-03 | Drag-reorder persists after refresh | 1. Reorder banner cards 2. Refresh | New order persists | Medium |
| TC-020-01 (§3a) | Missing Letter/Name/Charge blocked | 1. Submit zone modal with any of the three empty | Toast "Letter, name and charge are required" | High |
| TC-020-02 (App Bug) | Negative charge trips the wrong error message | 1. Enter -10 in Charge with valid letter+name | Toast still says "required" even though the real issue is an out-of-range value — error-message-correctness mismatch | High |
| TC-020-03 (App Bug) | Invalid (non-6-digit) pincodes are silently dropped | 1. Enter a mix of valid/invalid pincodes 2. Save | REQUIRED: inline feedback per §3a no-silent-failure. ACTUAL: invalid entries silently filtered out, no message | High |
| TC-020-04 | Pincode Checker returns correct zone for a serviceable pincode | 1. Enter a seeded serviceable pincode 2. Check | Shows zone, charge, delivery days | High |
| TC-020-05 | Pincode Checker shows "Not serviceable" for out-of-coverage pincode | 1. Enter an unserviced pincode | Clear "Not serviceable" message | High |
| TC-021-01 | All 6 Settings tabs load and switch correctly | 1. Click each tab | Tab content swaps, correct fields shown | High |
| TC-021-02 | Editing one tab and switching tabs preserves the unsaved edit | 1. Edit a field on Tab A 2. Switch to Tab B and back | Edit on Tab A is still present | High |
| TC-021-03 (§3a, App Bug) | Support Email / Email From accept malformed addresses | 1. Enter "not-an-email" 2. Save | REQUIRED: rejected. ACTUAL: plain text input, no format check | High |
| TC-021-04 | COD Limit: non-numeric keystrokes rejected at browser level | 1. Type letters into COD Limit | Native number input rejects non-numeric chars | High |
| TC-021-05 (App Bug) | COD Limit accepts 0/negative with no app-level floor | 1. Enter -100 2. Save | REQUIRED: rejected per REQ-021 AC intent. ACTUAL: accepted | High |
| TC-022-01 | Create Admin with valid Name/Email/Password succeeds | 1. Fill required fields 2. Save | New admin appears in table | Critical |
| TC-022-02 (§3a) | Missing Name/Email or (new-admin) Password blocked | 1. Submit with fields empty | Distinct toasts per missing field, per skill.md error-message-correctness | Critical |
| TC-022-03 (App Bug) | Email/Phone format not validated | 1. Enter "not-an-email" / "phone-not-valid" | REQUIRED: rejected. ACTUAL: accepted, admin created | Critical |
| TC-022-04 | Role select disabled when editing a Super Admin record | 1. Edit a Super Admin row | Role `<select>` is disabled | Critical |
| TC-022-05 | Super Admin rows have no deactivate control at all (role-gated, not self-gated) | 1. Inspect Actions column on any Super Admin row | Only Edit button present, no deactivate/reactivate icon | Critical |
| TC-022-06 | A non-Super-Admin row's deactivate toggle works | 1. Create an Admin-role user 2. Deactivate | Status → Inactive | Critical |
| TC-023-01 | Type-to-confirm blocks Delete until exact match | 1. Open delete modal 2. Type a partial/wrong name | Delete button stays disabled | Critical |
| TC-023-02 | Correct exact-match name enables Delete | 1. Type the exact item name | Delete button enabled, click deletes | Critical |
| TC-023-03 | Cancel performs no deletion | 1. Open modal 2. Click Cancel | Item remains in the list | Critical |
| TC-024-01 | New Status required, AWB/Agent shown only for Dispatched/Out for Delivery | 1. Open Update Status 2. Change status | Conditional fields toggle visibility correctly | High |
| TC-024-02 | Note field is optional | 1. Submit without a note | Update succeeds | High |
| TC-025-01 | No italic text anywhere across 3+ screens | 1. Inspect computed `font-style` on Dashboard/Orders/Products | No element has `font-style: italic` | Medium |
| TC-025-02 | Poppins is the only font loaded | 1. Inspect computed `font-family` on 3+ screens | Contains "Poppins" everywhere checked | Medium |
| TC-025-03 | Page background is never pure white | 1. Inspect `body` computed background-color | `rgb(245, 243, 239)`, never `rgb(255,255,255)` | Medium |
| TC-025-04 | Primary buttons are gold `#E8A020` | 1. Inspect Sign In button computed background-color | `rgb(232, 160, 32)` | Medium |
| TC-026-01 | Data tables remain usable at 768px width | 1. Set viewport to 768px 2. Open Orders | Table visible, contained/scrollable, not a broken layout | Medium |
| TC-026-02 | Sidebar remains usable at 768px width | 1. Set viewport to 768px 2. Open Dashboard | Sidebar still visible/usable | Medium |
| TC-027-01 | No uncaught console errors or failed (4xx/5xx) requests during navigation | 1. Visit Dashboard/Orders/Products/Customers/Settings 2. Monitor console+network | Zero console errors, zero unexpected failed requests | High |
| TC-028-01 | Admin Users (/admin-users) denies regular Admin via direct URL | 1. Log in as regular Admin 2. Navigate to /admin-users | Redirected to /dashboard, toast shown | Critical |
| TC-028-02 (App Bug) | Revenue Analytics (/analytics) does NOT deny regular Admin | 1. Log in as regular Admin 2. Navigate to /analytics | REQUIRED: denied/redirected. ACTUAL: full page renders, no guard exists | Critical |
| TC-028-03 (App Bug) | Delivery Zones (/zones) does NOT deny regular Admin | 1. Log in as regular Admin 2. Navigate to /zones | REQUIRED: denied/redirected. ACTUAL: full page renders, no guard exists | Critical |
| TC-028-04 (App Bug) | Store Settings (/settings) does NOT deny regular Admin | 1. Log in as regular Admin 2. Navigate to /settings | REQUIRED: denied/redirected. ACTUAL: full page renders, no guard exists | Critical |

---

### Notes on coverage decisions
- Boundary/edge cases are skipped only where a requirement has no numeric/date/length dimension (e.g. REQ-023's Confirm Delete Modal — pure string-equality logic, boundary tests would be redundant with TC-023-01/02).
- Rows marked **(App Bug)** are pre-flagged from static code reading (Phase 1/2 audit), not from an actual test run. Once the suite runs, `traceability.md`'s Status column will confirm or retract each one per skill.md §6's `App Bug (validation):` convention.
- REQ-006 (Delivery zone filter) and REQ-019 (Banner date fields) and REQ-013 (review photos) are flagged `NOT IMPLEMENTED` for that specific sub-feature, not the whole screen — the rest of each screen is implemented and tested normally.
