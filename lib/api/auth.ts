import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminTokenStore, clearAdminSession, refreshCookie } from "./cookies";
import { storeTokens } from "./session-core";
import { get, post } from "./client";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  /** Effective permissions (role preset applied). Super Admin gets ["*"]. */
  permissions: string[];
  initials?: string;
  avatarUrl?: string | null;
  active?: boolean;
  /** Still on a password someone else chose (initial / reset by a Super Admin). */
  mustChangePassword?: boolean;
}

export const ADMIN_ME_QUERY_KEY = ["admin", "me"] as const;

interface LoginResponse {
  user: AdminUser;
  tokens: {
    accessToken: string;
    refreshToken: string;
    accessExpiresIn: number;
    refreshExpiresIn: number;
  };
}

export async function loginAdmin(input: {
  email: string;
  password: string;
}): Promise<AdminUser> {
  const data = await post<LoginResponse>("/admin/auth/login", input);
  // Both cookies live for the whole session (2 days), not the 15-minute
  // access token — see session-core.ts.
  storeTokens(adminTokenStore, data.tokens);
  return data.user;
}

export async function logoutAdmin(): Promise<void> {
  try {
    const refresh = refreshCookie.read();
    if (refresh) {
      await post("/admin/auth/logout", { refreshToken: refresh });
    }
  } catch {
    // logout is best-effort
  } finally {
    clearAdminSession();
  }
}

export async function fetchAdminMe(): Promise<AdminUser> {
  return get<AdminUser>("/admin/auth/me");
}

/** Always resolves `{ resetTokenSent: true }` — even for unknown emails. */
export async function requestAdminPasswordReset(input: {
  email: string;
}): Promise<{ resetTokenSent: boolean }> {
  return post<{ resetTokenSent: boolean }>("/admin/auth/forgot-password", input);
}

/** Used for both forgot-password links and invite links. 410 EXPIRED on a bad token. */
export async function resetAdminPassword(input: {
  token: string;
  newPassword: string;
}): Promise<{ passwordChanged: boolean; email: string }> {
  return post<{ passwordChanged: boolean; email: string }>(
    "/admin/auth/reset-password",
    input,
  );
}

/**
 * Sends the current refresh token so the backend keeps THIS session alive
 * while revoking every other one.
 */
export async function changeAdminPassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ passwordChanged: boolean }> {
  const refreshToken = refreshCookie.read() ?? undefined;
  return post<{ passwordChanged: boolean }>("/admin/auth/change-password", {
    ...input,
    ...(refreshToken ? { refreshToken } : {}),
  });
}

export function useLoginAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      // Drop anything cached for a previous admin on this tab before the
      // new identity lands.
      qc.clear();
      return loginAdmin(input);
    },
    onSuccess: (user) => {
      qc.setQueryData(ADMIN_ME_QUERY_KEY, user);
    },
  });
}

export function useLogoutAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await logoutAdmin();
      qc.clear();
    },
  });
}

export function useAdminMe() {
  return useQuery({
    queryKey: ADMIN_ME_QUERY_KEY,
    queryFn: fetchAdminMe,
    staleTime: 5 * 60 * 1000,
  });
}

export function useRequestAdminPasswordReset() {
  return useMutation({ mutationFn: requestAdminPasswordReset });
}

export function useResetAdminPassword() {
  return useMutation({ mutationFn: resetAdminPassword });
}

export function useChangeAdminPassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: changeAdminPassword,
    onSuccess: () => {
      qc.setQueryData<AdminUser>(ADMIN_ME_QUERY_KEY, (prev) =>
        prev ? { ...prev, mustChangePassword: false } : prev,
      );
      qc.invalidateQueries({ queryKey: ADMIN_ME_QUERY_KEY });
    },
  });
}
