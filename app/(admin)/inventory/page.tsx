"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import {
  exportInventory,
  importInventoryCsv,
  InventoryRow,
  useInventory,
  useUpdateInventoryStock,
} from "@/lib/api/inventory";
import { formatDate } from "@/lib/utils/date";
import { useCan } from "@/lib/hooks/use-can";

const STATUS_TABS: { label: string; value: "All" | "In Stock" | "Low Stock" | "Out of Stock" }[] = [
  { label: "All", value: "All" },
  { label: "In Stock", value: "In Stock" },
  { label: "Low Stock", value: "Low Stock" },
  { label: "Out of Stock", value: "Out of Stock" },
];

/** Stock of a product, or of one of its colours when `color` is given. */
function StockEditor({
  row,
  color,
  canWrite,
}: {
  row: InventoryRow;
  color?: NonNullable<InventoryRow["colors"]>[number];
  canWrite: boolean;
}) {
  const stock = color ? color.stock : row.stock;
  const label = color ? `${row.name} (${color.name})` : row.name;
  const [val, setVal] = useState(String(stock));
  const update = useUpdateInventoryStock();

  useEffect(() => {
    setVal(String(stock));
  }, [stock]);

  if (!canWrite) return <span className="text-sm text-text-primary">{stock}</span>;

  const commit = async () => {
    const trimmed = val.trim();
    // Clearing the box is not "set to 0": put the saved value back.
    if (trimmed === "") {
      setVal(String(stock));
      return;
    }
    const n = Number(trimmed);
    if (!Number.isInteger(n) || n < 0) {
      toast.error("Stock must be a whole number, 0 or more");
      setVal(String(stock));
      return;
    }
    if (n === stock) return;
    try {
      await update.mutateAsync({ productId: row.productId, variantId: color?.id, stock: n });
      toast.success(`${label} → ${n} units`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to update stock");
      setVal(String(stock));
    }
  };

  return (
    <input
      type="number"
      min={0}
      step={1}
      inputMode="numeric"
      aria-label={`Stock for ${label}`}
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") setVal(String(stock));
      }}
      disabled={update.isPending}
      className="bg-surface-variant border border-divider rounded-input h-8 px-2 text-sm text-text-primary w-20 focus:outline-none focus:border-primary disabled:opacity-50"
    />
  );
}

const STATUS_VALUES = ["All", "In Stock", "Low Stock", "Out of Stock"] as const;

export default function InventoryPage() {
  const { can } = useCan();
  const canWrite = can("inventory:write");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"All" | "In Stock" | "Low Stock" | "Out of Stock">("All");

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("status");
    const match = STATUS_VALUES.find((v) => v === fromUrl);
    if (match) setStatus(match);
  }, []);
  const [page, setPage] = useState(1);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const inv = useInventory({
    search: search.trim() || undefined,
    status,
    page,
    limit: 25,
  });
  const rows = inv.data?.data ?? [];
  const meta = inv.data?.meta;

  const handleImport = async (file: File) => {
    setImporting(true);
    try {
      const result = await importInventoryCsv(file);
      if (result.failed > 0) {
        const first = result.errors
          .slice(0, 3)
          .map((e) => `row ${e.row}: ${e.message}`)
          .join("; ");
        toast.error(
          `Updated ${result.imported}, ${result.failed} skipped — ${first}${result.errors.length > 3 ? "…" : ""}`,
          { duration: 8000 },
        );
      } else {
        toast.success(`Updated stock for ${result.imported} product${result.imported === 1 ? "" : "s"}`);
      }
      inv.refetch();
    } catch (err) {
      toast.error((err as Error).message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportInventory({
        search: search.trim() || undefined,
        status,
      });
      toast.success("Export downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Export failed");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-surface rounded-card shadow-card p-3 flex items-center gap-2 flex-wrap">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? "bg-primary text-white"
                  : "bg-surface text-text-primary border border-divider"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
        <SearchInput
          placeholder="Search by name or SKU…"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="flex-1 min-w-[200px]"
        />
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
        {canWrite && (
          <button
            onClick={() => fileInput.current?.click()}
            disabled={importing}
            title="CSV with columns sku,stock"
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-3 hover:bg-surface-variant transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            {importing ? "Importing…" : "Import CSV"}
          </button>
        )}
        <button
          onClick={handleExport}
          disabled={exporting}
          className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-3 hover:bg-surface-variant transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {inv.isLoading && rows.length === 0 ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading inventory…
          </div>
        ) : inv.isError ? (
          <div className="py-12 text-center">
            <p className="text-sm text-error mb-3">
              {(inv.error as Error)?.message || "Couldn't load inventory"}
            </p>
            <button
              onClick={() => inv.refetch()}
              className="border border-divider text-text-primary text-sm rounded-button h-9 px-4 hover:bg-surface-variant"
            >
              Try again
            </button>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title="No inventory rows" description="Try a different filter or import a CSV." />
        ) : (
          <table className="w-full border-collapse">
            <thead className="bg-surface-variant">
              <tr>
                {["Product", "SKU", "Category", "Current Stock", "Threshold", "Status", "Last Restocked"].map((h) => (
                  <th
                    key={h}
                    className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-4 h-11 border-b border-divider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.productId} className="border-b border-divider h-[52px] hover:bg-surface-variant/30">
                  <td className="px-4 text-sm text-text-primary">{row.name}</td>
                  <td className="px-4 text-xs font-mono text-text-tertiary">{row.sku ?? "—"}</td>
                  <td className="px-4 text-sm text-text-secondary">{row.category ?? "—"}</td>
                  <td className="px-4">
                    {row.colors?.length ? (
                      <div className="flex flex-col gap-1.5 py-2">
                        {row.colors.map((c) => (
                          <div key={c.id} className="flex items-center gap-2">
                            <StockEditor row={row} color={c} canWrite={canWrite} />
                            <span
                              className="w-3 h-3 rounded-full border border-black/10 flex-shrink-0"
                              style={{ backgroundColor: c.colorHex ?? "#8A8F9C" }}
                            />
                            <span className="text-xs text-text-secondary">{c.name}</span>
                          </div>
                        ))}
                        <span className="text-xs text-text-tertiary">{row.stock} in all</span>
                      </div>
                    ) : (
                      <StockEditor row={row} canWrite={canWrite} />
                    )}
                  </td>
                  <td className="px-4 text-sm text-text-secondary">{row.lowStockThreshold}</td>
                  <td className="px-4">
                    <span
                      className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-medium ${
                        row.status === "Out of Stock"
                          ? "bg-error-surface text-error"
                          : row.status === "Low Stock"
                          ? "bg-warning-surface text-warning"
                          : row.status === "Draft"
                          ? "bg-surface-variant text-text-secondary"
                          : "bg-success-surface text-success"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 text-xs text-text-tertiary">
                    {row.lastRestocked ? formatDate(row.lastRestocked) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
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
      </div>
    </div>
  );
}
