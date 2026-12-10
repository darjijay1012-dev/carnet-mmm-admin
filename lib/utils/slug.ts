/**
 * URL slug from a display name — same rules as the backend (src/utils/slug.js),
 * so the preview the admin sees is the slug that gets saved.
 *   "School Stationery & Art" → "school-stationery-and-art"
 */
export function slugify(input: string): string {
  return String(input ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/**
 * Slug to send for a record the admin didn't type a slug for. Older backend
 * builds require one, so it is always sent; `attempt` > 1 appends "-2", "-3"…
 * after a slug clash. Names with no Latin letters fall back to `fallback`.
 */
export function autoSlug(name: string, attempt = 1, fallback = "item"): string {
  const base = slugify(name) || `${fallback}-${Date.now().toString(36).slice(-6)}`;
  return attempt > 1 ? `${base}-${attempt}` : base;
}
