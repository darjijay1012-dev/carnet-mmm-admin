import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { get, getPaged, patch, postDownload } from "./client";
import { toApiStatusOrDrop } from "./status-param";

export interface AdminCustomer {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  city: string;
  pincode?: string | null;
  joinedAt: string;
  lastLoginAt?: string | null;
  ordersCount: number;
  lifetimeValue: number;
  isBlocked: boolean;
  isVerified: boolean;
  avatarUrl?: string | null;
}

/** What the backend sends (customers.service.js → baseCustomer). */
interface RawCustomer {
  id: string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  pincode?: string | null;
  joinDate?: string;
  joinedAt?: string;
  lastLoginAt?: string | null;
  totalOrders?: number;
  ordersCount?: number;
  totalSpent?: number;
  lifetimeValue?: number;
  status?: string;
  isBlocked?: boolean;
  isVerified?: boolean;
  avatarUrl?: string | null;
}

/**
 * The table read `isBlocked` / `ordersCount` / `lifetimeValue` / `joinedAt`,
 * but the backend sends `status` / `totalOrders` / `totalSpent` / `joinDate`:
 * every customer showed as Active with "₹NaN" spent, and a blocked customer
 * could never be unblocked. Accept either shape.
 */
function toCustomer(c: RawCustomer): AdminCustomer {
  return {
    id: c.id,
    name: c.name ?? "—",
    phone: c.phone ?? "",
    email: c.email ?? null,
    city: c.city ?? "",
    pincode: c.pincode ?? null,
    joinedAt: c.joinedAt ?? c.joinDate ?? "",
    lastLoginAt: c.lastLoginAt ?? null,
    ordersCount: Number(c.ordersCount ?? c.totalOrders ?? 0),
    lifetimeValue: Number(c.lifetimeValue ?? c.totalSpent ?? 0),
    isBlocked: c.isBlocked ?? c.status === "Blocked",
    isVerified: Boolean(c.isVerified),
    avatarUrl: c.avatarUrl ?? null,
  };
}

export interface CustomersListArgs {
  search?: string;
  city?: string;
  status?: "all" | "active" | "blocked";
  page?: number;
  limit?: number;
  sort?: string;
}

/** customers.validation.js enum is ["All", "Active", "Blocked"]. */
const CUSTOMER_STATUS_UNSUPPORTED = [] as const;

const customerParams = (args: CustomersListArgs) => ({
  ...args,
  status: toApiStatusOrDrop(args.status, CUSTOMER_STATUS_UNSUPPORTED),
});

export function useAdminCustomers(args: CustomersListArgs) {
  return useQuery({
    queryKey: ["admin", "customers", args],
    queryFn: async () => {
      const env = await getPaged<RawCustomer[]>("/admin/customers", {
        params: customerParams(args),
      });
      return { ...env, data: (env.data ?? []).map(toCustomer) };
    },
    placeholderData: keepPreviousData,
  });
}

export function useAdminCustomerDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin", "customers", id],
    enabled: !!id,
    queryFn: async () => toCustomer(await get<RawCustomer>(`/admin/customers/${id}`)),
  });
}

export function useToggleCustomerBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; block: boolean }) =>
      toCustomer(
        await patch<RawCustomer>(`/admin/customers/${input.id}/status`, {
          status: input.block ? "Blocked" : "Active",
        }),
      ),
    onSuccess: (data) => {
      qc.setQueryData(["admin", "customers", data.id], data);
      qc.invalidateQueries({ queryKey: ["admin", "customers"] });
    },
  });
}

export async function exportCustomers(
  filters: Omit<CustomersListArgs, "page" | "limit" | "sort">,
) {
  const filename = `customers-${Date.now()}.csv`;
  // Same enum requirement as the list endpoint.
  await postDownload("/admin/customers/export", customerParams(filters), filename);
}
