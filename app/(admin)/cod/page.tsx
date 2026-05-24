"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Package, Banknote, AlertCircle, TrendingUp, Download, CheckCircle } from "lucide-react";
import { DataTable } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";

type CodStatus = "Pending" | "Collected" | "Failed";

interface CodOrder {
  orderId: string;
  customer: string;
  address: string;
  amount: number;
  agent: string;
  collectionStatus: CodStatus;
  collected: string | null;
  date: string;
}

const mockCodOrders: CodOrder[] = [
  { orderId: "HH-028490", customer: "Priya Shah", address: "Alkapuri, Vadodara", amount: 125, agent: "Vivek P.", collectionStatus: "Pending", collected: null, date: "2026-05-17" },
  { orderId: "HH-028487", customer: "Amit Solanki", address: "Anand Bus Stand Rd", amount: 220, agent: "Akash D.", collectionStatus: "Pending", collected: null, date: "2026-05-17" },
  { orderId: "HH-028483", customer: "Karan Mehta", address: "Godhra Station Rd", amount: 410, agent: "Rizwan K.", collectionStatus: "Failed", collected: null, date: "2026-05-16" },
  { orderId: "HH-028481", customer: "Suresh Joshi", address: "Halol Industrial", amount: 720, agent: "Vivek P.", collectionStatus: "Collected", collected: "₹720", date: "2026-05-15" },
  { orderId: "HH-028480", customer: "Mehnaaz Sayed", address: "Anand Civic", amount: 340, agent: "Akash D.", collectionStatus: "Collected", collected: "₹340", date: "2026-05-15" },
  { orderId: "HH-028478", customer: "Iqbal Memon", address: "Lunawada Rd", amount: 540, agent: "Rizwan K.", collectionStatus: "Collected", collected: "₹540", date: "2026-05-15" },
  { orderId: "HH-028475", customer: "Fatema Khatri", address: "Pinjarwad, Godhra", amount: 280, agent: "Rizwan K.", collectionStatus: "Pending", collected: null, date: "2026-05-17" },
  { orderId: "HH-028473", customer: "Akbar Bohra", address: "Halol Township", amount: 620, agent: "Vivek P.", collectionStatus: "Collected", collected: "₹620", date: "2026-05-14" },
  { orderId: "HH-028471", customer: "Suresh Joshi", address: "Anand", amount: 380, agent: "Akash D.", collectionStatus: "Collected", collected: "₹380", date: "2026-05-14" },
  { orderId: "HH-028469", customer: "Rehana Bohra", address: "Vadodara Sayajiganj", amount: 195, agent: "Vivek P.", collectionStatus: "Pending", collected: null, date: "2026-05-17" },
];

interface HKpiProps {
  label: string;
  value: string;
  accentColor: string;
  icon: React.ElementType;
}

function HKpiCard({ label, value, accentColor, icon: Icon }: HKpiProps) {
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
          <Icon style={{ width: 22, height: 22, strokeWidth: 2 }} />
        </div>
        <div>
          <p style={{ fontSize: 12, color: "#4F5369" }}>{label}</p>
          <p
            style={{
              fontSize: 26,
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
    </div>
  );
}

export default function CodPage() {
  const pendingCod = mockCodOrders.filter((o) => o.collectionStatus === "Pending");
  const collectedCod = mockCodOrders.filter((o) => o.collectionStatus === "Collected");
  const failedCod = mockCodOrders.filter((o) => o.collectionStatus === "Failed");
  const pendingTotal = pendingCod.reduce((s, o) => s + o.amount, 0);
  const collectedTotal = collectedCod.reduce((s, o) => s + o.amount, 0);
  const conversionRate = Math.round((collectedCod.length / mockCodOrders.length) * 100);

  const columns: ColumnDef<CodOrder>[] = [
    {
      accessorKey: "orderId",
      header: "Order ID",
      cell: ({ row }) => (
        <span
          className="font-semibold text-sm"
          style={{ fontFamily: "ui-monospace, monospace", color: "#1C2951" }}
        >
          {row.original.orderId}
        </span>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <span className="text-text-primary font-medium text-sm">{row.original.customer}</span>
      ),
    },
    {
      accessorKey: "address",
      header: "Delivery Address",
      cell: ({ row }) => (
        <span className="text-text-secondary text-xs">{row.original.address}</span>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm text-right block">
          {formatINR(row.original.amount)}
        </span>
      ),
    },
    {
      accessorKey: "agent",
      header: "Agent",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.agent}</span>
      ),
    },
    {
      accessorKey: "collectionStatus",
      header: "Status",
      cell: ({ row }) => <StatusChip status={row.original.collectionStatus} />,
    },
    {
      accessorKey: "collected",
      header: "Collected",
      cell: ({ row }) => (
        <span
          style={{
            fontSize: 12.5,
            fontWeight: 500,
            color: row.original.collectionStatus === "Collected" ? "#2D9B4E" : "#9298A8",
          }}
        >
          {row.original.collected ?? "—"}
        </span>
      ),
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{formatDate(row.original.date)}</span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const s = row.original.collectionStatus;
        if (s === "Collected") {
          return (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "5px 10px",
                background: "#E8F5EE",
                color: "#2D9B4E",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              <CheckCircle style={{ width: 12, height: 12 }} /> Confirmed
            </span>
          );
        }
        if (s === "Failed") {
          return (
            <button className="border border-error text-error font-medium text-xs rounded-button h-8 px-3 hover:bg-error-surface transition-colors">
              Retry
            </button>
          );
        }
        return (
          <button className="bg-accent hover:bg-accent-dark text-text-primary font-medium text-xs rounded-button h-8 px-3 transition-colors">
            Confirm Collection
          </button>
        );
      },
    },
  ];

  return (
    <div>
      {/* Horizontal KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        <HKpiCard
          label="COD Orders Today"
          value={String(mockCodOrders.length)}
          accentColor="#1C2951"
          icon={Package}
        />
        <HKpiCard
          label="Cash Collected Today"
          value={formatINR(collectedTotal)}
          accentColor="#2D9B4E"
          icon={Banknote}
        />
        <HKpiCard
          label="Pending Collection"
          value={formatINR(pendingTotal)}
          accentColor="#F59E0B"
          icon={AlertCircle}
        />
        <HKpiCard
          label="COD Conversion Rate"
          value={`${conversionRate}%`}
          accentColor="#E8A020"
          icon={TrendingUp}
        />
      </div>

      {/* Filter bar */}
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3">
        <div
          className="flex items-center gap-2 bg-surface-variant rounded-input px-3 text-text-secondary text-xs"
          style={{ height: 36 }}
        >
          📅 17 May 2026
        </div>
        {["All Agents", "All Zones", "All Statuses"].map((f) => (
          <div
            key={f}
            className="bg-surface border border-divider rounded-input px-3 text-text-primary text-xs"
            style={{ height: 36, display: "inline-flex", alignItems: "center", cursor: "pointer" }}
          >
            {f} ▾
          </div>
        ))}
        <div className="flex-1" />
        <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2">
          <Download className="w-3.5 h-3.5" />
          Export Report
        </button>
        <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-9 px-4 transition-colors">
          Reconcile Cash
        </button>
      </div>

      {/* Table + Footer */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <DataTable
          columns={columns}
          data={mockCodOrders}
          emptyTitle="No COD orders"
          emptyDescription="No cash on delivery orders pending"
        />

        {/* Summary footer — gold gradient */}
        <div
          style={{
            padding: "16px 20px",
            background:
              "linear-gradient(90deg, rgba(232,160,32,0.06), rgba(232,160,32,0.02))",
            borderTop: "2px solid #E8A020",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: "#4F5369" }}>Total Pending Collection</div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 600,
                color: "#E8A020",
                marginTop: 2,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatINR(pendingTotal)}
            </div>
          </div>
          <div style={{ display: "flex", gap: 32 }}>
            <div>
              <div style={{ fontSize: 12, color: "#4F5369" }}>{"Today's Collection"}</div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#2D9B4E",
                  marginTop: 2,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatINR(collectedTotal)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: "#4F5369" }}>This Month</div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#1A1A2E",
                  marginTop: 2,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                ₹38,688
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
