"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Download, ImageIcon, ListChecks, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";

import { BulkBadge } from "@/components/features/orders/bulk-order-card";
import { NextStepButton } from "@/components/features/orders/next-step-button";
import { EmptyState } from "@/components/shared/empty-state";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { MoreMenu } from "@/components/shared/more-menu";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import { SearchInput } from "@/components/shared/search-input";
import { StatusChip } from "@/components/shared/status-chip";
import {
  ADMIN_ORDER_STATUSES,
  AdminOrderListRow,
  AdminOrderStatus,
  exportOrders,
  useAdminOrderCounts,
  useAdminOrders,
  useBulkUpdateOrderStatus,
} from "@/lib/api/orders";
import { useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";
import { formatINR } from "@/lib/utils/currency";
import { formatWhen } from "@/lib/utils/date";
import { orderStatusLabel, statusWords } from "@/lib/utils/order-status";

type FilterTab = "All" | AdminOrderStatus;

const TABS: FilterTab[] = [
  "All",
  "Placed",
  "Confirmed",
  "Packed",
  "Dispatched",
  "Out for Delivery",
  "Delivered",
  "Return Requested",
  "Cancelled",
];
/** Only these wait for the owner, so only these show how many there are. */
const WAITING: FilterTab[] = ["Placed", "Confirmed", "Packed"];

/** "Vision Long Book (A4 · Blue)" and how many more: what to take off the shelf. */
function itemsLine(o: AdminOrderListRow): string {
  const [first, ...rest] = o.items ?? [];
  if (!first) return `${o.itemCount} item${o.itemCount === 1 ? "" : "s"}`;
  const name = `${first.qty > 1 ? `${first.qty} × ` : ""}${first.name}${first.variant ? ` (${first.variant})` : ""}`;
  return rest.length ? `${name} and ${rest.length} more` : name;
}

function OrderRow({
  order,
  canWrite,
  picking,
  picked,
  onPick,
}: {
  order: AdminOrderListRow;
  canWrite: boolean;
  picking: boolean;
  picked: boolean;
  onPick: () => void;
}) {
  const photo = order.items?.[0]?.imageUrl;
  return (
    <li className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-3 px-4 py-3.5 hover:bg-surface-variant/30 transition-colors">
      {picking && (
        <input
          type="checkbox"
          aria-label={`Select ${order.id}`}
          checked={picked}
          onChange={onPick}
          className="w-5 h-5 accent-accent flex-shrink-0"
        />
      )}
      <Link href={`/orders/${order.id}`} className="flex items-center gap-3 flex-1 min-w-[60%] sm:min-w-0 group">
        <span className="w-14 h-14 rounded-lg bg-surface-variant flex items-center justify-center overflow-hidden flex-shrink-0">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-text-tertiary" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-text-primary text-[15px] font-semibold truncate group-hover:text-accent-dark">
            {order.customer}
            {order.city && <span className="font-normal text-text-secondary"> · {order.city}</span>}
          </span>
          <span className="block text-text-primary text-sm truncate">{itemsLine(order)}</span>
          <span className="block text-text-secondary text-xs mt-0.5">
            {order.id} · {formatWhen(order.date)}
            {order.orderType === "bulk" && <BulkBadge />}
            {order.isTest && (
              <span
                title="Test order: never sent, not counted in sales"
                className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-pill bg-warning text-white"
              >
                TEST
              </span>
            )}
          </span>
        </span>
      </Link>
      <span className="sm:w-28 sm:text-right">
        <span className="block text-text-primary text-base font-semibold">
          {formatINR(order.total, order.orderType === "bulk" ? 2 : 0)}
        </span>
        <span className="block text-text-secondary text-xs">
          {order.paymentMethod === "COD" ? "Cash on delivery" : `Online · ${order.paymentMethod}`}
        </span>
      </span>
      <span className="sm:w-32 flex sm:justify-center">
        <StatusChip status={orderStatusLabel(order)} />
      </span>
      <span className="ml-auto sm:w-44 flex justify-end">{canWrite && !picking && <NextStepButton order={order} />}</span>
    </li>
  );
}

function OrdersList() {
  const params = useSearchParams();
  const [tab, setTab] = useState<FilterTab>("All");
  const [search, setSearch] = useState("");
  const [datesOpen, setDatesOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<AdminOrderStatus>("Confirmed");
  const [exporting, setExporting] = useState(false);
  const { can } = useCan();
  const canWrite = can("orders:write");
  const canExport = can("orders:export");

  // From the home page ("2 new orders") and the search box at the top.
  const wantedStatus = params.get("status");
  const wantedSearch = params.get("search");
  useEffect(() => {
    setTab(TABS.find((t) => t === wantedStatus) ?? "All");
    setSearch(wantedSearch ?? "");
    setPage(1);
  }, [wantedStatus, wantedSearch]);

  const filters = {
    status: tab,
    search: search.trim() || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };
  const orders = useAdminOrders({ ...filters, page, limit: 20 });
  const counts = useAdminOrderCounts();
  const bulk = useBulkUpdateOrderStatus();
  const rows = orders.data?.data ?? [];

  const stopPicking = () => {
    setPicking(false);
    setPicked(new Set());
  };
  const pick = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const allPicked = rows.length > 0 && rows.every((r) => picked.has(r.id));

  const download = async () => {
    setExporting(true);
    try {
      await exportOrders(filters);
      toast.success("Downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't download");
    } finally {
      setExporting(false);
    }
  };

  const saveBulk = async () => {
    try {
      const r = await bulk.mutateAsync({ ids: Array.from(picked), status: bulkStatus });
      const left = r.errors.length;
      if (left) toast.error(`${r.modified} changed, ${left} couldn't be changed`);
      else toast.success(`${r.modified} order${r.modified === 1 ? "" : "s"} changed`);
      setBulkOpen(false);
      stopPicking();
    } catch (err) {
      toast.error((err as Error).message || "Couldn't change them");
    }
  };

  const dateField = (label: string, value: string, set: (v: string) => void) => (
    <label className="flex items-center gap-2 text-sm text-text-secondary">
      {label}
      <input
        type="date"
        value={value}
        onChange={(e) => {
          set(e.target.value);
          setPage(1);
        }}
        className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
      />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0 lg:flex-wrap" role="group" aria-label="Which orders">
        {TABS.map((t) => {
          const n = WAITING.includes(t) ? (counts.data?.[t] ?? 0) : 0;
          const on = tab === t;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
              className={cn(
                "h-11 px-4 rounded-pill text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 transition-colors",
                on ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider hover:border-primary",
              )}
            >
              {t === "Return Requested" ? "Returns" : statusWords(t)}
              {n > 0 && (
                <span className={cn("min-w-5 px-1.5 rounded-pill text-xs font-semibold", on ? "bg-white/20" : "bg-accent-light text-accent-dark")}>
                  {n}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <SearchInput
          placeholder="Search by order number, name, phone or town"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="flex-1 min-w-[200px]"
        />
        <MoreMenu
          name="More for orders"
          label="More"
          items={[
            { label: datesOpen ? "Hide dates" : "Choose dates", icon: CalendarDays, onClick: () => setDatesOpen((v) => !v) },
            ...(canWrite
              ? [{ label: "Change several at once", icon: ListChecks, onClick: () => setPicking(true) }]
              : []),
            ...(canExport
              ? [{ label: "Download this list", hint: "Opens in Excel", icon: Download, onClick: download, disabled: exporting }]
              : []),
          ]}
        />
      </div>

      {(datesOpen || dateFrom || dateTo) && (
        <div className="bg-surface rounded-card shadow-card p-3 flex items-center gap-4 flex-wrap">
          {dateField("From", dateFrom, setDateFrom)}
          {dateField("To", dateTo, setDateTo)}
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
                setPage(1);
              }}
              className="h-11 px-3 text-sm font-medium text-primary hover:underline"
            >
              All dates
            </button>
          )}
        </div>
      )}

      {picking && (
        <div className="bg-primary text-white rounded-card px-4 py-3 flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="w-5 h-5 accent-accent"
              checked={allPicked}
              onChange={() => setPicked(allPicked ? new Set() : new Set(rows.map((r) => r.id)))}
            />
            All on this page
          </label>
          <span className="text-sm font-medium flex-1">{picked.size ? `${picked.size} selected` : "Tick the orders to change"}</span>
          <button
            type="button"
            disabled={!picked.size}
            onClick={() => setBulkOpen(true)}
            className="h-11 px-4 bg-accent text-text-primary text-sm font-semibold rounded-button disabled:opacity-40"
          >
            Change their status
          </button>
          <button type="button" onClick={stopPicking} aria-label="Stop selecting" className="w-11 h-11 flex items-center justify-center rounded-button hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="bg-surface rounded-card shadow-card">
        {orders.isLoading ? (
          <p className="py-16 text-center text-text-secondary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading orders…
          </p>
        ) : orders.isError ? (
          <QueryError detail={orders.error.message} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
        ) : !rows.length ? (
          <EmptyState
            title={search || dateFrom || dateTo ? "No order found" : tab === "All" ? "No orders yet" : "Nothing here right now"}
            description={search ? "Try only the number, or part of the name." : undefined}
          />
        ) : (
          <ul className="divide-y divide-divider">
            {rows.map((o) => (
              <OrderRow key={o.id} order={o} canWrite={canWrite} picking={picking} picked={picked.has(o.id)} onPick={() => pick(o.id)} />
            ))}
          </ul>
        )}
        <Pager meta={orders.data?.meta} onPage={setPage} />
      </div>

      <ModalWrapper
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title={`Change ${picked.size} order${picked.size === 1 ? "" : "s"}`}
        width="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setBulkOpen(false)}
              className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveBulk}
              disabled={bulk.isPending}
              className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 disabled:opacity-60"
            >
              {bulk.isPending ? "Saving…" : "Change them"}
            </button>
          </>
        }
      >
        <label className="block">
          <span className="block text-text-secondary text-sm font-medium mb-2">Change them all to</span>
          <select
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value as AdminOrderStatus)}
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary w-full focus:outline-none focus:border-primary"
          >
            {ADMIN_ORDER_STATUSES.filter((s) => s !== "Return Requested").map((s) => (
              <option key={s} value={s}>
                {statusWords(s)}
              </option>
            ))}
          </select>
        </label>
        <p className="text-text-secondary text-sm mt-4">
          {bulkStatus === "Cancelled"
            ? "Orders paid online are refunded in full, and the items go back into stock."
            : "Each customer gets a message about it."}
        </p>
      </ModalWrapper>
    </div>
  );
}

export default function OrdersPage() {
  // useSearchParams needs a Suspense boundary in the app router.
  return (
    <Suspense fallback={null}>
      <OrdersList />
    </Suspense>
  );
}
