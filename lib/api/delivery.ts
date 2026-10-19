import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getPaged } from "./client";
import { toApiStatus } from "./status-param";

export type DeliveryStatus = "Dispatched" | "Out for Delivery" | "Delivered" | "Failed";

export interface DeliveryRow {
  id: string;
  orderNumber: string;
  customer: string;
  city: string;
  zone?: string;
  awb?: string | null;
  courier?: string | null;
  courierLabel?: string | null;
  agent?: string | null;
  status: DeliveryStatus;
  dispatchedAt?: string | null;
  expectedAt?: string | null;
  deliveredAt?: string | null;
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
    queryFn: () =>
      getPaged<DeliveryRow[]>("/admin/delivery/orders", {
        // delivery.validation.js enum: All | Packed | Dispatched |
        // "Out for Delivery" | Delivered
        params: { ...args, status: toApiStatus(args.status) },
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}
