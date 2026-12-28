"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, ImageIcon, Loader2, Upload } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import { MoreMenu } from "@/components/shared/more-menu";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import {
  exportInventory,
  importInventoryCsv,
  InventoryRow,
  useInventory,
  useUpdateInventoryStock,
} from "@/lib/api/inventory";
import { cn } from "@/lib/utils/cn";
import { useCan } from "@/lib/hooks/use-can";

const STATUS_TABS: { label: string; value: "All" | "In Stock" | "Low Stock" | "Out of Stock" }[] = [
  { label: "All", value: "All" },
  { label: "Running low", value: "Low Stock" },
  { label: "Sold out", value: "Out of Stock" },
  { label: "Enough", value: "In Stock" },
];

/** Stock of a product, or of one of its sizes / colours when `choice` is given. */
function StockEditor({
  row,
  choice,
  canWrite,
}: {
  row: InventoryRow;
  choice?: NonNullable<InventoryRow["choices"]>[number];
  canWrite: boolean;
}) {
  const stock = choice ? choice.stock : row.stock;
  const label = choice ? `${row.name} (${choice.name})` : row.name;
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
      await update.mutateAsync({ productId: row.productId, variantId: choice?.id, stock: n });
      toast.success(`Saved: ${label}, ${n}`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save the stock");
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
      className="bg-surface-variant border border-divider rounded-input h-11 px-2 text-base text-center text-text-primary w-20 focus:outline-none focus:border-primary disabled:opacity-50"
    />
  );
}

const FEW = 4;

/** Stock of every size / colour; a long list opens on request. */
function ChoiceStocks({
  row,
  choices,
  canWrite,
}: {
  row: InventoryRow;
  choices: NonNullable<InventoryRow["choices"]>;
  canWrite: boolean;
}) {
  const [all, setAll] = useState(choices.length <= FEW + 1);
  const shown = all ? choices : choices.slice(0, FEW);
  return (
    <div className="flex flex-col gap-1.5">
      {shown.map((c) => (
        <div key={c.id} className="flex items-center gap-2">
          <StockEditor row={row} choice={c} canWrite={canWrite} />
          {c.colorHex && (
            <span className="w-3 h-3 rounded-full border border-black/10 flex-shrink-0" style={{ backgroundColor: c.colorHex }} />
          )}
          <span className={cn("text-sm", c.stock === 0 ? "text-error" : "text-text-primary")}>{c.name}</span>
        </div>
      ))}
      <span className="text-sm text-text-secondary">
        {row.stock} in all
        {!all && (
          <button type="button" onClick={() => setAll(true)} className="h-11 px-2 ml-1 text-primary font-medium hover:underline">
            Show {choices.length - FEW} more
          </button>
        )}
      </span>
    </div>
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
      toast.error((err as Error).message || "Couldn't read the file");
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
      toast.success("Downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't download");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-text-secondary text-sm">
        {canWrite ? "Type the new number and press Enter. It is saved at once." : "How many of each item there are."}
      </p>

      <div className="flex gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Which items">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            aria-pressed={status === tab.value}
            onClick={() => {
              setStatus(tab.value);
              setPage(1);
            }}
            className={cn(
              "h-11 px-4 rounded-pill text-sm font-medium whitespace-nowrap transition-colors",
              status === tab.value ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider hover:border-primary",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <SearchInput
          placeholder="Search by name"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="flex-1"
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
        <MoreMenu
          name="Work with Excel"
          label="Excel"
          icon={FileSpreadsheet}
          items={[
            { label: "Download the stock list", hint: "Opens in Excel", icon: Download, onClick: handleExport, disabled: exporting },
            ...(canWrite
              ? [
                  {
                    label: "Upload a changed list",
                    hint: "A CSV file with two columns: sku and stock",
                    icon: Upload,
                    onClick: () => fileInput.current?.click(),
                    disabled: importing,
                  },
                ]
              : []),
          ]}
        />
      </div>

      <div className="bg-surface rounded-card shadow-card">
        {inv.isLoading ? (
          <p className="py-16 text-center text-text-secondary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading stock…
          </p>
        ) : inv.isError ? (
          <QueryError detail={(inv.error as Error)?.message} onRetry={() => inv.refetch()} retrying={inv.isFetching} />
        ) : !rows.length ? (
          <EmptyState
            title={search ? "No item found" : status === "Low Stock" ? "Nothing is running low" : status === "Out of Stock" ? "Nothing is sold out" : "No items"}
          />
        ) : (
          <ul className="divide-y divide-divider">
            {rows.map((row) => (
              <li key={row.productId} className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-3 px-4 py-3">
                <span className="w-14 h-14 rounded-lg bg-surface-variant flex items-center justify-center overflow-hidden flex-shrink-0">
                  {row.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-text-tertiary" />
                  )}
                </span>
                <span className="flex-1 min-w-[60%] sm:min-w-0">
                  <span className="block text-text-primary text-[15px] font-semibold leading-snug">{row.name}</span>
                  <span className="flex items-center gap-2 mt-1 text-xs flex-wrap">
                    {row.status === "Out of Stock" ? (
                      <span className="text-error font-medium">Sold out</span>
                    ) : row.status === "Low Stock" ? (
                      <span className="text-accent-dark font-medium">Running low</span>
                    ) : row.status === "Draft" ? (
                      <span className="text-text-secondary">Hidden from the app</span>
                    ) : (
                      <span className="text-success font-medium">Enough</span>
                    )}
                    <span className="text-text-secondary">You are warned at {row.lowStockThreshold}</span>
                  </span>
                </span>
                <span className="w-full sm:w-72">
                  {row.choices?.length ? (
                    <ChoiceStocks row={row} choices={row.choices} canWrite={canWrite} />
                  ) : (
                    <StockEditor row={row} canWrite={canWrite} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Pager meta={meta} onPage={setPage} />
      </div>
    </div>
  );
}
