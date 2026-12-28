"use client";

import { useAdminCategories } from "@/lib/api/categories";

/** Pages of the app a banner can open. The addresses are the app's own. */
const OPENS = [
  { v: "/offers", label: "Offers" },
  { v: "/products", label: "All products" },
];

/** The same address the app's own category page uses. */
const categoryLink = (c: { id: string; name: string }) => `/products?category=${c.id}&title=${encodeURIComponent(c.name)}`;

/** "What opens when they tap it?" */
export function OpensSelect({ id, value, onChange, nothing, className }: { id: string; value: string; onChange: (v: string) => void; nothing?: string; className?: string }) {
  const categories = useAdminCategories();
  const list = [...(nothing ? [{ v: "", label: nothing }] : []), ...OPENS, ...(categories.data ?? []).map((c) => ({ v: categoryLink(c), label: c.name }))];
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      {list.map((o) => (
        <option key={o.v} value={o.v}>
          {o.label}
        </option>
      ))}
      {/* Set some other way: keep it unless they choose another. */}
      {!list.some((o) => o.v === value) && <option value={value}>As it is now ({value})</option>}
    </select>
  );
}

/** ISO timestamp → the local YYYY-MM-DD a date input shows. */
export function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * A date input's day as a timestamp in the admin's own time zone: the start of
 * the day for "Starts on", the end of it for "Ends on". `new Date("YYYY-MM-DD")`
 * is midnight UTC, so banners used to switch at 05:30 IST.
 */
export const startOfDay = (day: string) => new Date(`${day}T00:00:00`).toISOString();
export const endOfDay = (day: string) => new Date(`${day}T23:59:59.999`).toISOString();
