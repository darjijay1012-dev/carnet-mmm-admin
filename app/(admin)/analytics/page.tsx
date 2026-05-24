"use client";

import { useState } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { RevenueLineChart } from "@/components/charts/revenue-line-chart";
import { RevenueBarChart } from "@/components/charts/revenue-bar-chart";
import { PaymentStackedChart } from "@/components/charts/payment-stacked-chart";
import { formatINR } from "@/lib/utils/currency";
import {
  analyticsKpis,
  dailyRevenueData,
  categoryRevenueData,
  topProductsAnalytics,
  prepaidVsCodData,
} from "@/lib/mock/analytics-data";

const newVsReturningData = [
  { name: "Returning", value: 68, revenue: 84864, color: "#1C2951" },
  { name: "New", value: 32, revenue: 39936, color: "#E8A020" },
];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<"7D" | "30D" | "90D">("30D");

  const chartData = dailyRevenueData.map((d) => ({
    date: d.date,
    current: d.current,
    previous: d.previous,
    revenue: d.current,
  }));

  return (
    <div>
      {/* Filter row */}
      <div className="flex items-center gap-3 mb-5" style={{ marginTop: -8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#fff", border: "1px solid #E8E9ED", borderRadius: 10, padding: "0 12px", height: 38, fontSize: 12.5, color: "#1A1A2E", cursor: "pointer" }}>
          📅 01 May → 17 May 2026
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9298A8" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
        </div>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#4F5369", cursor: "pointer" }}>
          <input type="checkbox" defaultChecked style={{ accentColor: "#E8A020" }} /> Compare to previous period
        </label>
        <div style={{ flex: 1 }} />
        <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export Report
        </button>
        <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          Print PDF
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {[
          { label: "Total Revenue", value: formatINR(analyticsKpis.totalRevenue), trend: `↑ ${analyticsKpis.trends.revenue}` },
          { label: "Orders", value: String(analyticsKpis.totalOrders), trend: `↑ ${analyticsKpis.trends.orders}` },
          { label: "Average Order Value", value: formatINR(analyticsKpis.avgOrderValue), trend: `↑ ${analyticsKpis.trends.aov}` },
          { label: "Returning Customers", value: `${analyticsKpis.returningCustomers}%`, trend: `↑ ${analyticsKpis.trends.returning}` },
        ].map(({ label, value, trend }) => (
          <div key={label} className="bg-surface rounded-card shadow-card" style={{ padding: 18 }}>
            <p style={{ fontSize: 12, color: "#4F5369" }}>{label}</p>
            <p style={{ fontSize: 30, fontWeight: 600, marginTop: 6, letterSpacing: -0.6, color: "#1A1A2E" }}>{value}</p>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 100, background: "#E8F5EE", color: "#2D9B4E", fontSize: 11.5, fontWeight: 600, marginTop: 8 }}>
              {trend} <span style={{ fontWeight: 400 }}>vs prev. period</span>
            </div>
          </div>
        ))}
      </div>

      {/* Revenue Line Chart — full width */}
      <div className="bg-surface rounded-card shadow-card p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <SectionHeader title="Revenue Trend" />
          </div>
          <div className="flex gap-1 -mt-6">
            {(["7D", "30D", "90D"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 text-xs font-medium rounded-pill transition-colors ${
                  period === p ? "bg-accent text-text-primary" : "bg-surface-variant text-text-secondary hover:bg-accent/10"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 mb-3 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-0.5 bg-accent rounded" />
            <span className="text-text-secondary">Current Period</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-0.5 border-t-2 border-dashed border-primary" />
            <span className="text-text-secondary">Previous Period</span>
          </div>
        </div>
        <RevenueLineChart data={chartData} period={period} showComparison height={280} />
      </div>

      {/* Row 2: Category Bar + Top Products */}
      <div className="grid grid-cols-5 gap-4 mb-4">
        {/* Revenue by Category */}
        <div className="col-span-3 bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Revenue by Category" />
          <RevenueBarChart data={categoryRevenueData} />
        </div>

        {/* Top Products */}
        <div className="col-span-2 bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Top 10 Products" />
          <div className="overflow-y-auto max-h-[260px]">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-variant">
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">#</th>
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Product</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Units</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Revenue</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Growth</th>
                </tr>
              </thead>
              <tbody>
                {topProductsAnalytics.map((p) => (
                  <tr key={p.rank} className="border-b border-divider h-[44px] hover:bg-surface-variant/30 transition-colors">
                    <td className="px-3 text-xs text-text-tertiary font-medium">{p.rank}</td>
                    <td className="px-3 text-xs text-text-primary truncate max-w-[120px]">{p.name}</td>
                    <td className="px-3 text-xs text-text-secondary text-right">{p.units}</td>
                    <td className="px-3 text-xs font-semibold text-text-primary text-right">{formatINR(p.revenue)}</td>
                    <td className={`px-3 text-xs font-medium text-right ${p.growth.startsWith("+") ? "text-success" : "text-error"}`}>
                      {p.growth}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 3: Prepaid vs COD + Customer Breakdown */}
      <div className="grid grid-cols-5 gap-4">
        {/* Prepaid vs COD Stacked Bar */}
        <div className="col-span-3 bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Prepaid vs COD Revenue" />
          <PaymentStackedChart data={prepaidVsCodData} />
        </div>

        {/* New vs Returning donut-style card */}
        <div className="col-span-2 bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Customer Breakdown" />
          <div className="flex flex-col items-center mt-4 space-y-4">
            {newVsReturningData.map((seg) => {
              const totalCustomers = analyticsKpis.returningCustomers + (100 - analyticsKpis.returningCustomers);
              return (
                <div key={seg.name} className="w-full">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: seg.color }} />
                      <span className="text-text-primary text-sm font-medium">{seg.name}</span>
                    </div>
                    <span className="text-text-primary font-semibold text-sm">{seg.value}%</span>
                  </div>
                  <div className="h-2.5 bg-surface-variant rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${seg.value}%`, backgroundColor: seg.color }}
                    />
                  </div>
                  <p className="text-text-tertiary text-xs mt-1 text-right">{formatINR(seg.revenue)}</p>
                </div>
              );
            })}
            <div className="w-full pt-2 border-t border-divider mt-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Total Revenue</span>
                <span className="text-text-primary font-semibold">{formatINR(analyticsKpis.totalRevenue)}</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-text-secondary">Total Customers</span>
                <span className="text-text-primary font-semibold">1,284</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
