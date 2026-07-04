# Bug-Fix Report — Carnet MMM Admin Panel

Generated from the `npx playwright test --project=chromium` run (238 tests: 130 passed, 85 failed, 23 skipped). Evidence gathered by extracting the embedded report data from `playwright-report/index.html` and inspecting the actual network traffic inside each failing test's `trace.zip` (request/response bodies), not just the on-screen error message.

**Read this before the table** — almost all 85 failures collapse into 9 distinct root causes. Fixing those 9 things resolves the large majority of rows.

## ⚠️ Critical environment finding (not a code bug, but blocks everything below)

`NEXT_PUBLIC_API_BASE_URL` in `.env` points to **`https://carnet-mmm-backend-production.up.railway.app`** — the live production backend, not a local/staging instance. Every test in this run created/queried data against production. Confirmed via trace inspection:
- Real production data is visible (e.g. 16 real orders, 8 real categories like "School Stationery").
- `tests/test-data/*.json` seed fixtures (zones, banners, returns, reviews mentioned in earlier audits as "already imported") were **never imported into this backend** — `GET /admin/zones` and `GET /admin/banners` both return `{"data":[]}`. Every test that searches for `"TEST_Zone A — Godhra City"`, `"TEST_Back to School Sale 2026"`, etc. is looking for fixtures that don't exist here.
- Some earlier test runs (before this one) **did** successfully write `TEST_`-prefixed garbage into production (e.g. a coupon `TESTEXP1782581351496`, an admin user `TEST_Deactivate_1782584109791`) before the bugs below started blocking creates. These should be cleaned up manually — see the Spec Mismatch section.

I'm flagging this now per skill.md's "confirm with project owner which environment/DB" rule — this should be resolved (point at a local backend with the seed data imported, or accept production-testing with cleanup) before any further automated runs.

## Root-cause clusters

| # | Root cause | Classification | Failures affected |
|---|---|---|---|
| A1 | `POST /admin/categories` always 400s — frontend never sends `slug`, backend requires it | **App Bug** | 7 (categories.spec.ts, all) |
| A2 | `POST /admin/zones` always 400s — frontend sends `deliveryDays` as a number, backend requires a string | **App Bug** | most of zones.spec.ts's create-dependent tests |
| A3 | `POST /admin/coupons` 400s whenever Expiry Date is left blank — frontend sends `expiresAt: undefined`, backend requires it | **App Bug** | most of coupons.spec.ts |
| A4 | `GET` requests with a `status` filter 400 on **Returns, Reviews, Customers, COD** — frontend sends lowercase internal codes (`"all"`, `"requested"`, `"pending_collection"`...), backend Zod schema only accepts capitalized display labels (`'All'`, `'Pending'`...) | **App Bug** | all of returns.spec.ts (9), most of reviews.spec.ts (4), customers.spec.ts (3), cod.spec.ts (1) |
| A5 | Coupon with a past Expiry Date is actually created (200), no client or server block | **App Bug** (confirmed by a passing test, not a failure) | n/a — see Spec Mismatch note below |
| S1 | Backend **does** reject malformed email (400 "Invalid email") and past `scheduledAt` (400 "must be in the future") — my Phase 1 audit only read frontend code and missed server-side validation, so two tests assert the wrong expected outcome | **Spec Mismatch** | admin-users.spec.ts:152, notifications.spec.ts:132 |
| S2 | Seed fixtures (zones/banners/returns/reviews/conversations) don't exist in the production DB being tested | **Spec Mismatch** | banners.spec.ts (2), zones.spec.ts (1), inbox.spec.ts (4 of 7) |
| S3 | Orders seed data actually has 2 orders in **every** status (16 total across 8 statuses) — a test assumed some status would be empty | **Spec Mismatch** | orders.spec.ts:29 |
| T1 | `.fill()` called on a `type="number"` input with non-numeric text — Playwright itself throws `Cannot type text into input[type=number]`; already fixed in coupons.spec.ts but not propagated to sibling specs | **Test Bug** | product-form.spec.ts:173, inventory.spec.ts:142, settings.spec.ts:169 (verify) |
| T2 | `banners.page.ts`'s `titleInput`/similar use `getByText(label, {exact:true})` but the real label is `"Title *"` / `"Subtitle (optional)"` etc. — exact match never resolves | **Test Bug** | banners.spec.ts:16, 49, 88, 110 |
| T3 | `settings.page.ts`'s tab-button locator for "Notifications" collides with the TopBar's notification-bell icon button (same accessible name) | **Test Bug** | settings.spec.ts:8, 99, 113, 154(possibly) |
| T4 | `admin-users.spec.ts`'s "table renders columns" check for the text "Admin" matches the column header **and** every "Admin"-role badge span | **Test Bug** | admin-users.spec.ts:8 |
| T5 | `payments.spec.ts`'s `.or()` locator combining `table` and `"No transactions"` text matches both because the table's flattened text content also contains that substring | **Test Bug** | payments.spec.ts:82 |
| T6 | `order-detail.spec.ts`'s `"Order not found"` check matches both the heading **and** the subtitle paragraph (identical text twice) | **Test Bug** | order-detail.spec.ts:106 |
| T7 | Shared `firstAvailableCategory()` helper (duplicated in product-form.spec.ts/inventory.spec.ts/products.spec.ts) reads `<option>` text immediately after navigation without waiting for the async category fetch to resolve — race condition, separate from A1 | **Test Bug** | compounds with A1 across 22 rows in those 3 files |

---

## Full per-test table

| TC-ID | REQ-ID | Failure Summary | Root Cause | Classification | Fix Location |
|---|---|---|---|---|---|
| TC-010-01 | REQ-010 | categories.spec.ts:22 — parent category modal never closes | A1: `category-modal.tsx` `handleSave()` calls `create.mutateAsync({name, active})`, never sends `slug`; backend `POST /admin/categories` returns `400 {"field":"slug","message":"Required"}` | App Bug | `components/features/categories/category-modal.tsx` (~line 69) or `lib/api/categories.ts` `useCreateCategory` — derive `slug` from `name` before POST |
| — | REQ-010 | categories.spec.ts:37 — reorder test, same modal-not-closing | A1 (same) | App Bug | same |
| — | REQ-010 | categories.spec.ts:78 — delete-with-products test, same | A1 (same) | App Bug | same |
| TC-010-04 | REQ-010 | categories.spec.ts:124 — "filling the name allows save" | A1 (same) | App Bug | same |
| TC-010-05 | REQ-010 | categories.spec.ts:150 — subcategory cross-field save | A1 (same) | App Bug | same |
| — | REQ-010 | categories.spec.ts:172 — duplicate-name gap test (inconclusive) | A1 blocks before the duplicate-check logic is ever reached | App Bug (blocking unrelated assertion) | same — **rerun after A1 fix to actually evaluate the duplicate-name behavior** |
| — | REQ-010 | categories.spec.ts:205 — Active toggle test | A1 (same) | App Bug | same |
| TC-020-01 | REQ-020 | zones.spec.ts:22 — create zone, "Zone created" never appears | A2: `app/(admin)/zones/page.tsx` line 60 `deliveryDays` is `useState<number>(1)`, sent as-is at line 108; backend `POST /admin/zones` returns `400 {"field":"deliveryDays","message":"Expected string, received number"}` | App Bug | `app/(admin)/zones/page.tsx` (~line 108) — send `String(deliveryDays)` |
| — | REQ-020 | zones.spec.ts:55 — toggle Active, depends on create | A2 (same) | App Bug | same |
| TC-020-04 | REQ-020 | zones.spec.ts:123 — charge=0 boundary, depends on create | A2 (same) | App Bug | same |
| TC-020-03 | REQ-020 | zones.spec.ts:142 — pincode silent-drop gap (inconclusive) | A2 blocks before pincode filtering logic is reached | App Bug (blocking unrelated assertion) | same — **rerun after A2 fix to actually evaluate the pincode gap** |
| — | REQ-020 | zones.spec.ts:12 — zone list shows seeded zone | S2: seed zones never imported into production (`GET /admin/zones` → `{"data":[]}`) | Spec Mismatch | test data / environment, not code |
| TC-020-05 | REQ-020 | zones.spec.ts:186 — pincode checker against seeded zone | S2 (same — no seeded zone exists to check against) | Spec Mismatch | test data / environment |
| TC-017-01 | REQ-017 | coupons.spec.ts:22 — create coupon, "Coupon created" never appears | A3: `coupon-modal.tsx:65` sends `expiresAt: expiry ? ... : undefined` — omitted when blank; backend `POST /admin/coupons` returns `400 {"field":"expiresAt","message":"Required"}` | App Bug | `components/features/coupons/coupon-modal.tsx` (line 65) — decide a default (e.g. far-future date) when left blank, or make the field required in the UI to match the backend contract |
| — | REQ-017 | coupons.spec.ts:56 — code field disabled when editing, depends on create | A3 (same) | App Bug | same |
| — | REQ-017 | coupons.spec.ts:79 — toggle active switch, depends on create | A3 (same) | App Bug | same |
| — | REQ-017 | coupons.spec.ts:103 — delete via shared modal, depends on create | A3 (same) | App Bug | same |
| TC-017-02 | REQ-017 | coupons.spec.ts:136 — "filling all three required fields succeeds" | A3 (same — test fills code/title/value but not expiry) | App Bug | same |
| TC-007-01 | REQ-007 | returns.spec.ts:16 — status tab filter, table never loads | A4: `app/(admin)/returns/page.tsx` `STATUS_TABS` sends `t.v` (`"requested"`, `"all"`...) as the `status` query param; backend `GET /admin/returns` returns `400` for any value except the exact capitalized labels | App Bug | `app/(admin)/returns/page.tsx` — send the tab's `label` (or a mapped value) instead of `v` |
| TC-007-02 | REQ-007 | returns.spec.ts:30 — Approve flow, table never loads | A4 (same) | App Bug | same |
| TC-007-03 | REQ-007 | returns.spec.ts:42 — Reject flow, table never loads | A4 (same) | App Bug | same |
| TC-007-04 | REQ-007 | returns.spec.ts:56 — empty reject-reason validation | A4 (same) | App Bug | same |
| TC-007-04 | REQ-007 | returns.spec.ts:72 — refund amount ≤0 validation | A4 (same) | App Bug | same |
| — | REQ-007 | returns.spec.ts:84 — Process Refund flow | A4 (same) | App Bug | same |
| TC-007-06 | REQ-007 | returns.spec.ts:96 — Mark Completed availability | A4 (same) | App Bug | same |
| TC-007-05 | REQ-007 | returns.spec.ts:105 — already-processed return edge case | A4 (same) | App Bug | same |
| — | REQ-007 | returns.spec.ts:117 — status-chip label vocabulary note | A4 (same) | App Bug | same |
| TC-013-01 | REQ-013 | reviews.spec.ts:15 — status pill filter, list never loads | A4: `app/(admin)/reviews/page.tsx` line 103 sends lowercase `statusFilter` directly; backend `GET /admin/reviews` 400s on anything but `'All'/'Pending'/'Approved'/'Rejected'/'Flagged'` | App Bug | `app/(admin)/reviews/page.tsx` (~line 103) — map to capitalized labels before sending |
| TC-013-01 | REQ-013 | reviews.spec.ts:33 — Approve action | A4 (same) | App Bug | same |
| TC-013-02 | REQ-013 | reviews.spec.ts:43 — Reject action | A4 (same) | App Bug | same |
| TC-013-03 | REQ-013 | reviews.spec.ts:53 — Verified Buyer badge | A4 (same) | App Bug | same |
| TC-012-01 | REQ-012 | customers.spec.ts:11 — search, list never loads | A4: `app/(admin)/customers/page.tsx` line 67 sends lowercase `status` (`"all"`); backend 400s on anything but `'All'/'Active'/'Blocked'` (note: UI's 4th option "Inactive" has **no** backend equivalent at all — separate minor gap) | App Bug | `app/(admin)/customers/page.tsx` (~line 67) — map to capitalized labels; reconsider the "Inactive" filter option |
| — | REQ-012 | customers.spec.ts:46 — block/unblock | A4 (same) | App Bug | same |
| — | REQ-012 | customers.spec.ts:69 — block-with-order cross-check | A4 (same) | App Bug | same |
| TC-016-01 | REQ-016 | cod.spec.ts:13 — status filter, list never loads | A4: `app/(admin)/cod/page.tsx` line 80 sends lowercase codes (`"pending_collection"`...); backend 400s on anything but `'All'/'Pending'/'Collected'/'Failed'` | App Bug | `app/(admin)/cod/page.tsx` (~line 80) — map to capitalized labels |
| TC-009-01 | REQ-009 | product-form.spec.ts:66 — happy path create | T7: `firstAvailableCategory()` reads `<option>` text before the async category fetch resolves → throws "No categories exist" even though categories exist | Test Bug | `tests/specs/product-form.spec.ts` helper (~line 28–36) — wait for `options.length > 1` before reading, e.g. `await expect.poll(...)` |
| TC-009-02 | REQ-009 | product-form.spec.ts:89 — happy path edit | T7 (same) | Test Bug | same |
| TC-009-03 | REQ-009 | product-form.spec.ts:157 — required-field enforcement | T7 (same) | Test Bug | same |
| — | REQ-009 | product-form.spec.ts:173 — MRP rejects non-numeric keystrokes | T1: `.fill()` on `type="number"` input — Playwright-level restriction, not app behavior | Test Bug | `tests/specs/product-form.spec.ts:173` — use `.pressSequentially()` like the coupons.spec.ts fix |
| TC-009-06 | REQ-009 | product-form.spec.ts:184 — MRP=0 boundary | T7 (same) | Test Bug | `tests/specs/product-form.spec.ts` helper |
| TC-009-06 | REQ-009 | product-form.spec.ts:198 — negative MRP boundary | T7 (same) | Test Bug | same |
| — | REQ-009 | product-form.spec.ts:214 — decimal MRP/Sale Price | T7 (same) | Test Bug | same |
| TC-009-05 | REQ-009 | product-form.spec.ts:230 — sale price > MRP gap (inconclusive) | T7 blocks before the form is even reached | Test Bug (blocking unrelated assertion) | same — **rerun after T7 fix to actually evaluate this gap** |
| — | REQ-009 | product-form.spec.ts:260 — sale price < MRP valid case | T7 (same) | Test Bug | same |
| — | REQ-009 | product-form.spec.ts:355 — subcategory renders after category chosen | T7 (same) | Test Bug | same |
| TC-008-01 | REQ-008 | products.spec.ts:12 — search filter | T7 (same helper, duplicated in this file) | Test Bug | `tests/specs/products.spec.ts` helper (~line 188) |
| TC-008-02 | REQ-008 | products.spec.ts:42 — Active toggle | T7 (same) | Test Bug | same |
| TC-008-03 | REQ-008 | products.spec.ts:75 — delete via confirm modal | T7 (same) | Test Bug | same |
| TC-008-04 | REQ-008 | products.spec.ts:104 — duplicate action | T7 (same) | Test Bug | same |
| — | REQ-008 | products.spec.ts:153 — status filter | T7 (same) | Test Bug | same |
| TC-011-01 | REQ-011 | inventory.spec.ts:56 — inline stock edit saves on blur | T7 (same helper, duplicated in this file) | Test Bug | `tests/specs/inventory.spec.ts` helper (~line 20) |
| — | REQ-011 | inventory.spec.ts:74 — commits on Enter | T7 (same) | Test Bug | same |
| — | REQ-011 | inventory.spec.ts:87 — cancels on Escape | T7 (same) | Test Bug | same |
| TC-011-04 | REQ-011 | inventory.spec.ts:101 — stock=0 → Out of Stock | T7 (same) | Test Bug | same |
| TC-011-03 | REQ-011 | inventory.spec.ts:120 — negative stock gap (inconclusive) | T7 blocks before reaching the form | Test Bug (blocking unrelated assertion) | same — **rerun after T7 fix to actually evaluate this gap** |
| — | REQ-011 | inventory.spec.ts:142 — non-numeric paste rejected | T1 (`.fill()` on number input) + T7 | Test Bug | use `.pressSequentially()`; also fix T7 helper |
| — | REQ-011 | inventory.spec.ts:156 — no-op blur, no toast | T7 (same) | Test Bug | same |
| — | REQ-011 | inventory.spec.ts:177 — status tabs filter | T7 (same) | Test Bug | same |
| — | REQ-022 | admin-users.spec.ts:8 — table column check | T4: `locator('table').getByText('Admin', {exact:true})` matches the `<th>` header AND every "Admin"-role badge `<span>` | Test Bug | `tests/specs/admin-users.spec.ts:8` — scope to `table.locator('th')` |
| — | REQ-022 | admin-users.spec.ts:152 — malformed email "gap" | S1: backend actually returns `400 "Invalid email"` — audit only checked frontend, missed server-side validation | Spec Mismatch | rewrite test to assert the (correct) rejection instead of "Admin created" |
| TC-019-01 | REQ-019 | banners.spec.ts:16 — create banner | T2: `titleInput` uses `getByText('Title', {exact:true})` but real label is `"Title *"` | Test Bug | `tests/pages/banners.page.ts:52` — match `/Title/` or drop `exact:true` |
| TC-019-03 | REQ-019 | banners.spec.ts:49 — toggle Active on card | T2 (same, via create helper) | Test Bug | same |
| — | REQ-019 | banners.spec.ts:88 — required-field title-without-image | T2 (same) | Test Bug | same |
| — | REQ-019 | banners.spec.ts:110 — non-image URL format gap | T2 (same) | Test Bug | same |
| — | REQ-019 | banners.spec.ts:10 — banner grid shows seeded banner | S2: no banners exist in production (`GET /admin/banners` → `{"data":[]}`) | Spec Mismatch | test data / environment |
| — | REQ-019 | banners.spec.ts:144 — "no date fields" edge case, references seeded expired banner | S2 (same) | Spec Mismatch | test data / environment |
| — | REQ-021 | settings.spec.ts:8 — all 6 tabs switch correctly | T3: tab-button locator for "Notifications" collides with TopBar's notification-bell (same accessible name `"Notifications"`) | Test Bug | `tests/pages/settings.page.ts` tab locator — scope to the tab bar container |
| — | REQ-021 | settings.spec.ts:99 — unsaved edit survives tab navigation | T3 (same) | Test Bug | same |
| — | REQ-021 | settings.spec.ts:113 — save doesn't wipe other tab's draft | T3 (same) | Test Bug | same |
| — | REQ-021 | settings.spec.ts:154 — Email From format gap | Likely T3 (navigation to Notifications tab fails first) — **not independently confirmed, needs its own trace check** | Flaky-Needs-Investigation | `tests/specs/settings.spec.ts:154` |
| TC-021-04 | REQ-021 | settings.spec.ts:169 — COD Limit non-numeric rejection | T1: same `.fill()`-on-number-input Playwright restriction | Test Bug | `tests/specs/settings.spec.ts:169` — use `.pressSequentially()` |
| — | REQ-004 | orders.spec.ts:29 — status tab filtering, "No orders found" never appears | S3: seeded orders cover every status (2 each, 16 total) — no tab is actually empty, so the empty-state text never appears | Spec Mismatch | test assumption wrong — rewrite to filter to a tab and assert only matching rows show, not an empty state |
| — | REQ-005 | order-detail.spec.ts:106 — "Order not found" not-found state | T6: text "Order not found" appears twice (heading + subtitle), `getByText` without disambiguation hits a strict-mode violation | Test Bug | `tests/specs/order-detail.spec.ts:106` — use `.first()` or `getByRole('heading', {name:'Order not found'})` |
| — | REQ-015 | payments.spec.ts:82 — date-range gap test | T5: `.or(table, "No transactions")` matches both because the table's flattened text content also contains that substring | Test Bug | `tests/specs/payments.spec.ts:82` — assert on the table's row count or the dedicated empty-state element only |
| — | REQ-003 | analytics.spec.ts:40 — empty custom range shows empty state | Needs its own trace check — not yet confirmed whether this is real seed-data absence (no orders in that date range) or a timing issue | Flaky-Needs-Investigation | `tests/specs/analytics.spec.ts:40` |
| — | REQ-018 | notifications.spec.ts:132 — past-schedule "gap" never blocked | S1: backend actually returns `400 "scheduledAt must be in the future"` — audit only checked frontend, missed server-side validation. Frontend's catch-block likely shows this as an error toast already (REQ-018's edge case is probably already satisfied end-to-end) | Spec Mismatch | rewrite test to assert the (correct) rejection toast instead of "Notification scheduled" |
| — | REQ-014 | inbox.spec.ts:11 — select conversation, loads history | S2: zero conversations exist in production (`GET /admin/inbox/conversations` → `{"data":[],"meta":{"total":0}}`) | Spec Mismatch | test data / environment |
| — | REQ-014 | inbox.spec.ts:18 — send reply | S2 (same) | Spec Mismatch | test data / environment |
| — | REQ-014 | inbox.spec.ts:30 — Send button disabled when empty | S2 (same — no conversation to select) | Spec Mismatch | test data / environment |
| — | REQ-014 | inbox.spec.ts:38 — status tab filter | S2 (same) | Spec Mismatch | test data / environment |
| — | REQ-014 | inbox.spec.ts:46 — Mark Resolved | S2 (same) | Spec Mismatch | test data / environment |
| — | REQ-014 | inbox.spec.ts:57 — search narrows list | S2 (same) | Spec Mismatch | test data / environment |
| — | REQ-014 | inbox.spec.ts:70 — tab-switch draft persistence | S2 (same) | Spec Mismatch | test data / environment |
| — | REQ-027 | cross-cutting.spec.ts:76 — console error on /customers | **Confirmed real finding, kept as-is** (verified clean test input, genuine 400 from a default API call) | App Bug (separate from A4 — occurs even before any status filter is touched, needs its own trace check to confirm exact request) | `app/(admin)/customers/page.tsx` initial load — needs trace confirmation of which call 400s by default |
| — | REQ-006 | delivery.spec.ts:68 — console error searching bogus AWB | **Confirmed real finding, kept as-is** (verified clean test input, genuine 400 on a free-text search) | App Bug | `app/(admin)/delivery/page.tsx` / backend search endpoint — likely the same lowercase-vs-backend-format mismatch family as A4, needs trace confirmation |

---

## Items NOT to touch (Spec Mismatch — yours to decide)

Per your instructions, I have not touched any "Spec Mismatch" row. These need a decision from you, not a code fix:
1. **Seed data was never imported into production** (zones, banners, reviews/returns context, inbox conversations) — affects banners.spec.ts (2), zones.spec.ts (2), inbox.spec.ts (7). Decision needed: import the seed JSON into this backend, or point tests at a different environment that has it.
2. **orders.spec.ts:29** assumed an empty status tab exists — it doesn't, by design of the current seed data (2 orders per status). Needs a rewritten assertion, not a code fix.
3. **admin-users.spec.ts:152** and **notifications.spec.ts:132** assert gaps that don't actually exist end-to-end (backend validates correctly) — these should be rewritten to assert the correct behavior, which also means my original Phase 1 audit's "confirmed gap" notes for these two were wrong and should be corrected in `traceability.md`/`manual-test-cases.md`.
4. **Production data cleanup**: earlier runs left `TEST_`-prefixed coupons and admin users sitting in the live production database (e.g. `TESTEXP1782581351496`, `TEST_Deactivate_1782584109791`). I have not deleted anything — flagging for your decision per skill.md's confirm-before-destructive-action rule.

## Flaky-Needs-Investigation (not fixed this pass)

- **settings.spec.ts:154** (Email From format gap) — likely collateral from T3 (Notifications-tab navigation failure) but not independently confirmed via its own trace.
- **analytics.spec.ts:40** (empty custom-range state) — could be genuine empty seed data for that date range, or a chart-rendering timing issue; needs its own trace inspection before classifying.

---

Stopping here per your instructions. Reply **"proceed"** to have me fix every App Bug and Test Bug row above (one file at a time, re-running each file after its fix), leave every Spec Mismatch row untouched, and leave the two Flaky rows alone — or tell me to adjust any classification first.
