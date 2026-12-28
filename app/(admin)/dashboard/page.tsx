"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Check, ChevronRight, ImageIcon, IndianRupee, Loader2, Plus, ShoppingBag, Ticket } from "lucide-react";

import { RevenueLineChart } from "@/components/charts/revenue-line-chart";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { StatusChip } from "@/components/shared/status-chip";
import {
  DashboardPeriod,
  useDashboardActivity,
  useDashboardRevenue,
  useDashboardSummary,
  useDashboardTopProducts,
} from "@/lib/api/dashboard";
import { useTodo } from "@/lib/api/todo";
import { useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";
import { formatINR } from "@/lib/utils/currency";
import { formatWhen } from "@/lib/utils/date";
import { orderStatusLabel } from "@/lib/utils/order-status";

const PERIODS: { v: DashboardPeriod; label: string }[] = [
  { v: "7D", label: "7 days" },
  { v: "30D", label: "30 days" },
  { v: "90D", label: "3 months" },
];

const card = "bg-surface rounded-card shadow-card p-4 lg:p-5";

/** "More than yesterday": the direction is what matters, not the percentage. */
const comparedWithYesterday = (d: number | undefined): string =>
  d === undefined ? "" : d > 0 ? "More than yesterday" : d < 0 ? "Less than yesterday" : "Same as yesterday";

/** What is waiting for the owner. The page starts with this because it is why they opened it. */
function TodoNow() {
  const { can } = useCan();
  const { items, isLoading } = useTodo(can);
  return (
    <section className={card}>
      <SectionHeader title="To do now" />
      {isLoading && !items.length ? (
        <p className="py-6 flex items-center gap-2 text-text-secondary text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Looking…
        </p>
      ) : items.length === 0 ? (
        <p className="py-4 flex items-center gap-3 text-text-primary">
          <span className="w-9 h-9 rounded-full bg-success-surface text-success flex items-center justify-center">
            <Check className="w-5 h-5" />
          </span>
          All done. Nothing is waiting for you.
        </p>
      ) : (
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                className="flex items-center gap-3 min-h-16 px-4 rounded-card border border-divider hover:border-accent hover:bg-accent-light/40 transition-colors"
              >
                <span className="text-[28px] leading-none font-semibold text-primary min-w-8">{item.count}</span>
                <span className="flex-1 text-text-primary text-[15px] font-medium leading-snug">{item.text}</span>
                <ChevronRight className="w-5 h-5 text-text-tertiary flex-shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Today() {
  const summary = useDashboardSummary();
  const d = summary.data;
  const wait = summary.isLoading ? "…" : null;
  const parts = [
    { icon: ShoppingBag, label: "Orders today", value: wait ?? String(d?.todayOrders ?? 0), note: comparedWithYesterday(d?.deltas?.orders) },
    { icon: IndianRupee, label: "Sales today", value: wait ?? formatINR(d?.todayRevenue ?? 0), note: comparedWithYesterday(d?.deltas?.revenue) },
  ];
  return (
    <div className="grid grid-cols-2 gap-4">
      {parts.map(({ icon: Icon, label, value, note }) => (
        <div key={label} className={card}>
          <p className="flex items-center gap-2 text-text-secondary text-sm font-medium">
            <Icon className="w-4 h-4 text-accent" /> {label}
          </p>
          <p className="mt-1.5 text-text-primary text-2xl lg:text-[32px] leading-tight font-semibold">{value}</p>
          {note && <p className="mt-1 text-text-secondary text-xs lg:text-sm">{note}</p>}
        </div>
      ))}
    </div>
  );
}

function Shortcuts() {
  const { can } = useCan();
  const all = [
    { icon: Plus, label: "Add a product", href: "/products/new", need: "products:write" },
    { icon: Ticket, label: "Make a coupon", href: "/coupons", need: "coupons:write" },
    { icon: Bell, label: "Send a message", href: "/notifications", need: "notifications:send" },
    { icon: ImageIcon, label: "Change app banner", href: "/banners", need: "banners:write" },
  ].filter((s) => can(s.need));
  if (!all.length) return null;
  return (
    <nav aria-label="Shortcuts" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {all.map(({ icon: Icon, label, href }) => (
        <Link
          key={label}
          href={href}
          className="flex items-center gap-3 min-h-14 px-4 rounded-card bg-surface shadow-card text-text-primary text-sm font-medium hover:text-accent-dark transition-colors"
        >
          <Icon className="w-5 h-5 text-accent flex-shrink-0" /> {label}
        </Link>
      ))}
    </nav>
  );
}

function LatestOrders() {
  const { can } = useCan();
  const canOpen = can("orders:read");
  const orders = useDashboardActivity(5);
  const rows = orders.data ?? [];
  return (
    <section className={card}>
      <SectionHeader
        title="Latest orders"
        action={
          canOpen ? (
            <Link href="/orders" className="h-11 -my-3 px-2 -mr-2 inline-flex items-center text-accent-dark text-sm font-medium hover:underline">
              See all
            </Link>
          ) : undefined
        }
      />
      {orders.isLoading ? (
        <p className="py-8 text-center text-text-secondary text-sm">Loading…</p>
      ) : orders.isError ? (
        <p className="py-8 text-center text-error text-sm">{(orders.error as Error)?.message || "Couldn't load the orders"}</p>
      ) : !rows.length ? (
        <EmptyState title="No orders yet" className="py-8" />
      ) : (
        <ul className="divide-y divide-divider -my-1">
          {rows.map((o) => {
            const inside = (
              <>
                <span className="flex-1 min-w-0">
                  <span className="block text-text-primary text-[15px] font-medium truncate">{o.customer}</span>
                  <span className="block text-text-secondary text-xs mt-0.5 truncate">
                    {o.id} · {formatWhen(o.date)}
                  </span>
                </span>
                <span className="text-text-primary text-[15px] font-semibold">{formatINR(o.total)}</span>
                <StatusChip status={orderStatusLabel(o)} />
              </>
            );
            const row = "flex items-center gap-3 min-h-16 py-2";
            return (
              <li key={o.id}>
                {canOpen ? (
                  <Link href={`/orders/${encodeURIComponent(o.id)}`} className={cn(row, "hover:bg-surface-variant/40 -mx-2 px-2 rounded-lg")}>
                    {inside}
                  </Link>
                ) : (
                  <div className={row}>{inside}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function BestSellers() {
  const top = useDashboardTopProducts(5);
  const rows = top.data ?? [];
  return (
    <section className={card}>
      <SectionHeader title="Selling best this week" />
      {top.isLoading ? (
        <p className="py-8 text-center text-text-secondary text-sm">Loading…</p>
      ) : !rows.length ? (
        <EmptyState title="Nothing sold this week yet" className="py-8" />
      ) : (
        <ol className="divide-y divide-divider -my-1">
          {rows.map((p, i) => (
            <li key={p.productId ?? p.name} className="flex items-center gap-3 min-h-14 py-2">
              <span className="w-6 text-text-secondary text-sm font-semibold">{i + 1}</span>
              <span className="flex-1 min-w-0 text-text-primary text-[15px] font-medium truncate">{p.name}</span>
              <span className="text-text-secondary text-sm whitespace-nowrap">{p.unitsSold} sold</span>
              <span className="text-text-primary text-[15px] font-semibold w-20 text-right">{formatINR(p.revenue)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Sales() {
  const [period, setPeriod] = useState<DashboardPeriod>("7D");
  const revenue = useDashboardRevenue(period);
  const points = revenue.data ?? [];
  const total = points.reduce((s, p) => s + p.revenue, 0);
  return (
    <section className={card}>
      <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
        <div>
          <h2 className="text-text-primary font-semibold text-[15px]">Sales</h2>
          {!revenue.isLoading && !revenue.isError && (
            <p className="text-text-secondary text-sm mt-0.5">
              {formatINR(total)} in the last {PERIODS.find((p) => p.v === period)?.label}
            </p>
          )}
        </div>
        <div className="flex gap-1.5" role="group" aria-label="How far back">
          {PERIODS.map((p) => (
            <button
              key={p.v}
              type="button"
              aria-pressed={period === p.v}
              onClick={() => setPeriod(p.v)}
              className={cn(
                "h-10 px-3.5 text-sm font-medium rounded-pill transition-colors",
                period === p.v ? "bg-primary text-white" : "bg-surface-variant text-text-primary hover:bg-accent-light",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      {revenue.isLoading ? (
        <p className="h-[220px] flex items-center justify-center text-text-secondary text-sm">Loading…</p>
      ) : revenue.isError ? (
        <EmptyState title="Couldn't load the sales" description={(revenue.error as Error).message} />
      ) : total === 0 ? (
        <EmptyState title="No sales in this time" className="py-10" />
      ) : (
        <RevenueLineChart data={points} height={220} />
      )}
    </section>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-4 max-w-[1200px]">
      <TodoNow />
      <Today />
      <Shortcuts />
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <LatestOrders />
        <BestSellers />
      </div>
      <Sales />
    </div>
  );
}
