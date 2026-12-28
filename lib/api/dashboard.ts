import { useQuery } from "@tanstack/react-query";

import { get } from "./client";

/**
 * Dashboard KPIs. The backend exposes these under `/admin/dashboard/*`
 * (see backend modules/admin/dashboard/dashboard.routes.js):
 *   GET /admin/dashboard/stats
 *   GET /admin/dashboard/revenue-chart
 *   GET /admin/dashboard/category-orders
 *   GET /admin/dashboard/recent-orders
 *   GET /admin/dashboard/top-products
 *
 * The earlier `/summary` and `/activity` URLs did not exist on the backend
 * (404). They are corrected below to `/stats` and `/recent-orders`.
 */

/** Raw shape returned by GET /admin/dashboard/stats. */
interface DashboardStatsRaw {
  todayOrders: number;
  todayRevenue: number;
  pendingDeliveries: number;
  lowStockAlerts: number;
  trends?: {
    orders?: string;
    revenue?: string;
    /** Newer builds: "+12% vs yesterday". */
    revenuePct?: string;
    deliveries?: string;
  };
}

/** Shape consumed by the dashboard page KPI cards. */
export interface DashboardSummary {
  todayRevenue: number;
  todayOrders: number;
  pendingOrders: number;
  lowStockCount: number;
  deltas?: {
    revenue?: number;
    orders?: number;
  };
}

/** Extract the leading signed number from a trend string like "+5% vs yesterday". */
function parsePct(s?: string): number | undefined {
  if (!s) return undefined;
  const m = s.match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ["dashboard", "summary"],
    queryFn: async (): Promise<DashboardSummary> => {
      const stats = await get<DashboardStatsRaw>("/admin/dashboard/stats");
      return {
        todayRevenue: stats.todayRevenue ?? 0,
        todayOrders: stats.todayOrders ?? 0,
        pendingOrders: stats.pendingDeliveries ?? 0,
        lowStockCount: stats.lowStockAlerts ?? 0,
        // `trends.revenue` is a rupee delta; the % is `trends.revenuePct`
        // (newer builds). Without it the revenue card shows no trend.
        deltas: {
          orders: parsePct(stats.trends?.orders),
          revenue: parsePct(stats.trends?.revenuePct),
        },
      };
    },
    refetchInterval: 60_000,
  });
}

export interface DashboardCategoryOrders {
  name: string;
  value: number;
  revenue: number;
  color?: string;
}

export type DashboardPeriod = "7D" | "30D" | "90D";

export interface DashboardRevenuePoint {
  date: string;
  revenue: number;
}

/** GET /admin/dashboard/revenue-chart — needs only dashboard:read. */
export function useDashboardRevenue(period: DashboardPeriod) {
  return useQuery({
    queryKey: ["dashboard", "revenue-chart", period],
    queryFn: () =>
      get<DashboardRevenuePoint[]>("/admin/dashboard/revenue-chart", { params: { period } }),
    refetchInterval: 60_000,
  });
}

export interface DashboardTopProduct {
  rank: number;
  productId?: string;
  name: string;
  unitsSold: number;
  revenue: number;
  imageUrl?: string | null;
}

/** GET /admin/dashboard/top-products — last 7 days, by revenue. */
export function useDashboardTopProducts(limit = 5) {
  return useQuery({
    queryKey: ["dashboard", "top-products", limit],
    queryFn: () =>
      get<DashboardTopProduct[]>("/admin/dashboard/top-products", { params: { limit } }),
    refetchInterval: 60_000,
  });
}

/** Orders-by-category breakdown for the dashboard donut. */
export function useDashboardCategoryOrders() {
  return useQuery({
    queryKey: ["dashboard", "category-orders"],
    queryFn: () => get<DashboardCategoryOrders[]>("/admin/dashboard/category-orders"),
    refetchInterval: 60_000,
  });
}

export interface DashboardRecentOrder {
  /** Order number, e.g. "CMM-1042" (also opens /orders/:id). */
  id: string;
  internalId?: string;
  paymentStatus?: string | null;
  customer: string;
  customerPhone: string;
  city: string;
  total: number;
  paymentMethod: string;
  status: string;
  date: string;
  itemCount: number;
}

/** Recent orders feed (was the non-existent `/activity` route). */
export function useDashboardActivity(limit = 8) {
  return useQuery({
    queryKey: ["dashboard", "activity", limit],
    queryFn: () =>
      get<DashboardRecentOrder[]>("/admin/dashboard/recent-orders", {
        params: { limit },
      }),
    refetchInterval: 60_000,
  });
}
