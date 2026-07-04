# Admin Site Changelog — 2026-07-04

Carnet admin (`huseni_hub_admin`). Next.js 16 + React 19 + TanStack Query +
Axios.

## Code changes: none this round

The admin push-notification UI (`app/(admin)/notifications/page.tsx` +
`lib/api/notifications.ts`) was already complete and correct:

- Compose form: title, body, image URL, deep link, audience
  (All / By city / Inactive 30+ days / Single user), Send now or Schedule.
- Calls `POST /admin/notifications/send`, `/schedule`, `GET /audience-count`,
  `/history`, `/:id/stats`, `DELETE /:id`.
- Separate admin **bell feed** (`/feed*`) for low-stock/order/return alerts.

No changes were required here to fix the reported issues.

## What changed underneath (backend) that affects this UI

Previously, a broadcast only sent FCM device push. If FCM wasn't configured, the
"delivered" count was 0 and **nothing reached the app**.

As of the backend change dated 2026-07-04, every broadcast (immediate and
scheduled) is **also mirrored into each targeted user's in-app notification
feed**. So a "Send now" from this screen now reliably shows up in the mobile
app's notification bell, even before Firebase/FCM is configured.

- `deliveredCount` / delivery-rate stats still reflect **FCM** delivery only
  (0 until FCM is set up — see `huseni_hub/PUSH_SETUP.md`). This is honest: the
  number is device-push delivery, not in-app reach.
- Audience targeting, scheduling, and history behave exactly as before.

## No behavioural change to verify beyond

1. Notifications → compose → **Send now** (target All) returns success.
2. Confirm it appears in the mobile app's bell (in-app feed).
3. Once `FCM_SERVICE_ACCOUNT_JSON` is set on the backend, `deliveredCount` and
   the stats panel start reflecting real device deliveries.

## Deferred on request (unchanged)

- Twilio SMS and Shiprocket integrations — left pending.
