import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { get, getPaged, patch, postDownload } from "./client";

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

export function useAdminCustomers(args: CustomersListArgs) {
  return useQuery({
    queryKey: ["admin", "customers", args],
    queryFn: () =>
      getPaged<AdminCustomer[]>("/admin/customers", { params: args }),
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
  await postDownload("/admin/customers/export", filters, filename);
}
