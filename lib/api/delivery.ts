import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getPaged } from "./client";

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
      getPaged<DeliveryRow[]>("/admin/delivery/orders", { params: args }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}
