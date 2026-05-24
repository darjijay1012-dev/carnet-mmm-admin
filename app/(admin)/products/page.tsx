"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Upload, Edit, Trash2, AlertTriangle } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { formatINR } from "@/lib/utils/currency";
import { mockProducts } from "@/lib/mock/products";
import { Product } from "@/lib/types/product";

const CATEGORIES = ["All", "School Stationery", "Office Supplies", "Paper Products", "Art & Craft"];

function StockBadge({ stock }: { stock: number }) {
  if (stock === 0)
    return (
      <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-medium bg-error-surface text-error">
        Out of Stock
      </span>
    );
  if (stock <= 9)
    return (
      <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-medium bg-warning-surface text-warning">
        Low · {stock}
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-medium bg-success-surface text-success">
      {stock}
    </span>
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const lowStockProducts = mockProducts.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold);

  const filtered = useMemo(() => {
    let list = mockProducts;
    if (categoryFilter !== "All") list = list.filter((p) => p.category === categoryFilter);
    if (statusFilter !== "All") list = list.filter((p) => p.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    return list;
  }, [search, categoryFilter, statusFilter]);

  const columns: ColumnDef<Product>[] = [
    {
      id: "product",
      header: "Product",
      cell: ({ row }) => (
        <div>
          <p className="text-text-primary text-sm font-medium">{row.original.name}</p>
          <p className="text-text-tertiary text-xs">{row.original.brand}</p>
        </div>
      ),
    },
    {
      accessorKey: "sku",
      header: "SKU",
      cell: ({ row }) => (
        <span className="text-text-tertiary text-xs font-mono">{row.original.sku}</span>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.category}</span>
      ),
    },
    {
      accessorKey: "mrp",
      header: "MRP",
      cell: ({ row }) => (
        <span className="text-text-tertiary text-sm line-through">{formatINR(row.original.mrp)}</span>
      ),
    },
    {
      accessorKey: "salePrice",
      header: "Sale Price",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">{formatINR(row.original.salePrice)}</span>
      ),
    },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => <StockBadge stock={row.original.stock} />,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-medium ${
            row.original.status === "Active"
              ? "bg-success-surface text-success"
              : row.original.status === "Draft"
              ? "bg-surface-variant text-text-secondary"
              : "bg-error-surface text-error"
          }`}
        >
          {row.original.status}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Link href={`/products/${row.original.id}`} onClick={(e) => e.stopPropagation()}>
            <button className="text-text-tertiary hover:text-primary transition-colors p-1.5 rounded">
              <Edit className="w-4 h-4" />
            </button>
          </Link>
          <button className="text-text-tertiary hover:text-error transition-colors p-1.5 rounded">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Header row */}
      <div className="flex items-center justify-between mb-4" style={{ marginTop: -8 }}>
        <p className="text-text-secondary" style={{ fontSize: 12.5 }}>
          Showing {filtered.length} of {mockProducts.length} products
        </p>
        <div className="flex gap-2">
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2">
            <Upload className="w-3.5 h-3.5" />
            Import CSV
          </button>
          <Link href="/products/new">
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2">
              <Plus className="w-3.5 h-3.5" />
              Add New Product
            </button>
          </Link>
        </div>
      </div>

      {/* Low stock banner */}
      {lowStockProducts.length > 0 && (
        <div
          className="mb-4 flex items-center gap-3"
          style={{
            background: "#FFF8E6",
            borderRadius: 10,
            borderLeft: "4px solid #F59E0B",
            padding: "12px 16px",
          }}
        >
          <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />
          <p className="text-text-primary text-sm flex-1">
            <strong>{lowStockProducts.length} products need restocking</strong> —{" "}
            {lowStockProducts.map((p) => `${p.name} (${p.stock} left)`).join(", ")}
          </p>
          <span className="text-accent-dark font-medium text-xs cursor-pointer flex-shrink-0">
            View Low Stock →
          </span>
        </div>
      )}

      {/* Filters in card */}
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3">
        <SearchInput
          placeholder="Search by name, brand, SKU…"
          value={search}
          onChange={setSearch}
          width="flex-1"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Draft">Draft</option>
          <option value="Out of Stock">Out of Stock</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <DataTable
          columns={columns}
          data={filtered}
          emptyTitle="No products found"
          emptyDescription="Try adjusting your search or filters"
        />
      </div>
    </div>
  );
}
