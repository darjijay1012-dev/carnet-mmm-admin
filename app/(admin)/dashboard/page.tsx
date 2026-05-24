"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag, IndianRupee, Truck, AlertTriangle, Eye, Plus, Tag, Bell, Ticket, BarChart3, Package } from "lucide-react";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionHeader } from "@/components/shared/section-header";
import { StatusChip } from "@/components/shared/status-chip";
import { RevenueLineChart } from "@/components/charts/revenue-line-chart";
import { CategoryDonutChart } from "@/components/charts/category-donut-chart";
import { formatINR } from "@/lib/utils/currency";
import { dashboardStats, recentOrders, topProducts, revenueChartData, categoryOrderData } from "@/lib/mock/dashboard-stats";

export default function DashboardPage() {
  const [period, setPeriod] = useState<"7D" | "30D" | "90D">("7D");

  const totalCategoryOrders = categoryOrderData.reduce((s, d) => s + d.value, 0);
  const chartData = revenueChartData[period];

  return (
    <div>
      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        <KpiCard
          label="Orders Today"
          value={String(dashboardStats.todayOrders)}
          trend={`↑ ${dashboardStats.trends.orders}`}
          trendType="up"
          icon={ShoppingBag}
        />
        <KpiCard
          label="Today's Revenue"
          value={formatINR(dashboardStats.todayRevenue)}
          trend={`↑ ${dashboardStats.trends.revenue}`}
          trendType="up"
          icon={IndianRupee}
        />
        <KpiCard
          label="Pending Deliveries"
          value={String(dashboardStats.pendingDeliveries)}
          trend={dashboardStats.trends.deliveries}
          trendType="warning"
          icon={Truck}
        />
        <KpiCard
          label="Low Stock Alerts"
          value={String(dashboardStats.lowStockAlerts)}
          trend="View products →"
          trendType="link"
          icon={AlertTriangle}
          iconColor="#E63946"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="col-span-2 bg-surface rounded-card shadow-card p-5">
          <SectionHeader
            title="Revenue Overview"
            action={
              <div className="flex gap-1">
                {(["7D", "30D", "90D"] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1 text-xs font-medium rounded-pill transition-colors ${
                      period === p
                        ? "bg-accent text-text-primary"
                        : "bg-surface-variant text-text-secondary hover:bg-accent/10"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            }
          />
          <RevenueLineChart data={chartData} height={220} />
        </div>

        <div className="bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Orders by Category" />
          <CategoryDonutChart data={categoryOrderData} total={totalCategoryOrders} />
        </div>
      </div>

      {/* Recent Orders + Top Products */}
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
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-divider h-[52px] hover:bg-surface-variant/30 transition-colors">
                    <td className="px-3 text-sm font-medium" style={{ color: "#1C2951" }}>{order.id}</td>
                    <td className="px-3 text-sm text-text-primary">{order.customer}</td>
                    <td className="px-3 text-sm font-semibold text-text-primary">{formatINR(order.amount)}</td>
                    <td className="px-3"><StatusChip status={order.status} /></td>
                    <td className="px-3">
                      <Link href={`/orders/${order.id}`}>
                        <button className="text-text-tertiary hover:text-text-primary transition-colors p-1 rounded-lg hover:bg-surface-variant">
                          <Eye className="w-4 h-4" />
                        </button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Top Selling This Week" />
          <div className="space-y-4">
            {topProducts.map((p) => {
              const maxRevenue = topProducts[0].revenue;
              const rankColors = ["#E8A020", "#9298A8", "#C47E10"];
              return (
                <div key={p.rank} className="flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{
                      backgroundColor: p.rank <= 3 ? rankColors[p.rank - 1] + "25" : "#EEEDF0",
                      color: p.rank <= 3 ? rankColors[p.rank - 1] : "#9298A8",
                    }}
                  >
                    {p.rank}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-text-primary text-sm font-medium truncate">{p.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1.5 bg-surface-variant rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(p.revenue / maxRevenue) * 100}%`,
                            backgroundColor: "#E8A020",
                          }}
                        />
                      </div>
                      <span className="text-text-tertiary text-xs flex-shrink-0">{p.unitsSold} units</span>
                    </div>
                  </div>
                  <span className="text-text-primary font-semibold text-sm flex-shrink-0">{formatINR(p.revenue)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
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
