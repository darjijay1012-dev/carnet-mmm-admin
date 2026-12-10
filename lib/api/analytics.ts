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

/** "7d" → "7D": the older backend reads only `period`, the newer one `range`/`from`/`to`. */
const PERIOD_FOR_RANGE: Partial<Record<AnalyticsRange, string>> = { "7d": "7D", "30d": "30D", "90d": "90D" };

function rangeParams(args: RangeArgs | undefined): Record<string, string> {
  if (!args) return {};
  const params: Record<string, string> = {};
  if (args.range) params.range = args.range;
  const period = args.range ? PERIOD_FOR_RANGE[args.range] : undefined;
  if (period) params.period = period;
  if (args.from) params.from = args.from;
  if (args.to) params.to = args.to;
  return params;
}

/** "+12%" / "-3.5% vs yesterday" → 12 / -3.5; numbers pass through. */
export function parseTrend(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v !== "string") return undefined;
  const m = v.match(/[-+]?\d+(\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

export interface AnalyticsKpis {
  totalRevenue: number;
  ordersCount: number;
  averageOrderValue: number;
  /** New sign-ups in the range; undefined when the server doesn't report it. */
  customersAcquired?: number;
  /** % of ordering customers who ordered more than once in the range. */
  returningCustomers?: number;
  revenueDelta?: number;
  ordersDelta?: number;
  aovDelta?: number;
  customersDelta?: number;
}

/** analytics.service.js `kpis`: older builds name the fields differently. */
interface RawKpis {
  totalRevenue?: number;
  totalOrders?: number;
  ordersCount?: number;
  avgOrderValue?: number;
  averageOrderValue?: number;
  customersAcquired?: number;
  returningCustomers?: number;
  revenueDelta?: number;
  ordersDelta?: number;
  aovDelta?: number;
  customersDelta?: number;
  trends?: { revenue?: string; orders?: string; aov?: string };
}

export function useAnalyticsKpis(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "kpis", args],
    queryFn: async (): Promise<AnalyticsKpis> => {
      const k = await get<RawKpis>("/admin/analytics/kpis", {
        params: { ...rangeParams(args), compare: "true" },
      });
      return {
        totalRevenue: Number(k.totalRevenue ?? 0),
        ordersCount: Number(k.ordersCount ?? k.totalOrders ?? 0),
        averageOrderValue: Number(k.averageOrderValue ?? k.avgOrderValue ?? 0),
        customersAcquired: k.customersAcquired,
        returningCustomers: k.returningCustomers,
        revenueDelta: k.revenueDelta ?? parseTrend(k.trends?.revenue),
        ordersDelta: k.ordersDelta ?? parseTrend(k.trends?.orders),
        aovDelta: k.aovDelta ?? parseTrend(k.trends?.aov),
        customersDelta: k.customersDelta,
      };
    },
    refetchInterval: 60_000,
  });
}

export interface DailyRevenuePoint {
  date: string;
  revenue: number;
  orders: number;
  previousRevenue?: number;
}

/** Older builds return `{ date, current, previous }`; newer ones add the names below. */
interface RawDailyPoint {
  date: string;
  current?: number;
  previous?: number;
  revenue?: number;
  orders?: number;
  previousRevenue?: number;
}

export function useDailyRevenue(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "daily-revenue", args],
    queryFn: async () => {
      const rows = await get<RawDailyPoint[]>("/admin/analytics/daily-revenue", {
        params: { ...rangeParams(args), compare: "true" },
      });
      return (rows ?? []).map<DailyRevenuePoint>((r) => ({
        date: r.date,
        revenue: Number(r.revenue ?? r.current ?? 0),
        orders: Number(r.orders ?? 0),
        previousRevenue: r.previousRevenue ?? r.previous,
      }));
    },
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

export interface CustomerSplitRow {
  name: "New" | "Returning" | string;
  /** Share of ordering customers, %. */
  value: number;
  revenue: number;
  /** Customer count; absent on older builds. */
  count?: number;
}

/** New vs returning customers who ordered in the range. */
export function useNewVsReturning(args?: RangeArgs) {
  return useQuery({
    queryKey: ["analytics", "new-vs-returning", args],
    queryFn: () =>
      get<CustomerSplitRow[]>("/admin/analytics/new-vs-returning", { params: rangeParams(args) }),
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
  await postDownload("/admin/analytics/export", rangeParams(args), filename);
}
