import type { AdminRole, PermissionGroup } from "@/lib/api/admin-users";

export const ROLE_STYLE: Record<AdminRole, { bg: string; text: string }> = {
  "Super Admin": { bg: "#1C2951", text: "#FFFFFF" },
  Admin: { bg: "#EBF0FF", text: "#1C2951" },
  "Order Manager": { bg: "#E8F5EE", text: "#2D9B4E" },
  "Catalogue Manager": { bg: "#F3E8FF", text: "#7C3AED" },
  Support: { bg: "#E0F2FE", text: "#0369A1" },
  "Delivery Agent": { bg: "#FFF3D6", text: "#C47E10" },
};

export const roleStyle = (role: string) =>
  ROLE_STYLE[role as AdminRole] ?? ROLE_STYLE.Admin;

/** Every permission key the catalog offers. */
export function allCatalogKeys(catalog: PermissionGroup[]): string[] {
  return catalog.flatMap((g) => g.items.map((i) => i.key));
}

/**
 * Turn a granted list (which may contain `*` or `scope:*`) into the concrete
 * catalog keys it covers, so it can drive the checkbox tree.
 */
export function expandPermissions(
  granted: string[],
  catalog: PermissionGroup[],
): Set<string> {
  const out = new Set<string>();
  const all = granted.includes("*");
  for (const g of catalog) {
    const scopeAll = all || granted.includes(`${g.scope}:*`);
    for (const item of g.items) {
      if (scopeAll || granted.includes(item.key)) out.add(item.key);
    }
  }
  return out;
}

export function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const k of a) if (!b.has(k)) return false;
  return true;
}
