/**
 * Status filter values, translated from the UI's vocabulary to the API's.
 *
 * The admin list endpoints validate `status` against Title Case Zod enums
 * ("All", "Active", "Out for Delivery", …) while the pages keep their filter
 * state in lowercase. Sending the lowercase value fails the schema, the request
 * comes back 400, and the table renders as if there were simply no rows — which
 * is how Customer List showed "0 customers" while 22 existed, and why every
 * status tab on Orders, COD, Delivery and Payments silently emptied the table.
 *
 * Endpoints affected (verified against production):
 *   400 on lowercase: /admin/customers /admin/reviews /admin/orders
 *                     /admin/cod/orders /admin/delivery/orders /admin/payments
 *   accepts lowercase: /admin/returns (free string), /admin/inbox/conversations
 *
 * Call this at the API boundary, not in component state, so the pages keep
 * working in their own vocabulary.
 */

/** Words the API keeps lowercase inside a multi-word status. */
const MINOR_WORDS = new Set(["of", "for", "and", "the", "to", "in", "on"]);

/**
 * Title-cases a status for the API: "all" → "All",
 * "out for delivery" → "Out for Delivery", "out_of_stock" → "Out of Stock".
 *
 * Already-correct values pass through unchanged, so it is safe to apply to a
 * page that is already sending Title Case (Delivery does).
 */
export function toApiStatus<T extends string>(
  value: T | null | undefined,
): string | undefined {
  if (value === null || value === undefined) return undefined;
  const raw = String(value).trim();
  if (!raw) return undefined;

  return raw
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .map((word, i) => {
      const lower = word.toLowerCase();
      // The first word is always capitalised, even if it is a minor word.
      if (i > 0 && MINOR_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

/**
 * Same, but drops values the API has no enum member for, so an unsupported
 * filter means "no filter" instead of a 400. `unsupported` is the set of UI
 * values with no server-side equivalent.
 */
export function toApiStatusOrDrop<T extends string>(
  value: T | null | undefined,
  unsupported: readonly string[],
): string | undefined {
  if (value === null || value === undefined) return undefined;
  if (unsupported.includes(String(value).toLowerCase())) return undefined;
  return toApiStatus(value);
}
