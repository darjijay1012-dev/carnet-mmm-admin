import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getPaged, patch } from "./client";

/** cod.validation.js / codCollection.model.js: Pending | Collected | Failed */
export type CodStatus = "Pending" | "Collected" | "Failed";

export interface CodOrderRow {
  /** Order _id — the key for /admin/cod/:orderId/confirm-collection. */
  id: string;
  orderNumber: string;
  customer: string;
  address: string;
  /** Amount due on delivery. */
  total: number;
  status: CodStatus;
  /** Amount actually collected, once confirmed. */
  collected: number | null;
  collectedAt?: string | null;
  agent?: string | null;
  placedAt: string;
}

/** Shape cod.service.js `toRow` returns. */
interface RawCodRow {
  id?: string;
  orderId: string;
  orderNumber?: string;
  customer?: string;
  address?: string;
  amount?: number;
  agent?: string | null;
  collectionStatus?: string;
  collected?: number | null;
  collectedAt?: string | null;
  date?: string;
}

function toCodRow(r: RawCodRow): CodOrderRow {
  const status = (["Pending", "Collected", "Failed"] as const).find(
    (s) => s.toLowerCase() === String(r.collectionStatus ?? "").toLowerCase(),
  );
  return {
    id: r.orderId ?? r.id ?? "",
    orderNumber: r.orderNumber ?? r.orderId ?? "",
    customer: r.customer && r.customer !== "—" ? r.customer : "—",
    address: r.address ?? "",
    total: Number(r.amount ?? 0),
    status: status ?? "Pending",
    collected: r.collected ?? null,
    collectedAt: r.collectedAt ?? null,
    agent: r.agent && r.agent !== "Unassigned" ? r.agent : null,
    placedAt: r.date ?? "",
  };
}

export interface CodListArgs {
  status?: CodStatus | "all";
  search?: string;
  page?: number;
  limit?: number;
}

export function useCodOrders(args: CodListArgs) {
  return useQuery({
    queryKey: ["admin", "cod", "orders", args],
    queryFn: async () => {
      const res = await getPaged<RawCodRow[]>("/admin/cod/orders", {
        params: {
          ...args,
          // "all" isn't a value the API filters on — omit it.
          status: args.status && args.status !== "all" ? args.status : undefined,
        },
      });
      return { ...res, data: (res.data ?? []).map(toCodRow) };
    },
    placeholderData: keepPreviousData,
  });
}

export function useMarkCodCollected() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { orderId: string; amount: number; note?: string }) =>
      toCodRow(
        await patch<RawCodRow>(`/admin/cod/${encodeURIComponent(input.orderId)}/confirm-collection`, {
          amount: input.amount,
          ...(input.note ? { note: input.note } : {}),
        }),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "cod"] });
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export function useRetryCodCollection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) =>
      toCodRow(await patch<RawCodRow>(`/admin/cod/${encodeURIComponent(orderId)}/retry`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "cod"] }),
  });
}

/** cod.service.js `summary` */
export interface CodSummary {
  codOrdersToday: number;
  cashCollectedToday: number;
  pendingCollection: number;
  conversionRate: number;
  thisMonth: number;
}

export function useCodSummary() {
  return useQuery({
    queryKey: ["admin", "cod", "summary"],
    queryFn: async () => {
      const resp = await getPaged<Partial<CodSummary>>("/admin/cod/summary");
      const d = resp.data ?? {};
      return {
        codOrdersToday: Number(d.codOrdersToday ?? 0),
        cashCollectedToday: Number(d.cashCollectedToday ?? 0),
        pendingCollection: Number(d.pendingCollection ?? 0),
        conversionRate: Number(d.conversionRate ?? 0),
        thisMonth: Number(d.thisMonth ?? 0),
      } satisfies CodSummary;
    },
    refetchInterval: 60_000,
  });
}
