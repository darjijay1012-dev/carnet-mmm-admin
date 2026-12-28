export function formatDate(date: Date | string | null | undefined): string {
  // Nullable by design: timeline steps not yet reached have `at: null`, and
  // fields like lastOrderDate can be null for customers with no orders.
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * The first (or last) instant of a local calendar day, as an ISO timestamp.
 * Date inputs give "yyyy-mm-dd"; sent as-is the server reads that as midnight
 * UTC, so a "to" date would leave out the very day it names.
 */
export function localDayBound(day: string | null | undefined, end: boolean): string | undefined {
  if (!day) return undefined;
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  const date = end ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}
