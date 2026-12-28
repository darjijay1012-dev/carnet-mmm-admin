export function formatINR(amount: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(amount);
}

/** For the side of a chart: ₹0, ₹500, ₹1.5k, ₹20k, ₹2.4L. */
export function shortINR(amount: number): string {
  const short = (n: number) => String(Math.round(n * 10) / 10);
  if (amount >= 100_000) return `₹${short(amount / 100_000)}L`;
  if (amount >= 1000) return `₹${short(amount / 1000)}k`;
  return `₹${Math.round(amount)}`;
}
