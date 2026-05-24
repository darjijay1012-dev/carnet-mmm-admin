"use client";

import { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Users, UserCheck, UserX, Eye, Ban } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { StatusChip } from "@/components/shared/status-chip";
import { DataTable } from "@/components/shared/data-table";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { mockCustomers } from "@/lib/mock/customers";
import { Customer } from "@/lib/types/customer";

const CITIES = ["All", "Godhra", "Vadodara", "Ahmedabad", "Anand", "Halol", "Lunawada", "Kalol"];

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = useMemo(() => {
    let list = mockCustomers;
    if (cityFilter !== "All") list = list.filter((c) => c.city === cityFilter);
    if (statusFilter !== "All") list = list.filter((c) => c.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
      );
    }
    return list;
  }, [search, cityFilter, statusFilter]);

  const newThisMonth = mockCustomers.filter((c) => c.joinDate.startsWith("2026-05")).length;
  const returningRate = 68;

  const columns: ColumnDef<Customer>[] = [
    {
      id: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
            {row.original.avatarInitials}
          </div>
          <div>
            <p className="text-text-primary text-sm font-medium">{row.original.name}</p>
            <p className="text-text-tertiary text-xs">{row.original.email}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => <span className="text-text-secondary text-sm">{row.original.phone}</span>,
    },
    {
      accessorKey: "city",
      header: "City",
      cell: ({ row }) => <span className="text-text-secondary text-sm">{row.original.city}</span>,
    },
    {
      accessorKey: "totalOrders",
      header: "Orders",
      cell: ({ row }) => <span className="text-text-primary font-semibold text-sm">{row.original.totalOrders}</span>,
    },
    {
      accessorKey: "totalSpent",
      header: "Total Spent",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">{formatINR(row.original.totalSpent)}</span>
      ),
    },
    {
      accessorKey: "joinDate",
      header: "Joined",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{formatDate(row.original.joinDate)}</span>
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
      cell: () => (
        <div className="flex items-center gap-1">
          <button className="text-text-tertiary hover:text-primary transition-colors p-1.5">
            <Eye className="w-4 h-4" />
          </button>
          <button className="text-text-tertiary hover:text-error transition-colors p-1.5">
            <Ban className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[
          { label: "Total Customers", value: "1,284", trend: "↑ +47 this month", icon: Users },
          { label: "New This Month", value: String(newThisMonth), trend: "↑ +12 vs April", icon: UserCheck },
          { label: "Returning Rate", value: `${returningRate}%`, trend: "↑ +3% vs last month", icon: UserX },
        ].map(({ label, value, trend, icon: Icon }) => (
          <div key={label} className="bg-surface rounded-card shadow-card p-5" style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "#FFF8E6", color: "#E8A020", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon style={{ width: 22, height: 22, strokeWidth: 1.8 }} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 12, color: "#4F5369" }}>{label}</p>
              <p style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.1, marginTop: 2, color: "#1A1A2E" }}>{value}</p>
              <p style={{ fontSize: 11.5, color: "#2D9B4E", marginTop: 4 }}>{trend}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters in card */}
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3">
        <SearchInput
          placeholder="Search by name, phone, email, city…"
          value={search}
          onChange={setSearch}
          width="flex-1"
        />
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
        >
          {CITIES.map((c) => (
            <option key={c} value={c}>{c === "All" ? "All Cities" : c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Blocked">Blocked</option>
        </select>
        <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-4 hover:bg-surface-variant transition-colors flex-shrink-0">
          Export
        </button>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <DataTable
          columns={columns}
          data={filtered}
          emptyTitle="No customers found"
          emptyDescription="Try adjusting your search or filters"
        />
      </div>
    </div>
  );
}
