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

export interface CustomersListArgs {
  search?: string;
  city?: string;
  status?: "all" | "active" | "blocked" | "inactive";
  page?: number;
  limit?: number;
  sort?: string;
}

/**
 * customers.validation.js enum is ["All", "Active", "Blocked"]. The UI also
 * offers "inactive", which the API has no member for, so that one is sent as
 * no filter rather than a value the request would 400 on.
 */
const CUSTOMER_STATUS_UNSUPPORTED = ["inactive"] as const;

const customerParams = (args: CustomersListArgs) => ({
  ...args,
  status: toApiStatusOrDrop(args.status, CUSTOMER_STATUS_UNSUPPORTED),
});

export function useAdminCustomers(args: CustomersListArgs) {
  return useQuery({
    queryKey: ["admin", "customers", args],
    queryFn: () =>
      getPaged<AdminCustomer[]>("/admin/customers", {
        params: customerParams(args),
      }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminCustomerDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin", "customers", id],
    enabled: !!id,
    queryFn: () => get<AdminCustomer>(`/admin/customers/${id}`),
  });
}

export function useToggleCustomerBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; block: boolean }) =>
      patch<AdminCustomer>(`/admin/customers/${input.id}/status`, {
        status: input.block ? "Blocked" : "Active",
      }),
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
