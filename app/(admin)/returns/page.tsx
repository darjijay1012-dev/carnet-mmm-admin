"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { RotateCcw, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { StatusChip } from "@/components/shared/status-chip";
import { DataTable } from "@/components/shared/data-table";
import { formatDate } from "@/lib/utils/date";
import { formatINR } from "@/lib/utils/currency";

type ReturnStatus = "Pending" | "Approved" | "Rejected" | "Refund Initiated" | "Completed";

interface ReturnRequest {
  id: string;
  orderId: string;
  customer: string;
  product: string;
  reason: string;
  date: string;
  amount: number;
  status: ReturnStatus;
}

const mockReturns: ReturnRequest[] = [
  { id: "RET001", orderId: "HH-028479", customer: "Nirav Desai", product: "Camel Student Watercolour 12 Shades", reason: "Product damaged on arrival", date: "2026-05-17", amount: 379, status: "Pending" },
  { id: "RET002", orderId: "HH-028412", customer: "Priya Shah", product: "Reynolds 045 Carbure Pen Pack of 10", reason: "Wrong item delivered", date: "2026-05-15", amount: 140, status: "Approved" },
  { id: "RET003", orderId: "HH-028398", customer: "Salim Husain", product: "Navneet Youva Register A4", reason: "Quality not as expected", date: "2026-05-14", amount: 225, status: "Refund Initiated" },
  { id: "RET004", orderId: "HH-028380", customer: "Zainab Merchant", product: "Faber-Castell Colour Pencils 24", reason: "Missing items in package", date: "2026-05-12", amount: 320, status: "Completed" },
  { id: "RET005", orderId: "HH-028361", customer: "Fatema Khatri", product: "Classmate Spiral Notebook A5", reason: "Not satisfied with product", date: "2026-05-10", amount: 85, status: "Completed" },
  { id: "RET006", orderId: "HH-028340", customer: "Rajan Patel", product: "JK Copier A4 Paper 500 Sheets", reason: "Damaged packaging", date: "2026-05-08", amount: 299, status: "Completed" },
  { id: "RET007", orderId: "HH-028320", customer: "Muskan Joshi", product: "Apsara Platinum Pencil Box of 10", reason: "Defective product", date: "2026-05-20", amount: 45, status: "Pending" },
  { id: "RET008", orderId: "HH-028305", customer: "Amit Solanki", product: "Camel Student Watercolour 12 Shades", reason: "Colour shades not matching", date: "2026-05-18", amount: 149, status: "Approved" },
];

export default function ReturnsPage() {
  const [activeReturns] = useState(mockReturns);

  const pendingCount = mockReturns.filter((r) => r.status === "Pending").length;
  const approvedCount = mockReturns.filter((r) => r.status === "Approved").length;
  const refundInitiated = mockReturns.filter((r) => r.status === "Refund Initiated").length;
  const completedCount = mockReturns.filter((r) => r.status === "Completed").length;

  const columns: ColumnDef<ReturnRequest>[] = [
    {
      accessorKey: "id",
      header: "Return ID",
      cell: ({ row }) => (
        <span className="text-primary font-semibold text-sm">{row.original.id}</span>
      ),
    },
    {
      accessorKey: "orderId",
      header: "Order ID",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm font-medium">{row.original.orderId}</span>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <span className="text-text-primary text-sm">{row.original.customer}</span>
      ),
    },
    {
      accessorKey: "product",
      header: "Product",
      cell: ({ row }) => (
        <span className="text-text-primary text-sm truncate block max-w-[180px]">{row.original.product}</span>
      ),
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm truncate block max-w-[150px]">{row.original.reason}</span>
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
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{formatDate(row.original.date)}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusChip status={row.original.status} />,
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === "Pending" ? (
          <div className="flex items-center gap-1.5">
            <button className="bg-success/10 text-success font-medium text-xs rounded-button h-8 px-2.5 hover:bg-success/20 transition-colors flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" />
              Approve
            </button>
            <button className="bg-error/10 text-error font-medium text-xs rounded-button h-8 px-2.5 hover:bg-error/20 transition-colors flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" />
              Reject
            </button>
          </div>
        ) : (
          <span className="text-text-tertiary text-xs">—</span>
        ),
    },
  ];

  const kpiCards = [
    { label: "Pending Returns", value: String(pendingCount), trend: "Requires action", tcolor: "#F59E0B", icon: RotateCcw },
    { label: "Approved", value: String(approvedCount), trend: "Awaiting refund", tcolor: "#2D9B4E", icon: CheckCircle },
    { label: "Refund Initiated", value: String(refundInitiated), trend: "Processing at bank", tcolor: "#E8A020", icon: RefreshCw },
    { label: "Completed", value: String(completedCount), trend: "This month", tcolor: "#2D9B4E", icon: CheckCircle },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {kpiCards.map(({ label, value, trend, tcolor, icon: Icon }) => (
          <div key={label} className="bg-surface rounded-card shadow-card p-5">
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${tcolor}18`,
                  color: tcolor,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon style={{ width: 22, height: 22, strokeWidth: 1.8 }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 12, color: "#4F5369" }}>{label}</p>
                <p style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.1, marginTop: 2, color: "#1A1A2E" }}>{value}</p>
                <p style={{ fontSize: 11.5, color: tcolor, marginTop: 4 }}>{trend}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <DataTable
          columns={columns}
          data={activeReturns}
          emptyTitle="No return requests"
          emptyDescription="All return requests are resolved"
        />
      </div>
    </div>
  );
}
