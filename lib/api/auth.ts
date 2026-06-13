import { useMutation, useQuery } from "@tanstack/react-query";

import { clearAdminSession, refreshCookie, tokenCookie } from "./cookies";
import { get, post } from "./client";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
  initials?: string;
  avatarUrl?: string | null;
  active?: boolean;
}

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
  tokenCookie.write(data.tokens.accessToken, data.tokens.accessExpiresIn || 60 * 30);
  refreshCookie.write(
    data.tokens.refreshToken,
    data.tokens.refreshExpiresIn || 60 * 60 * 24 * 7,
  );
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

export function useLoginAdmin() {
  return useMutation({
    mutationFn: loginAdmin,
  });
}

export function useLogoutAdmin() {
  return useMutation({
    mutationFn: logoutAdmin,
  });
}

export function useAdminMe() {
  return useQuery({
    queryKey: ["admin", "me"],
    queryFn: fetchAdminMe,
    staleTime: 5 * 60 * 1000,
  });
}
