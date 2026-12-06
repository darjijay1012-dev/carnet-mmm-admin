"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag, IndianRupee, Truck, AlertTriangle, Eye,
  Plus, Tag, Bell, Ticket, BarChart3, Package,
} from "lucide-react";

import { KpiCard } from "@/components/shared/kpi-card";
import { SectionHeader } from "@/components/shared/section-header";
import { StatusChip } from "@/components/shared/status-chip";
import { orderStatusLabel } from "@/lib/utils/order-status";
import { EmptyState } from "@/components/shared/empty-state";
import { RevenueLineChart } from "@/components/charts/revenue-line-chart";
import { CategoryDonutChart } from "@/components/charts/category-donut-chart";
import {
  AnalyticsRange,
  useDailyRevenue,
  useTopProducts,
} from "@/lib/api/analytics";
import { useDashboardCategoryOrders, useDashboardSummary } from "@/lib/api/dashboard";
import { useAdminOrders } from "@/lib/api/orders";
import { formatINR } from "@/lib/utils/currency";

const DONUT_COLORS = [
  "#1C2951", "#E8A020", "#2D4070", "#C47E10",
  "#7B2FBE", "#2D9B4E", "#9298A8", "#E63946",
];

const PERIODS: { key: "7D" | "30D" | "90D"; range: AnalyticsRange }[] = [
  { key: "7D", range: "7d" },
  { key: "30D", range: "30d" },
  { key: "90D", range: "90d" },
];

export default function DashboardPage() {
  const router = useRouter();
  const [period, setPeriod] = useState<"7D" | "30D" | "90D">("7D");
  const range = PERIODS.find((p) => p.key === period)!.range;

  const summary = useDashboardSummary();
  const dailyRevenue = useDailyRevenue({ range });
  const categoryOrders = useDashboardCategoryOrders();
  const topProducts = useTopProducts({ range, limit: 5 });
  const recentOrders = useAdminOrders({ limit: 5, sort: "-date" });

  const chartData =
    dailyRevenue.data?.map((d) => ({
      date: d.date,
      revenue: d.revenue,
      current: d.revenue,
      previous: d.previousRevenue,
    })) ?? [];

  const donutData =
    categoryOrders.data?.map((d, i) => ({
      name: d.name,
      value: d.value,
      revenue: d.revenue,
      color: DONUT_COLORS[i % DONUT_COLORS.length],
    })) ?? [];
  const donutTotal = donutData.reduce((s, d) => s + d.value, 0);

  const revenueDelta = summary.data?.deltas?.revenue ?? 0;
  const ordersDelta = summary.data?.deltas?.orders ?? 0;

  return (
    <div>
      <div className="grid grid-cols-4 gap-4 mb-5">
        <KpiCard
          label="Orders Today"
          value={summary.isLoading ? "…" : String(summary.data?.todayOrders ?? 0)}
          trend={`${ordersDelta >= 0 ? "↑" : "↓"} ${Math.abs(ordersDelta).toFixed(1)}% vs yesterday`}
          trendType={ordersDelta >= 0 ? "up" : "down"}
          icon={ShoppingBag}
        />
        <KpiCard
          label="Today's Revenue"
          value={summary.isLoading ? "…" : formatINR(summary.data?.todayRevenue ?? 0)}
          trend={`${revenueDelta >= 0 ? "↑" : "↓"} ${Math.abs(revenueDelta).toFixed(1)}% vs yesterday`}
          trendType={revenueDelta >= 0 ? "up" : "down"}
          icon={IndianRupee}
        />
        <KpiCard
          label="Pending Deliveries"
          value={summary.isLoading ? "…" : String(summary.data?.pendingOrders ?? 0)}
          trend="Awaiting dispatch"
          trendType="warning"
          icon={Truck}
        />
        <KpiCard
          label="Low Stock Alerts"
          value={summary.isLoading ? "…" : String(summary.data?.lowStockCount ?? 0)}
          trend="View products →"
          trendType="link"
          icon={AlertTriangle}
          iconColor="#E63946"
          onClick={() => router.push(`/inventory?status=${encodeURIComponent("Low Stock")}`)}
        />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="col-span-2 bg-surface rounded-card shadow-card p-5">
          <SectionHeader
            title="Revenue Overview"
            action={
              <div className="flex gap-1">
                {PERIODS.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => setPeriod(p.key)}
                    className={`px-3 py-1 text-xs font-medium rounded-pill transition-colors ${
                      period === p.key
                        ? "bg-accent text-text-primary"
                        : "bg-surface-variant text-text-secondary hover:bg-accent/10"
                    }`}
                  >
                    {p.key}
                  </button>
                ))}
              </div>
            }
          />
          {dailyRevenue.isLoading ? (
            <div className="h-[220px] flex items-center justify-center text-text-tertiary text-sm">
              Loading chart…
            </div>
          ) : dailyRevenue.isError ? (
            <EmptyState title="Failed to load revenue" description={(dailyRevenue.error as Error).message} />
          ) : chartData.length === 0 ? (
            <EmptyState title="No revenue data yet" description="As orders come in this chart will fill out." />
          ) : (
            <RevenueLineChart data={chartData} height={220} showComparison />
          )}
        </div>

        <div className="bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Orders by Category" />
          {categoryOrders.isLoading ? (
            <div className="h-[220px] flex items-center justify-center text-text-tertiary text-sm">
              Loading…
            </div>
          ) : donutData.length === 0 ? (
            <EmptyState title="No category data" />
          ) : (
            <CategoryDonutChart data={donutData} total={donutTotal} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-surface rounded-card shadow-card p-5">
          <SectionHeader
            title="Recent Orders"
            action={
              <Link href="/orders" className="text-accent text-sm font-medium hover:text-accent-dark transition-colors">
                View All →
              </Link>
            }
          />
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-variant">
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9 first:rounded-tl-lg">Order ID</th>
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Customer</th>
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Amount</th>
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Status</th>
                  <th className="px-3 h-9 last:rounded-tr-lg"></th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.isLoading ? (
                  <tr><td colSpan={5} className="px-3 py-8 text-center text-text-tertiary text-sm">Loading…</td></tr>
                ) : (recentOrders.data?.data ?? []).length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-8 text-center"><EmptyState title="No orders yet" /></td></tr>
                ) : (
                  (recentOrders.data?.data ?? []).map((order) => (
                    <tr key={order.id} className="border-b border-divider h-[52px] hover:bg-surface-variant/30 transition-colors">
                      <td className="px-3 text-sm font-medium text-primary">{order.id}</td>
                      <td className="px-3 text-sm text-text-primary">{order.customer}</td>
                      <td className="px-3 text-sm font-semibold text-text-primary">{formatINR(order.total)}</td>
                      <td className="px-3"><StatusChip status={orderStatusLabel(order)} /></td>
                      <td className="px-3">
                        <Link href={`/orders/${order.id}`}>
                          <button className="text-text-tertiary hover:text-text-primary transition-colors p-1 rounded-lg hover:bg-surface-variant">
                            <Eye className="w-4 h-4" />
                          </button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Top Selling This Week" />
          <div className="space-y-4">
            {topProducts.isLoading ? (
              <div className="py-8 text-center text-text-tertiary text-sm">Loading…</div>
            ) : (topProducts.data ?? []).length === 0 ? (
              <EmptyState title="No sales yet" />
            ) : (
              (() => {
                const items = topProducts.data ?? [];
                const maxRevenue = items[0]?.revenue || 1;
                const rankColors = ["#E8A020", "#9298A8", "#C47E10"];
                return items.map((p, i) => (
                  <div key={p.productId} className="flex items-center gap-3">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{
                        backgroundColor: i < 3 ? rankColors[i] + "25" : "#EEEDF0",
                        color: i < 3 ? rankColors[i] : "#9298A8",
                      }}
                    >
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-text-primary text-sm font-medium truncate">{p.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 h-1.5 bg-surface-variant rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${(p.revenue / maxRevenue) * 100}%` }}
                          />
                        </div>
                        <span className="text-text-tertiary text-xs flex-shrink-0">
                          {p.unitsSold} units
                        </span>
                      </div>
                    </div>
                    <span className="text-text-primary font-semibold text-sm flex-shrink-0">
                      {formatINR(p.revenue)}
                    </span>
                  </div>
                ));
              })()
            )}
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-card shadow-card p-5">
        <SectionHeader title="Quick Actions" />
        <div className="grid grid-cols-6 gap-3">
          {[
            { icon: Plus, label: "Add Product", href: "/products/new" },
            { icon: Tag, label: "Add Category", href: "/categories" },
            { icon: Package, label: "Process Orders", href: "/orders" },
            { icon: Bell, label: "Send Notification", href: "/notifications" },
            { icon: Ticket, label: "Create Coupon", href: "/coupons" },
            { icon: BarChart3, label: "Export Report", href: "/analytics" },
          ].map(({ icon: Icon, label, href }) => (
            <Link key={label} href={href}>
              <div className="flex flex-col items-center gap-2 p-4 rounded-card border border-divider hover:border-accent hover:bg-accent/5 transition-all cursor-pointer group">
                <Icon className="w-5 h-5 text-text-secondary group-hover:text-accent transition-colors" />
                <span className="text-text-secondary text-xs font-medium text-center group-hover:text-accent transition-colors leading-tight">{label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
