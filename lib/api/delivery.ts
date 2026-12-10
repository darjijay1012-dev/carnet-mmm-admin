import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getPaged } from "./client";
import { toApiStatus } from "./status-param";

/** delivery.validation.js enum: All | Packed | Dispatched | "Out for Delivery" | Delivered */
export type DeliveryStatus = "Packed" | "Dispatched" | "Out for Delivery" | "Delivered";

export interface DeliveryRow {
  id: string;
  orderNumber: string;
  customer: string;
  /** "Line 1, City" as the backend formats it. */
  address: string;
  /** Kept for older callers: same value as `address`. */
  city: string;
  zone?: string | null;
  awb?: string | null;
  courier?: string | null;
  courierLabel?: string | null;
  agent?: string | null;
  status: DeliveryStatus | string;
  expectedAt?: string | null;
  lastUpdate?: string | null;
}

/**
 * Shape the backend actually returns (delivery.service.js `toDelivery`):
 * the order number is `orderId`, the address is `address`, the ETA is `eta`.
 * Older field names are accepted too so the page works against either build.
 */
interface RawDelivery {
  id?: string;
  orderId?: string;
  orderNumber?: string;
  customer?: string;
  address?: string;
  city?: string;
  zone?: string | null;
  agent?: string | null;
  awb?: string | null;
  courier?: string | null;
  courierLabel?: string | null;
  status?: string;
  eta?: string | null;
  expectedAt?: string | null;
  lastUpdate?: string | null;
}

const dash = (v?: string | null) => (v && v !== "—" ? v : null);

function toDeliveryRow(r: RawDelivery): DeliveryRow {
  const orderNumber = r.orderNumber ?? r.orderId ?? "";
  const address = r.address ?? r.city ?? "";
  return {
    id: r.id ?? orderNumber,
    orderNumber,
    customer: r.customer && r.customer !== "—" ? r.customer : "—",
    address,
    city: address,
    zone: dash(r.zone),
    awb: r.awb ?? null,
    courier: r.courier ?? null,
    courierLabel: r.courierLabel ?? null,
    agent: r.agent && r.agent !== "Unassigned" ? r.agent : null,
    status: r.status ?? "Packed",
    expectedAt: r.expectedAt ?? r.eta ?? null,
    lastUpdate: r.lastUpdate ?? null,
  };
}

export interface DeliveryListArgs {
  status?: DeliveryStatus | "all";
  zone?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useDeliveries(args: DeliveryListArgs) {
  return useQuery({
    queryKey: ["admin", "delivery", args],
    queryFn: async () => {
      const res = await getPaged<RawDelivery[]>("/admin/delivery/orders", {
        params: { ...args, status: toApiStatus(args.status) },
      });
      return { ...res, data: (res.data ?? []).map(toDeliveryRow) };
    },
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}
