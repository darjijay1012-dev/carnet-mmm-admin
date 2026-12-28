"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import toast from "react-hot-toast";

import { SectionHeader } from "@/components/shared/section-header";
import { EmptyState } from "@/components/shared/empty-state";
import { RevenueLineChart } from "@/components/charts/revenue-line-chart";
import { RevenueBarChart } from "@/components/charts/revenue-bar-chart";
import { PaymentStackedChart } from "@/components/charts/payment-stacked-chart";
import {
  AnalyticsRange,
  exportAnalytics,
  useAnalyticsKpis,
  useCategoryShare,
  useDailyRevenue,
  useNewVsReturning,
  usePaymentSplit,
  useTopProducts,
} from "@/lib/api/analytics";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";

const PERIODS: { key: "7D" | "30D" | "90D"; range: AnalyticsRange; label: string }[] = [
  { key: "7D", range: "7d", label: "7 days" },
  { key: "30D", range: "30d", label: "30 days" },
  { key: "90D", range: "90d", label: "3 months" },
];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<"7D" | "30D" | "90D">("30D");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  const range = PERIODS.find((p) => p.key === period)!.range;
  const today = new Date().toISOString().slice(0, 10);
  // A custom range is only valid (and only queried) when both ends are set and
  // the end is not before the start.
  const customRangeValid = !!from && !!to && from <= to;
  const args =
    customRangeValid ? { from, to, range: "custom" as AnalyticsRange } : { range };

  const handleFromChange = (value: string) => {
    setFrom(value);
    // If the existing end date is now before the new start, clear it so the
    // user can't hold an inverted range.
    if (to && value && to < value) setTo("");
  };

  const handleToChange = (value: string) => {
    if (from && value && value < from) {
      toast.error("The end is before the start");
      return;
    }
    setTo(value);
  };

  const kpis = useAnalyticsKpis(args);
  const daily = useDailyRevenue(args);
  const categoryShare = useCategoryShare(args);
  const topProducts = useTopProducts({ ...args, limit: 10 });
  const paymentSplit = usePaymentSplit(args);
  const customerSplit = useNewVsReturning(args);

  const chartData =
    daily.data?.map((d) => ({
      date: d.date,
      current: d.revenue,
      previous: d.previousRevenue,
      revenue: d.revenue,
    })) ?? [];

  const categoryBarData =
    categoryShare.data?.map((c) => ({ name: c.category, revenue: c.revenue })) ?? [];

  // Customers who ordered in the range, split by first-time vs repeat.
  const splitRow = (name: string) => customerSplit.data?.find((r) => r.name === name);
  const newRow = splitRow("New");
  const returningRow = splitRow("Returning");
  const newPct = newRow?.value ?? 0;
  const returningPct = returningRow?.value ?? 0;
  const totalCustomers =
    newRow?.count !== undefined || returningRow?.count !== undefined
      ? (newRow?.count ?? 0) + (returningRow?.count ?? 0)
      : undefined;
  const hasCustomerData = newPct + returningPct > 0;

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportAnalytics(args);
      toast.success("Downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't download");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      {/* Filter row */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-2 bg-surface border border-divider rounded-input px-3 text-sm text-text-primary">
          <input
            type="date"
            aria-label="From"
            value={from}
            max={to || today}
            onChange={(e) => handleFromChange(e.target.value)}
            className="h-11 bg-transparent border-0 focus:outline-none text-sm text-text-primary"
          />
          <span className="text-text-secondary">to</span>
          <input
            type="date"
            aria-label="To"
            value={to}
            min={from || undefined}
            max={today}
            onChange={(e) => handleToChange(e.target.value)}
            className="h-11 bg-transparent border-0 focus:outline-none text-sm text-text-primary"
          />
        </div>
        {(from || to) && (
          <button
            onClick={() => {
              setFrom("");
              setTo("");
            }}
            className="h-11 px-2 text-sm font-medium text-primary hover:underline"
          >
            All dates
          </button>
        )}
        <div className="flex-1" />
        <div className="flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              disabled={customRangeValid}
              onClick={() => setPeriod(p.key)}
              className={`h-11 px-4 text-sm font-medium rounded-pill transition-colors ${
                period === p.key && !customRangeValid
                  ? "bg-primary text-white"
                  : "bg-surface text-text-primary border border-divider hover:border-primary"
              } ${customRangeValid ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          {exporting ? "Downloading…" : "Download"}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        {[
          {
            label: "Sales",
            value: kpis.isLoading ? "…" : formatINR(kpis.data?.totalRevenue ?? 0),
            trend: kpis.data?.revenueDelta,
          },
          {
            label: "Orders",
            value: kpis.isLoading ? "…" : String(kpis.data?.ordersCount ?? 0),
            trend: kpis.data?.ordersDelta,
          },
          {
            label: "Average order",
            value: kpis.isLoading ? "…" : formatINR(kpis.data?.averageOrderValue ?? 0),
            trend: kpis.data?.aovDelta,
          },
          {
            label: "New customers",
            value: kpis.isLoading
              ? "…"
              : kpis.data?.customersAcquired !== undefined
                ? String(kpis.data.customersAcquired)
                : "—",
            trend: kpis.data?.customersDelta,
          },
        ].map(({ label, value, trend }) => {
          // No comparison available (or NaN/Infinity when the previous period
          // was empty): show nothing rather than a made-up 0%.
          const hasTrend = typeof trend === "number" && Number.isFinite(trend);
          const up = hasTrend && (trend as number) >= 0;
          return (
            <div key={label} className="bg-surface rounded-card shadow-card p-[18px]">
              <p className="text-xs text-text-secondary">{label}</p>
              <p className="text-[30px] font-semibold mt-1.5 -tracking-[0.6px] text-text-primary">{value}</p>
              {hasTrend && !kpis.isLoading && (
                <div
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-pill text-xs font-semibold mt-2 ${
                    up ? "bg-success-surface text-success" : "bg-error-surface text-error"
                  }`}
                >
                  {up ? "↑" : "↓"} {Math.abs(trend as number).toFixed(1)}%
                  <span className="font-normal">than the time before</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Revenue trend */}
      <div className="bg-surface rounded-card shadow-card p-5 mb-4">
        <SectionHeader title="Sales by day" />
        <div className="flex items-center gap-4 mb-3 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-0.5 bg-accent rounded" />
            <span className="text-text-secondary">This time</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-0.5 border-t-2 border-dashed border-primary" />
            <span className="text-text-secondary">The same time before</span>
          </div>
        </div>
        {daily.isLoading ? (
          <div className="h-[280px] flex items-center justify-center text-text-tertiary text-sm">Loading…</div>
        ) : chartData.length === 0 ? (
          <EmptyState title="No sales in this time" />
        ) : (
          <RevenueLineChart data={chartData} showComparison height={280} />
        )}
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
        <div className="lg:col-span-3 min-w-0 bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Sales by category" />
          {categoryShare.isLoading ? (
            <div className="h-[220px] flex items-center justify-center text-text-tertiary text-sm">Loading…</div>
          ) : categoryBarData.length === 0 ? (
            <EmptyState title="No sales yet" />
          ) : (
            <RevenueBarChart data={categoryBarData} />
          )}
        </div>

        <div className="lg:col-span-2 min-w-0 bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="Selling best" />
          <div className="overflow-y-auto max-h-[260px]">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-variant">
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">#</th>
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Product</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Sold</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Sales</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.isLoading ? (
                  <tr><td colSpan={4} className="px-3 py-6 text-center text-text-tertiary text-xs">Loading…</td></tr>
                ) : (topProducts.data ?? []).length === 0 ? (
                  <tr><td colSpan={4} className="px-3 py-6"><EmptyState title="No sales yet" /></td></tr>
                ) : (
                  (topProducts.data ?? []).map((p, i) => (
                    <tr key={p.productId} className="border-b border-divider h-[44px] hover:bg-surface-variant/30 transition-colors">
                      <td className="px-3 text-xs text-text-tertiary font-medium">{i + 1}</td>
                      <td className="px-3 text-xs text-text-primary truncate max-w-[120px]">{p.name}</td>
                      <td className="px-3 text-xs text-text-secondary text-right">{p.unitsSold}</td>
                      <td className="px-3 text-xs font-semibold text-text-primary text-right">{formatINR(p.revenue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 min-w-0 bg-surface rounded-card shadow-card p-5">
          <SectionHeader
            title={customRangeValid ? "Paid online or in cash" : "Paid online or in cash (last 6 months)"}
          />
          {paymentSplit.isLoading ? (
            <div className="h-[220px] flex items-center justify-center text-text-tertiary text-sm">Loading…</div>
          ) : (paymentSplit.data ?? []).length === 0 ? (
            <EmptyState title="No payments yet" />
          ) : (
            <PaymentStackedChart data={paymentSplit.data ?? []} />
          )}
        </div>

        <div className="lg:col-span-2 min-w-0 bg-surface rounded-card shadow-card p-5">
          <SectionHeader title="New and returning customers" />
          {customerSplit.isLoading ? (
            <div className="h-[220px] flex items-center justify-center text-text-tertiary text-sm">Loading…</div>
          ) : customerSplit.isError ? (
            <EmptyState
              title="Couldn't load customers"
              description={(customerSplit.error as Error)?.message}
            />
          ) : !hasCustomerData ? (
            <EmptyState title="No customers yet" />
          ) : (
            <div className="flex flex-col items-center mt-4 space-y-4">
              {[
                { name: "Returning", value: returningPct, color: "#1C2951", count: returningRow?.count },
                { name: "New", value: newPct, color: "#E8A020", count: newRow?.count },
              ].map((seg) => (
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
                  {seg.count !== undefined && (
                    <p className="text-text-tertiary text-xs mt-1 text-right">
                      {seg.count} customer{seg.count === 1 ? "" : "s"}
                    </p>
                  )}
                </div>
              ))}
              {totalCustomers !== undefined && (
                <div className="w-full pt-2 border-t border-divider mt-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Customers who ordered</span>
                    <span className="text-text-primary font-semibold">{totalCustomers}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {customRangeValid && (
        <p className="text-xs text-text-tertiary mt-4 text-center">
          Showing {formatDate(from)} → {formatDate(to)}
        </p>
      )}
    </div>
  );
}
