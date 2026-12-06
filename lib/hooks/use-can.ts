"use client";

import { useCallback, useMemo } from "react";

import { AdminUser, useAdminMe } from "@/lib/api/auth";

export const SUPER_ADMIN_ROLE = "Super Admin";

/** Sentinel for pages gated by role rather than a permission key. */
export const SUPER_ADMIN_ONLY = "super-admin" as const;

export type RouteRequirement = string | typeof SUPER_ADMIN_ONLY;

/**
 * Mirrors the backend `hasPermission` (admin.permissions.js) exactly:
 * `*`, the exact key, or `<scope>:*` grants the permission.
 */
export function hasPermission(granted: readonly string[], need: string): boolean {
  if (granted.includes("*") || granted.includes(need)) return true;
  const [scope] = need.split(":");
  return granted.includes(`${scope}:*`);
}

export function adminCan(
  me: Pick<AdminUser, "role" | "permissions"> | null | undefined,
  need: RouteRequirement,
): boolean {
  if (!me) return false;
  const isSuper = me.role === SUPER_ADMIN_ROLE;
  if (need === SUPER_ADMIN_ONLY) return isSuper;
  if (isSuper) return true;
  return hasPermission(me.permissions ?? [], need);
}

export interface RouteAccess {
  /** Path prefix under app/(admin). Matches itself and any sub-path. */
  path: string;
  /** Human label for the no-access screen. */
  label: string;
  requires: RouteRequirement;
}

/**
 * Required access per admin page. Order matters for `firstAccessiblePath`:
 * it is the order an admin without dashboard access gets routed through.
 */
export const ROUTE_ACCESS: readonly RouteAccess[] = [
  { path: "/dashboard", label: "Dashboard", requires: "dashboard:read" },
  { path: "/orders", label: "Orders", requires: "orders:read" },
  { path: "/bulk-orders", label: "Bulk Orders", requires: "orders:read" },
  { path: "/delivery", label: "Delivery Tracking", requires: "delivery:read" },
  { path: "/returns", label: "Returns & Refunds", requires: "returns:read" },
  { path: "/products", label: "Products", requires: "products:read" },
  { path: "/categories", label: "Categories", requires: "categories:read" },
  { path: "/inventory", label: "Inventory", requires: "inventory:read" },
  { path: "/customers", label: "Customers", requires: "customers:read" },
  { path: "/reviews", label: "Feedback & Reviews", requires: "reviews:read" },
  { path: "/inbox", label: "Inbox & Queries", requires: "inbox:read" },
  { path: "/analytics", label: "Analytics", requires: "analytics:read" },
  { path: "/payments", label: "Payments", requires: "payments:read" },
  { path: "/cod", label: "COD Management", requires: "cod:read" },
  { path: "/coupons", label: "Coupons", requires: "coupons:read" },
  { path: "/notifications", label: "Push Notifications", requires: "notifications:read" },
  { path: "/banners", label: "Banners & Offers", requires: "banners:read" },
  { path: "/zones", label: "Delivery Zones", requires: "zones:read" },
  { path: "/settings", label: "Store Settings", requires: "settings:read" },
  { path: "/automation", label: "Automation", requires: SUPER_ADMIN_ONLY },
  { path: "/admin-users", label: "Admin Users", requires: SUPER_ADMIN_ONLY },
];

export function routeAccessFor(pathname: string): RouteAccess | null {
  return (
    ROUTE_ACCESS.find(
      (r) => pathname === r.path || pathname.startsWith(`${r.path}/`),
    ) ?? null
  );
}

/** Where to land an admin after login / when they can't see the dashboard. */
export function firstAccessiblePath(
  me: Pick<AdminUser, "role" | "permissions"> | null | undefined,
): string | null {
  return ROUTE_ACCESS.find((r) => adminCan(me, r.requires))?.path ?? null;
}

export function useCan() {
  const meQuery = useAdminMe();
  const me = meQuery.data;
  const isSuperAdmin = me?.role === SUPER_ADMIN_ROLE;

  const can = useCallback((need: RouteRequirement) => adminCan(me, need), [me]);

  return useMemo(
    () => ({
      can,
      isSuperAdmin,
      me,
      /** True until /admin/auth/me has resolved (or failed) once. */
      isLoading: meQuery.isLoading,
      isError: meQuery.isError,
    }),
    [can, isSuperAdmin, me, meQuery.isLoading, meQuery.isError],
  );
}
