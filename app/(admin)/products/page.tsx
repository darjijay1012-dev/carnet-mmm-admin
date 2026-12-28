"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ChevronRight, Copy, Download, FileSpreadsheet, ImageIcon, Loader2, Plus, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";

import { ProductImportModal } from "@/components/features/products/product-import-modal";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { EmptyState } from "@/components/shared/empty-state";
import { MoreMenu } from "@/components/shared/more-menu";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import { SearchInput } from "@/components/shared/search-input";
import { Switch } from "@/components/shared/switch";
import { useAdminCategories } from "@/lib/api/categories";
import {
  AdminProduct,
  exportProductsCsv,
  useAdminProducts,
  useDeleteProduct,
  useDuplicateProduct,
  useLowStockProducts,
  useUpdateProduct,
} from "@/lib/api/products";
import { useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";
import { formatINR } from "@/lib/utils/currency";
import { buildProductTemplate, downloadText } from "@/lib/utils/product-csv";

function StockText({ stock, threshold }: { stock: number; threshold: number }) {
  if (stock === 0) return <span className="text-error text-sm font-medium">Sold out</span>;
  return (
    <span className={cn("text-sm", stock <= threshold ? "text-accent-dark font-medium" : "text-text-primary")}>
      {stock <= threshold ? `Only ${stock} left` : `${stock} in stock`}
    </span>
  );
}

function ShownSwitch({ product, disabled }: { product: AdminProduct; disabled?: boolean }) {
  const update = useUpdateProduct(product.id);
  const shown = product.status === "Active";

  const toggle = async () => {
    try {
      await update.mutateAsync({ status: shown ? "Draft" : "Active" });
      toast.success(shown ? `${product.name} is hidden from the app` : `${product.name} is in the app`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
    }
  };

  return (
    <span className="flex items-center gap-2">
      <Switch
        checked={shown}
        onChange={() => toggle()}
        disabled={disabled || update.isPending}
        label={`Show ${product.name} in the app`}
        title={shown ? "Hide it from the app" : "Show it in the app"}
      />
      <span className="text-sm text-text-secondary whitespace-nowrap">{shown ? "In the app" : "Hidden"}</span>
    </span>
  );
}

/** "A4, A5 · Single line, Double line" and colour dots: what it comes in, at a glance. */
function ChoicesLine({ product }: { product: AdminProduct }) {
  const groups = product.optionGroups ?? [];
  if (!groups.length) return null;
  const colours = groups.find((g) => g.key === "color")?.values ?? [];
  const words = groups
    .filter((g) => g.key !== "color")
    .map((g) => (g.values.length > 3 ? `${g.values.length} ${g.label.toLowerCase()}` : g.values.map((v) => v.value).join(", ")))
    .join(" · ");
  return (
    <span className="flex items-center gap-1.5 mt-0.5 text-text-secondary text-xs">
      {words}
      {colours.length > 0 && (
        <span className="inline-flex gap-1">
          {colours.slice(0, 6).map((c) => (
            <span
              key={c.value}
              title={c.value}
              className="w-3 h-3 rounded-full border border-black/10"
              style={{ backgroundColor: c.hex ?? "#8A8F9C" }}
            />
          ))}
        </span>
      )}
    </span>
  );
}

export default function ProductsPage() {
  const router = useRouter();
  const { can } = useCan();
  const canWrite = can("products:write");
  const canDelete = can("products:delete");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] =
    useState<"All" | "Active" | "Draft" | "Out of Stock">("All");
  const [page, setPage] = useState(1);
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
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

  const handleExport = async () => {
    try {
      await exportProductsCsv({
        search: search.trim() || undefined,
        category: categoryFilter === "All" ? undefined : categoryFilter,
        status: statusFilter,
      });
      toast.success("Products downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't download the products");
    }
  };

  const handleDownloadTemplate = () => {
    downloadText(buildProductTemplate(categories.data ?? []), "carnet-products-template.csv");
  };

  const handleDuplicate = async (p: AdminProduct) => {
    try {
      const copy = await duplicate.mutateAsync(p.id);
      toast.success("Copied. Change what is different, then show it in the app.");
      router.push(`/products/${copy.id}`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't copy it");
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(`Deleted ${toDelete.name}`);
      setToDelete(null);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't delete it");
    }
  };

  const low = lowStock.data ?? [];
  const filtering = Boolean(search.trim()) || categoryFilter !== "All" || statusFilter !== "All";
  const select =
    "bg-surface border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary flex-1 sm:flex-none min-w-0";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <SearchInput
          placeholder="Search by name or brand"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="w-full sm:w-auto sm:flex-1 sm:min-w-[200px]"
        />
        {canWrite && (
          <Link
            href="/products/new"
            className="order-first sm:order-none w-full sm:w-auto bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add a product
          </Link>
        )}
        <select
          aria-label="Category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className={select}
        >
          <option value="All">All categories</option>
          {(categories.data ?? []).map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>
        <select
          aria-label="Which products"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          className={select}
        >
          <option value="All">All products</option>
          <option value="Active">In the app</option>
          <option value="Draft">Hidden</option>
          <option value="Out of Stock">Sold out</option>
        </select>
        <MoreMenu
          name="Work with Excel"
          label="Excel"
          icon={FileSpreadsheet}
          items={[
            {
              label: "Download products",
              hint: filtering ? "The ones shown here" : "All of them, to open in Excel",
              icon: Download,
              disabled: exporting,
              onClick: async () => {
                setExporting(true);
                await handleExport();
                setExporting(false);
              },
            },
            ...(canWrite
              ? [
                  { label: "Add many from a file", hint: "Also changes prices and stock", icon: Upload, onClick: () => setImportOpen(true) },
                  { label: "Empty file to fill in", icon: FileSpreadsheet, onClick: handleDownloadTemplate },
                ]
              : []),
          ]}
        />
      </div>

      {low.length > 0 && !filtering && (
        <Link
          href="/inventory?status=Low%20Stock"
          className="flex items-center gap-3 bg-warning-surface rounded-card px-4 min-h-14 py-2 hover:bg-accent-light transition-colors"
        >
          <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
          <span className="text-text-primary text-sm flex-1">
            <strong>{low.length === 1 ? "1 product is running low" : `${low.length} products are running low`}:</strong>{" "}
            {low.slice(0, 3).map((p) => `${p.name} (${p.stock} left)`).join(", ")}
            {low.length > 3 ? "…" : ""}
          </span>
          <ChevronRight className="w-5 h-5 text-text-tertiary flex-shrink-0" />
        </Link>
      )}

      <div className="bg-surface rounded-card shadow-card">
        {products.isLoading ? (
          <p className="py-16 text-center text-text-secondary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading products…
          </p>
        ) : products.isError ? (
          <QueryError detail={products.error.message} onRetry={() => products.refetch()} retrying={products.isFetching} />
        ) : !rows.length ? (
          <EmptyState
            title={filtering ? "No product found" : "No products yet"}
            description={filtering ? "Try fewer letters, or another category." : "Add your first one."}
          />
        ) : (
          <>
            <p className="px-4 pt-3 text-text-secondary text-sm">
              {meta?.total ?? rows.length} product{(meta?.total ?? rows.length) === 1 ? "" : "s"}
            </p>
            <ul className="divide-y divide-divider">
              {rows.map((p) => (
                <li key={p.id} className="flex flex-wrap md:flex-nowrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-surface-variant/30 transition-colors">
                  <Link href={`/products/${p.id}`} className="flex items-center gap-3 flex-1 min-w-[70%] md:min-w-0 group">
                    <span className="w-14 h-14 rounded-lg bg-surface-variant flex items-center justify-center overflow-hidden flex-shrink-0">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-text-tertiary" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-text-primary text-[15px] font-semibold leading-snug group-hover:text-accent-dark">{p.name}</span>
                      <span className="block text-text-secondary text-xs mt-0.5">
                        {p.brand} · {p.category}
                      </span>
                      <ChoicesLine product={p} />
                    </span>
                  </Link>
                  <span className="md:w-28">
                    <span className="text-text-primary text-base font-semibold">{formatINR(p.salePrice)}</span>
                    {p.mrp > p.salePrice && <span className="text-text-secondary text-xs line-through ml-1.5">{formatINR(p.mrp)}</span>}
                  </span>
                  <span className="md:w-28">
                    <StockText stock={p.stock} threshold={p.lowStockThreshold} />
                  </span>
                  <span className="md:w-32">
                    <ShownSwitch product={p} disabled={!canWrite} />
                  </span>
                  <span className="flex items-center gap-1 ml-auto">
                    <Link
                      href={`/products/${p.id}`}
                      className="h-11 px-4 inline-flex items-center rounded-button border border-divider text-text-primary text-sm font-medium hover:bg-surface-variant"
                    >
                      {canWrite ? "Edit" : "View"}
                    </Link>
                    <MoreMenu
                      name={`More for ${p.name}`}
                      items={[
                        ...(canWrite
                          ? [{ label: "Make a copy", hint: "Quick way to add a similar one", icon: Copy, onClick: () => handleDuplicate(p), disabled: duplicate.isPending }]
                          : []),
                        ...(canDelete ? [{ label: "Delete", icon: Trash2, danger: true, onClick: () => setToDelete(p) }] : []),
                      ]}
                    />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        <Pager meta={meta} onPage={setPage} />
      </div>

      <ProductImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          products.refetch();
          lowStock.refetch();
        }}
        categories={categories.data ?? []}
        onExport={handleExport}
      />

      <ConfirmDeleteModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        itemName={toDelete?.name ?? ""}
        itemType="product"
        hint="Not selling it for now? Turn off its switch instead: it is hidden from the app, and you can show it again later."
      />
    </div>
  );
}
