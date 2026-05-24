"use client";

import { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { IndianRupee, TrendingUp, Clock, RotateCcw, Download } from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";
import { StatusChip } from "@/components/shared/status-chip";
import { DataTable } from "@/components/shared/data-table";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { mockPayments, paymentMethodBreakdown, Payment } from "@/lib/mock/payments";

interface HKpiProps {
  label: string;
  value: string;
  trend: string;
  trendColor: string;
  accentColor: string;
  icon: React.ElementType;
}

function HKpiCard({ label, value, trend, trendColor, accentColor, icon: Icon }: HKpiProps) {
  return (
    <div className="bg-surface rounded-card shadow-card p-5">
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            flexShrink: 0,
            background: `${accentColor}18`,
            color: accentColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon style={{ width: 22, height: 22, strokeWidth: 1.8 }} />
        </div>
        <div>
          <p style={{ fontSize: 12, color: "#4F5369" }}>{label}</p>
          <p
            style={{
              fontSize: 24,
              fontWeight: 600,
              lineHeight: 1.1,
              marginTop: 2,
              letterSpacing: -0.5,
              color: "#1A1A2E",
            }}
          >
            {value}
          </p>
        </div>
      </div>
      <p style={{ fontSize: 11.5, color: trendColor, marginTop: 8 }}>{trend}</p>
    </div>
  );
}

function donutPath(
  a0: number,
  a1: number,
  cx: number,
  cy: number,
  r1: number,
  r2: number
): string {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const x0 = cx + r1 * Math.cos(a0),
    y0 = cy + r1 * Math.sin(a0);
  const x1 = cx + r1 * Math.cos(a1),
    y1 = cy + r1 * Math.sin(a1);
  const x2 = cx + r2 * Math.cos(a1),
    y2 = cy + r2 * Math.sin(a1);
  const x3 = cx + r2 * Math.cos(a0),
    y3 = cy + r2 * Math.sin(a0);
  return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r2},${r2} 0 ${large} 0 ${x3},${y3} Z`;
}

export default function PaymentsPage() {
  const [methodFilter, setMethodFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = useMemo(() => {
    let list = mockPayments;
    if (methodFilter !== "All") list = list.filter((p) => p.method === methodFilter);
    if (statusFilter !== "All") list = list.filter((p) => p.status === statusFilter);
    return list;
  }, [methodFilter, statusFilter]);

  const totalRevenue = mockPayments
    .filter((p) => p.status === "Captured")
    .reduce((s, p) => s + p.amount, 0);
  const thisMonth = mockPayments
    .filter((p) => p.status === "Captured" && p.method !== "COD")
    .reduce((s, p) => s + p.amount, 0);
  const codPending = mockPayments
    .filter((p) => p.method === "COD" && p.status === "Pending")
    .reduce((s, p) => s + p.amount, 0);
  const refunds = mockPayments
    .filter((p) => p.status === "Refunded")
    .reduce((s, p) => s + p.amount, 0);

  const donutSlices = (() => {
    let a0 = -Math.PI / 2;
    return paymentMethodBreakdown.map((m) => {
      const a1 = a0 + (m.value / 100) * Math.PI * 2;
      const path = donutPath(a0, a1, 90, 90, 78, 50);
      a0 = a1;
      return { ...m, path };
    });
  })();

  const columns: ColumnDef<Payment>[] = [
    {
      accessorKey: "id",
      header: "Transaction ID",
      cell: ({ row }) => (
        <span className="text-primary font-semibold text-xs font-mono">{row.original.id}</span>
      ),
    },
    {
      accessorKey: "orderId",
      header: "Order ID",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.orderId}</span>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <span className="text-text-primary text-sm font-medium">{row.original.customer}</span>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">{formatINR(row.original.amount)}</span>
      ),
    },
    {
      accessorKey: "method",
      header: "Method",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.method}</span>
      ),
    },
    {
      accessorKey: "gatewayId",
      header: "Gateway ID",
      cell: ({ row }) => (
        <span className="text-text-tertiary text-xs font-mono">{row.original.gatewayId ?? "—"}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusChip status={row.original.status} />,
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{formatDate(row.original.date)}</span>
      ),
    },
  ];

  return (
    <div>
      {/* Horizontal KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        <HKpiCard
          label="Total Revenue"
          value={formatINR(totalRevenue)}
          trend="↑ +18% vs last period"
          trendColor="#2D9B4E"
          accentColor="#2D9B4E"
          icon={IndianRupee}
        />
        <HKpiCard
          label="This Month"
          value={formatINR(thisMonth)}
          trend="↑ +₹6,100 vs April"
          trendColor="#2D9B4E"
          accentColor="#2D9B4E"
          icon={TrendingUp}
        />
        <HKpiCard
          label="Pending COD"
          value={formatINR(codPending)}
          trend="Orders pending collection"
          trendColor="#F59E0B"
          accentColor="#F59E0B"
          icon={Clock}
        />
        <HKpiCard
          label="Refunds Issued"
          value={formatINR(refunds)}
          trend="Processed this month"
          trendColor="#4F5369"
          accentColor="#4F5369"
          icon={RotateCcw}
        />
      </div>

      {/* Filter bar */}
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3">
        <div
          className="flex items-center gap-2 bg-surface-variant rounded-input px-3 text-text-secondary text-xs"
          style={{ height: 36 }}
        >
          📅 01 May → 17 May 2026
        </div>
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="bg-surface border border-divider rounded-input px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
          style={{ height: 36 }}
        >
          <option value="All">All Methods</option>
          <option value="UPI">UPI</option>
          <option value="Card">Card</option>
          <option value="COD">COD</option>
          <option value="Wallet">Wallet</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-surface border border-divider rounded-input px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
          style={{ height: 36 }}
        >
          <option value="All">All Status</option>
          <option value="Captured">Captured</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
          <option value="Refunded">Refunded</option>
        </select>
        <div className="flex-1" />
        <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2">
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Payment Method Breakdown */}
      <div className="bg-surface rounded-card shadow-card p-5 mb-4">
        <div style={{ display: "flex", alignItems: "flex-start", gap: 32 }}>
          {/* Donut chart */}
          <div style={{ flexShrink: 0 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E" }}>
              Payment Method Breakdown
            </p>
            <p
              style={{
                fontSize: 11.5,
                color: "#4F5369",
                marginTop: 2,
                marginBottom: 12,
              }}
            >
              Distribution by transaction volume
            </p>
            <svg width="180" height="180" viewBox="0 0 180 180">
              {donutSlices.map((slice, i) => (
                <path key={i} d={slice.path} fill={slice.color} />
              ))}
              <text x="90" y="86" textAnchor="middle" fontSize="11" fill="#9298A8">
                Total
              </text>
              <text
                x="90"
                y="104"
                textAnchor="middle"
                fontSize="18"
                fontWeight="600"
                fill="#1A1A2E"
              >
                ₹1.24L
              </text>
            </svg>
          </div>

          {/* Method cards 2×2 grid */}
          <div
            style={{
              flex: 1,
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              alignContent: "center",
            }}
          >
            {paymentMethodBreakdown.map((m) => (
              <div
                key={m.name}
                style={{
                  border: "1px solid #E8E9ED",
                  borderRadius: 10,
                  padding: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: m.color,
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {m.name === "COD" ? "₹" : m.name.substring(0, 3)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      justifyContent: "space-between",
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 500, color: "#1A1A2E" }}>
                      {m.name}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#1A1A2E" }}>
                      {m.value}%
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: 12,
                      color: "#4F5369",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatINR(m.amount)}
                  </p>
                  <div
                    style={{
                      height: 4,
                      background: "#EEEDF0",
                      borderRadius: 2,
                      marginTop: 6,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${m.value}%`,
                        height: "100%",
                        background: m.color,
                        borderRadius: 2,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions table */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-divider flex items-center justify-between">
          <SectionHeader title="Recent Transactions" />
          <p className="text-text-secondary text-xs">
            Showing {filtered.length} of {mockPayments.length}
          </p>
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          emptyTitle="No transactions found"
          emptyDescription="Try adjusting your filters"
        />
      </div>
    </div>
  );
}
