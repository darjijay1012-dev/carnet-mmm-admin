import { useQuery } from "@tanstack/react-query";

import { useBulkOrdersNewCount } from "./bulk-orders";
import { get, getPaged } from "./client";
import { useDashboardSummary } from "./dashboard";

export interface TodoItem {
  key: string;
  count: number;
  /** "2 new orders to confirm" without the number. */
  text: string;
  href: string;
}

const say = (n: number, one: string, many: string) => (n === 1 ? one : many);

/**
 * What is waiting for the shop owner right now, most urgent first. Each part
 * needs its own permission, so staff see only what they can act on.
 */
export function useTodo(can: (need: string) => boolean): { items: TodoItem[]; isLoading: boolean } {
  const orders = can("orders:read");
  const returns = can("returns:read");
  const inbox = can("inbox:read");
  const stock = can("inventory:read");

  // Same keys as the menu's badges, so nothing is fetched twice.
  const counts = useQuery({
    queryKey: ["admin", "orders", "counts"],
    queryFn: () => get<Record<string, number>>("/admin/orders/counts"),
    refetchInterval: 60_000,
    enabled: orders,
  });
  const unread = useQuery({
    queryKey: ["admin", "inbox", "unread-count"],
    queryFn: () => get<{ count: number }>("/admin/inbox/unread-count"),
    refetchInterval: 30_000,
    enabled: inbox,
  });
  const bulk = useBulkOrdersNewCount(orders);
  const asked = useQuery({
    queryKey: ["admin", "returns", "waiting"],
    queryFn: async () =>
      (await getPaged<unknown[]>("/admin/returns", { params: { status: "requested", page: 1, limit: 1 } })).meta?.total ?? 0,
    refetchInterval: 60_000,
    enabled: returns,
  });
  const summary = useDashboardSummary();

  const c = counts.data ?? {};
  const all: TodoItem[] = [
    { key: "new", count: orders ? (c.Placed ?? 0) : 0, text: say(c.Placed ?? 0, "new order to confirm", "new orders to confirm"), href: "/orders?status=Placed" },
    { key: "pack", count: orders ? (c.Confirmed ?? 0) : 0, text: say(c.Confirmed ?? 0, "order to pack", "orders to pack"), href: "/orders?status=Confirmed" },
    { key: "send", count: orders ? (c.Packed ?? 0) : 0, text: say(c.Packed ?? 0, "parcel to send", "parcels to send"), href: "/orders?status=Packed" },
    { key: "bulk", count: orders ? (bulk.data?.count ?? 0) : 0, text: say(bulk.data?.count ?? 0, "bulk order to answer", "bulk orders to answer"), href: "/bulk-orders" },
    { key: "returns", count: returns ? (asked.data ?? 0) : 0, text: say(asked.data ?? 0, "return to answer", "returns to answer"), href: "/returns" },
    { key: "inbox", count: inbox ? (unread.data?.count ?? 0) : 0, text: say(unread.data?.count ?? 0, "message to answer", "messages to answer"), href: "/inbox" },
    { key: "stock", count: stock ? (summary.data?.lowStockCount ?? 0) : 0, text: say(summary.data?.lowStockCount ?? 0, "item running low", "items running low"), href: "/inventory?status=Low%20Stock" },
  ];
  return {
    items: all.filter((i) => i.count > 0),
    isLoading: counts.isLoading || unread.isLoading || asked.isLoading || summary.isLoading,
  };
}
