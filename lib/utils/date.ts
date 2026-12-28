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

/** "Today, 6:13 pm", "Yesterday, 4:00 pm", "26 Dec, 3:15 pm": when it happened, as people say it. */
export function formatWhen(date: string | null | undefined, now: Date = new Date()): string {
  if (!date) return "—";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const daysAgo = Math.round((day(now) - day(d)) / 86_400_000);
  if (daysAgo === 0) return `Today, ${time}`;
  if (daysAgo === 1) return `Yesterday, ${time}`;
  const label = d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
  return `${label}, ${time}`;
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
