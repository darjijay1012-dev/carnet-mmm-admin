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
