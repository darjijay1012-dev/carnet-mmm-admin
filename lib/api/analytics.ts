import { useQuery } from "@tanstack/react-query";

import { get, postDownload } from "./client";

/**
 * Backend reality — analytics routes are NOT named after the guide.
 * They live at:
 *   GET  /v1/admin/analytics/kpis
 *   GET  /v1/admin/analytics/daily-revenue
 *   GET  /v1/admin/analytics/top-products
 *   GET  /v1/admin/analytics/customer-acquisition
 *   POST /v1/admin/analytics/export   (POST not GET)
 *
 * The Recharts pages must always read from these — never hardcoded arrays.
 */

export type AnalyticsRange = "7d" | "30d" | "90d" | "ytd" | "custom";

interface RangeArgs {
  range?: AnalyticsRange;
  from?: string;
  to?: string;
}

function rangeParams(args: RangeArgs | undefined): Record<string, string> {
  if (!args) return {};
  const params: Record<string, string> = {};
  if (args.range) params.range = args.range;
  if (args.from) params.from = args.from;
  if (args.to) params.to = args.to;
  return params;
}

export interface AnalyticsKpis {
  totalRevenue: number;
  ordersCount: number;
  averageOrderValue: number;
  customersAcquired: number;
  refundedAmount: number;
  conversionRate: number;
  revenueDelta?: number;
  ordersDelta?: number;
  aovDelta?: number;
  customersDelta?: number;
}

export function useAnalyticsKpis(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "kpis", args],
    queryFn: () =>
      get<AnalyticsKpis>("/admin/analytics/kpis", { params: rangeParams(args) }),
    refetchInterval: 60_000,
  });
}

export interface DailyRevenuePoint {
  date: string;
  revenue: number;
  orders: number;
  previousRevenue?: number;
}

export function useDailyRevenue(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "daily-revenue", args],
    queryFn: () =>
      get<DailyRevenuePoint[]>("/admin/analytics/daily-revenue", {
        params: rangeParams(args),
      }),
  });
}

export interface TopProductRow {
  productId: string;
  name: string;
  brand?: string;
  category?: string;
  unitsSold: number;
  revenue: number;
  imageUrl?: string | null;
}

export function useTopProducts(args?: RangeArgs & { limit?: number }) {
  return useQuery({
    queryKey: ["analytics", "top-products", args],
    queryFn: () =>
      get<TopProductRow[]>("/admin/analytics/top-products", {
        params: {
          ...rangeParams(args),
          ...(args?.limit ? { limit: String(args.limit) } : {}),
        },
      }),
  });
}

export interface CustomerAcquisitionPoint {
  date: string;
  newCustomers: number;
  returningCustomers: number;
}

export function useCustomerAcquisition(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "customer-acquisition", args],
    queryFn: () =>
      get<CustomerAcquisitionPoint[]>(
        "/admin/analytics/customer-acquisition",
        { params: rangeParams(args) },
      ),
  });
}

export interface CategoryShareRow {
  category: string;
  revenue: number;
  share?: number;
  orders?: number;
}

/**
 * Backend route is `/admin/analytics/category-revenue`, which returns
 * `{ name, revenue }[]`. We map `name` -> `category` to keep the existing
 * consumer shape.
 */
export function useCategoryShare(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "category-revenue", args],
    queryFn: async () => {
      const rows = await get<{ name: string; revenue: number }[]>(
        "/admin/analytics/category-revenue",
        { params: rangeParams(args) },
      );
      return rows.map<CategoryShareRow>((r) => ({
        category: r.name,
        revenue: r.revenue,
      }));
    },
  });
}

export interface PaymentSplitPoint {
  month: string;
  prepaid: number;
  cod: number;
}

export function usePaymentSplit(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "prepaid-vs-cod", args],
    queryFn: () =>
      get<PaymentSplitPoint[]>("/admin/analytics/prepaid-vs-cod", {
        params: rangeParams(args),
      }),
  });
}

/**
 * CSV export. Backend (POST /admin/analytics/export) streams a real CSV that
 * Excel/Sheets open natively. We download it with a `.csv` extension — naming
 * it `.xlsx` previously made Excel reject it as an "unsupported file type".
 */
export async function exportAnalytics(args: RangeArgs) {
  const filename = `carnet-analytics-${args.range ?? "custom"}-${Date.now()}.csv`;
  await postDownload("/admin/analytics/export", args, filename);
}
