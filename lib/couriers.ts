/**
 * Must stay in sync with `COURIERS` in the backend's src/services/couriers.js —
 * the API rejects any key not in that registry. The customer-facing tracking
 * link is built from this value, so picking the wrong one sends them to a page
 * that has never heard of their AWB.
 */
export const COURIER_OPTIONS = [
  { value: "shree_maruti", label: "Shree Maruti Courier" },
  { value: "shiprocket", label: "Shiprocket" },
  { value: "delhivery", label: "Delhivery" },
  { value: "bluedart", label: "Blue Dart" },
  { value: "dtdc", label: "DTDC" },
  { value: "india_post", label: "India Post" },
  { value: "other", label: "Other" },
] as const;
