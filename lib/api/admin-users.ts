import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiError, del, get, getPaged, patch, post } from "./client";

/* ─────────────────────────── Types ─────────────────────────── */

export const ADMIN_ROLES = [
  "Super Admin",
  "Admin",
  "Order Manager",
  "Catalogue Manager",
  "Support",
  "Delivery Agent",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: AdminRole;
  /** Effective permissions; ["*"] for Super Admin. */
  permissions: string[];
  /** True when the stored set differs from the role preset. */
  customPermissions: boolean;
  initials: string;
  avatarUrl: string | null;
  active: boolean;
  lastActive: string | null;
  lastLoginAt: string | null;
  invitePending: boolean;
  isOnline: boolean;
  createdAt: string;
}

export interface CreatedAdminUser extends AdminUserRow {
  inviteLink: string | null;
  emailSent: boolean;
}

export interface PermissionItem {
  key: string;
  label: string;
}

export interface PermissionGroup {
  group: string;
  scope: string;
  items: PermissionItem[];
}

export interface RolePreset {
  name: AdminRole;
  description: string;
  permissions: string[];
}

export interface PermissionsCatalog {
  catalog: PermissionGroup[];
  roles: RolePreset[];
}

export interface AdminUserListParams {
  role?: AdminRole | "All";
  active?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateAdminUserInput {
  name: string;
  email: string;
  phone?: string;
  role: AdminRole;
  /** Omit or [] = role preset. */
  permissions?: string[];
  password?: string;
  sendInvite?: boolean;
}

export interface UpdateAdminUserInput {
  name?: string;
  email?: string;
  phone?: string | null;
  role?: AdminRole;
  permissions?: string[];
  password?: string;
  active?: boolean;
  avatarUrl?: string | null;
}

export interface ResendInvitationResult {
  sent: boolean;
  inviteLink: string | null;
  emailSent: boolean;
}

/* ─────────────────────────── Keys ─────────────────────────── */

const BASE = "/admin/admin-users";
const LIST_KEY = ["admin", "admin-users", "list"] as const;
const PERMISSIONS_KEY = ["admin", "admin-users", "permissions"] as const;

/** Don't hammer the server on authorisation / validation failures. */
function retryUnlessClientError(failureCount: number, error: unknown) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < 2;
}

/* ─────────────────────────── Queries ─────────────────────────── */

export function useAdminUsers(params: AdminUserListParams) {
  return useQuery({
    queryKey: [...LIST_KEY, params],
    queryFn: () => {
      const query: Record<string, string | number | boolean> = {};
      if (params.role && params.role !== "All") query.role = params.role;
      if (params.active !== undefined) query.active = params.active;
      if (params.search?.trim()) query.search = params.search.trim();
      if (params.page) query.page = params.page;
      if (params.limit) query.limit = params.limit;
      return getPaged<AdminUserRow[]>(BASE, { params: query });
    },
    placeholderData: keepPreviousData,
    retry: retryUnlessClientError,
  });
}

export function useAdminPermissionsCatalog(enabled = true) {
  return useQuery({
    queryKey: PERMISSIONS_KEY,
    queryFn: () => get<PermissionsCatalog>(`${BASE}/permissions`),
    staleTime: 10 * 60 * 1000,
    enabled,
    retry: retryUnlessClientError,
  });
}

/* ─────────────────────────── Mutations ─────────────────────────── */

function useInvalidateList() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: LIST_KEY });
}

export function useCreateAdminUser() {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: (input: CreateAdminUserInput) =>
      post<CreatedAdminUser>(BASE, input),
    onSuccess: invalidate,
  });
}

export function useUpdateAdminUser() {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: (input: { id: string; body: UpdateAdminUserInput }) =>
      patch<AdminUserRow>(`${BASE}/${input.id}`, input.body),
    onSuccess: invalidate,
  });
}

export function useToggleAdminUser() {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: (input: { id: string; active: boolean }) =>
      patch<AdminUserRow>(`${BASE}/${input.id}/status`, {
        active: input.active,
      }),
    onSuccess: invalidate,
  });
}

export function useResendAdminInvitation() {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: (id: string) =>
      post<ResendInvitationResult>(`${BASE}/${id}/resend-invitation`),
    onSuccess: invalidate,
  });
}

export function useDeleteAdminUser() {
  const invalidate = useInvalidateList();
  return useMutation({
    mutationFn: (id: string) => del<{ deleted: boolean }>(`${BASE}/${id}`),
    onSuccess: invalidate,
  });
}
