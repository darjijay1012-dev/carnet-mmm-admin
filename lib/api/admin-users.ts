import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post } from "./client";

export type AdminRole = "Super Admin" | "Admin" | "Delivery Agent";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: AdminRole;
  permissions: string[];
  active: boolean;
  lastActive?: string | null;
  createdAt?: string | null;
  avatarUrl?: string | null;
}

export interface AdminUserDraft {
  name: string;
  email: string;
  password?: string;
  role: AdminUserRow["role"];
  permissions?: string[];
  phone?: string;
  active?: boolean;
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "admin-users"],
    queryFn: () => get<AdminUserRow[]>("/admin/admin-users"),
  });
}

export function useCreateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: AdminUserDraft) =>
      post<AdminUserRow>("/admin/admin-users", draft),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "admin-users"] }),
  });
}

export function useUpdateAdminUser(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: Partial<AdminUserDraft>) =>
      patch<AdminUserRow>(`/admin/admin-users/${id}`, patchBody),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "admin-users"] }),
  });
}

export function useDeleteAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      del<{ deleted: boolean }>(`/admin/admin-users/${id}`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "admin-users"] }),
  });
}

export function useToggleAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; active: boolean }) =>
      patch<AdminUserRow>(`/admin/admin-users/${input.id}/status`, {
        active: input.active,
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "admin-users"] }),
  });
}
