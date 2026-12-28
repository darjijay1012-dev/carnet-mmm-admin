"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Upload, Download, Edit, Trash2, AlertTriangle, Copy, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { useAdminCategories } from "@/lib/api/categories";
import {
  AdminProduct,
  importProductsCsv,
  useAdminProducts,
  useDeleteProduct,
  useDuplicateProduct,
  useLowStockProducts,
  useUpdateProduct,
} from "@/lib/api/products";
import { formatINR } from "@/lib/utils/currency";
import { Switch } from "@/components/shared/switch";

function StockBadge({ stock, threshold }: { stock: number; threshold: number }) {
  if (stock === 0)
    return (
      <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-medium bg-error-surface text-error">
        Out of Stock
      </span>
    );
  if (stock <= threshold)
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

function StatusToggle({ product }: { product: AdminProduct }) {
  const update = useUpdateProduct(product.id);
  const isActive = product.status === "Active";

  const onToggle = async () => {
    const next = isActive ? "Draft" : "Active";
    try {
      await update.mutateAsync({ status: next });
      toast.success(`${product.name} → ${next}`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to update");
    }
  };

  return (
    <Switch checked={isActive} onChange={() => onToggle()} disabled={update.isPending} label="Product active" title={isActive ? "Deactivate product" : "Activate product"} />
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] =
    useState<"All" | "Active" | "Draft" | "Out of Stock">("All");
  const [page, setPage] = useState(1);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);

  const products = useAdminProducts({
    search: search.trim() || undefined,
    category: categoryFilter === "All" ? undefined : categoryFilter,
    status: statusFilter === "All" ? undefined : statusFilter,
    page,
    limit: 20,
  });
  const lowStock = useLowStockProducts();
  const categories = useAdminCategories();
  const remove = useDeleteProduct();
  const duplicate = useDuplicateProduct();

  const rows = products.data?.data ?? [];
  const meta = products.data?.meta;

  const handleImport = async (file: File) => {
    setImporting(true);
    try {
      const result = await importProductsCsv(file);
      if (result.imported > 0) {
        toast.success(
          `Imported ${result.imported} product${result.imported === 1 ? "" : "s"}` +
            (result.failed ? ` · ${result.failed} skipped` : ""),
        );
      } else {
        toast.error(
          result.failed
            ? `No products imported · ${result.failed} rows had errors`
            : "Nothing to import — the file had no data rows",
        );
      }
      // Surface the first couple of row errors so the admin can fix the file.
      if (result.errors?.length) {
        const preview = result.errors
          .slice(0, 2)
          .map((e) => `Row ${e.row}: ${e.message}`)
          .join("\n");
        toast.error(preview, { duration: 6000 });
      }
      products.refetch();
    } catch (err) {
      toast.error((err as Error).message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  // Bulk-insert template. Images are intentionally omitted — admins add them
  // per product afterwards via the edit screen (the import only seeds records).
  const handleDownloadTemplate = () => {
    const headers = [
      "name",
      "brand",
      "sku",
      "slug",
      "category",
      "mrp",
      "salePrice",
      "stock",
      "lowStockThreshold",
    ];
    const sample = [
      "Classmate Spiral Notebook A5",
      "Classmate",
      "CM-A5-001",
      "classmate-spiral-notebook-a5",
      "Notebooks",
      "120",
      "85",
      "50",
      "5",
    ];
    const csv = `﻿${headers.join(",")}\r\n${sample.join(",")}\r\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "carnet-products-template.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDuplicate = async (p: AdminProduct) => {
    try {
      const copy = await duplicate.mutateAsync(p.id);
      toast.success(`Duplicated as ${copy.name}`);
    } catch (err) {
      toast.error((err as Error).message || "Duplicate failed");
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(`Deleted ${toDelete.name}`);
      setToDelete(null);
    } catch (err) {
      toast.error((err as Error).message || "Delete failed");
    }
  };

  const columns: ColumnDef<AdminProduct>[] = [
    {
      id: "product",
      header: "Product",
      cell: ({ row }) => (
        <div>
          <p className="text-text-primary text-sm font-medium">{row.original.name}</p>
          <p className="text-text-tertiary text-xs">{row.original.brand}</p>
          {row.original.hasColors && (
            <p className="flex items-center gap-1 mt-1 text-text-tertiary text-xs">
              {row.original.variants.slice(0, 6).map((v) => (
                <span
                  key={v.id ?? v.value}
                  title={`${v.value}: ${v.stock} in stock`}
                  className="w-3 h-3 rounded-full border border-black/10"
                  style={{ backgroundColor: v.colorHex ?? "#8A8F9C" }}
                />
              ))}
              <span className="ml-0.5">
                {row.original.variants.length} {row.original.variants.length === 1 ? "colour" : "colours"}
              </span>
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "sku",
      header: "SKU",
      cell: ({ row }) => (
        <span className="text-text-tertiary text-xs font-mono">{row.original.sku ?? "—"}</span>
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
      cell: ({ row }) => (
        <StockBadge stock={row.original.stock} threshold={row.original.lowStockThreshold} />
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      size: 130,
      cell: ({ row }) => (
        <div className="flex items-center gap-2 min-w-[110px]">
          <StatusToggle product={row.original} />
          <span className="text-xs text-text-secondary whitespace-nowrap">{row.original.status}</span>
        </div>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Link href={`/products/${row.original.id}`} onClick={(e) => e.stopPropagation()}>
            <button className="text-text-tertiary hover:text-primary transition-colors p-1.5 rounded" title="Edit">
              <Edit className="w-4 h-4" />
            </button>
          </Link>
          <button
            onClick={() => handleDuplicate(row.original)}
            disabled={duplicate.isPending}
            className="text-text-tertiary hover:text-accent transition-colors p-1.5 rounded"
            title="Duplicate (POST /v1/admin/products/:id/duplicate)"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={() => setToDelete(row.original)}
            className="text-text-tertiary hover:text-error transition-colors p-1.5 rounded"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4 -mt-2">
        <p className="text-text-secondary text-[12.5px]">
          {products.isLoading
            ? "Loading…"
            : `Showing ${rows.length} of ${meta?.total ?? rows.length} products`}
        </p>
        <div className="flex gap-2">
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImport(f);
              e.target.value = "";
            }}
          />
          <button
            onClick={handleDownloadTemplate}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2"
            title="Download the CSV template for bulk product import"
          >
            <Download className="w-3.5 h-3.5" />
            Template
          </button>
          <button
            onClick={() => fileInput.current?.click()}
            disabled={importing}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2 disabled:opacity-50"
            title="Bulk-insert products from a CSV file, then add images per product"
          >
            <Upload className="w-3.5 h-3.5" />
            {importing ? "Importing…" : "Import CSV"}
          </button>
          <Link href="/products/new">
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2">
              <Plus className="w-3.5 h-3.5" />
              Add New Product
            </button>
          </Link>
        </div>
      </div>

      {!lowStock.isLoading && (lowStock.data ?? []).length > 0 && (
        <div className="mb-4 flex items-center gap-3 bg-warning-surface rounded-input border-l-4 border-warning px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />
          <p className="text-text-primary text-sm flex-1">
            <strong>{(lowStock.data ?? []).length} products need restocking</strong> —{" "}
            {(lowStock.data ?? []).slice(0, 3).map((p) => `${p.name} (${p.stock} left)`).join(", ")}
            {(lowStock.data ?? []).length > 3 ? "…" : ""}
          </p>
          <Link href="/inventory" className="text-accent-dark font-medium text-xs flex-shrink-0">
            View Low Stock →
          </Link>
        </div>
      )}

      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3">
        <SearchInput
          placeholder="Search by name, brand, SKU…"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="flex-1"
        />
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
        >
          <option value="All">All Categories</option>
          {(categories.data ?? []).map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Draft">Draft</option>
          <option value="Out of Stock">Out of Stock</option>
        </select>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {products.isLoading && rows.length === 0 ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading products…
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={rows}
              error={products.isError ? products.error : undefined}
              isLoading={products.isLoading}
              isRetrying={products.isFetching}
              onRetry={() => products.refetch()}
              emptyTitle="No products found"
              emptyDescription="Try adjusting your search or filters"
            />
            {meta && (meta.totalPages ?? 1) > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-divider">
                <span className="text-xs text-text-tertiary">
                  Page {meta.page ?? 1} of {meta.totalPages ?? 1} · {meta.total ?? 0} total
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={(meta.page ?? 1) <= 1}
                    className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
                  >
                    Prev
                  </button>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={(meta.page ?? 1) >= (meta.totalPages ?? 1)}
                    className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDeleteModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        itemName={toDelete?.name ?? ""}
        itemType="product"
      />
    </div>
  );
}
