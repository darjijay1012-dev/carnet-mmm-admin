"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { Eye, Download } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { StatusChip } from "@/components/shared/status-chip";
import { DataTable } from "@/components/shared/data-table";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { mockOrders } from "@/lib/mock/orders";
import { Order } from "@/lib/types/order";
import { OrderStatus } from "@/lib/types/common";

type FilterTab = "All" | OrderStatus;

const TABS: { label: string; value: FilterTab; count?: number }[] = [
  { label: "All", value: "All" },
  { label: "New", value: "Placed" },
  { label: "Confirmed", value: "Confirmed" },
  { label: "Packed", value: "Packed" },
  { label: "Dispatched", value: "Dispatched" },
  { label: "Out for Delivery", value: "Out for Delivery" },
  { label: "Delivered", value: "Delivered" },
  { label: "Cancelled", value: "Cancelled" },
  { label: "Return", value: "Return Requested" },
];

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>("All");
  const [search, setSearch] = useState("");

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { All: mockOrders.length };
    mockOrders.forEach((o) => {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    });
    return counts;
  }, []);

  const filtered = useMemo(() => {
    let list = mockOrders;
    if (activeTab !== "All") list = list.filter((o) => o.status === activeTab);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeTab, search]);

  const pendingAction = mockOrders.filter((o) => o.status === "Placed" || o.status === "Confirmed").length;

  const columns: ColumnDef<Order>[] = [
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => (
        <Link
          href={`/orders/${row.original.id}`}
          className="text-primary font-semibold text-sm hover:text-accent transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          {row.original.id}
        </Link>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <div>
          <p className="text-text-primary text-sm font-medium">{row.original.customer}</p>
          <p className="text-text-tertiary text-xs">{row.original.city}</p>
        </div>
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
      accessorKey: "itemCount",
      header: "Items",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.itemCount} item{row.original.itemCount !== 1 ? "s" : ""}</span>
      ),
    },
    {
      accessorKey: "total",
      header: "Amount",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">{formatINR(row.original.total)}</span>
      ),
    },
    {
      accessorKey: "paymentMethod",
      header: "Payment",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.paymentMethod}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusChip status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          href={`/orders/${row.original.id}`}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="text-text-tertiary hover:text-primary transition-colors p-1">
            <Eye className="w-4 h-4" />
          </button>
        </Link>
      ),
    },
  ];

  return (
    <div>
      {/* Filter bar — pill tabs + search + export in one card */}
      <div className="bg-surface rounded-card shadow-card p-3 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Pill filter tabs */}
          <div className="flex gap-1.5 flex-wrap">
            {TABS.map((tab) => {
              const count = tabCounts[tab.value === "All" ? "All" : tab.value] ?? 0;
              const active = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 100,
                    background: active ? "#1C2951" : "#fff",
                    border: active ? "none" : "1px solid #E8E9ED",
                    color: active ? "#fff" : "#1A1A2E",
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    whiteSpace: "nowrap",
                  }}
                >
                  {tab.label}
                  {count > 0 && (
                    <span
                      style={{
                        background: active ? "rgba(255,255,255,0.18)" : "#EEEDF0",
                        color: active ? "#fff" : "#4F5369",
                        padding: "1px 7px",
                        borderRadius: 100,
                        fontSize: 10.5,
                        fontWeight: 600,
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex-1" />
          {/* Date range */}
          <div
            className="flex items-center gap-2 bg-surface-variant rounded-input px-3 text-text-secondary text-xs"
            style={{ height: 36 }}
          >
            📅 01 May → 17 May 2026
          </div>
          {/* Search */}
          <SearchInput
            placeholder="Search order ID or customer…"
            value={search}
            onChange={setSearch}
            width="w-52"
          />
          {/* Export */}
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2 flex-shrink-0">
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <DataTable
          columns={columns}
          data={filtered}
          emptyTitle="No orders found"
          emptyDescription="Try adjusting the filters or search query"
        />
      </div>
    </div>
  );
}
