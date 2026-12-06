import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post, put } from "./client";

/**
 * Admin Test Mode (backend: /v1/admin/test-mode).
 *
 * Testers (customer accounts by email) see two hidden ₹10 / ₹20 products in the
 * app and can run real orders end to end. Test orders ship free, never reach
 * Shiprocket, stay out of revenue figures, and are charged through Razorpay
 * test keys (no real money) unless "Live" is chosen.
 *
 * Test accounts (Play Store review / internal testers) sign in to the app with
 * a fixed admin-set code instead of an emailed OTP. They are Test Mode testers
 * automatically while Test Mode is on. The backend stores only a hash of the
 * code, so it can be replaced but never read back.
 */

export type TestGateway = "test" | "live";

export interface TestAccount {
  email: string;
  enabled: boolean;
  /** A customer account exists (created on the first sign-in). */
  hasAccount: boolean;
  lastUsedAt: string | null;
}

/** 4–8 digits, same rule as the backend. */
export const TEST_CODE_RX = /^[0-9]{4,8}$/;

export interface TestModeStatus {
  enabled: boolean;
  gateway: TestGateway;
  testers: { email: string; hasAccount: boolean }[];
  /** Optional so an older backend without test accounts still renders. */
  testAccounts?: TestAccount[];
  gateways: {
    live: { configured: boolean; mode: "test" | "live" | "unknown" | null; keyId: string | null };
    test: { configured: boolean; mode: "test" | "live" | "unknown" | null; keyId: string | null };
  };
  products: { id: string; name: string; price: number; stock: number; hidden: boolean }[];
  recentOrders: {
    id: string;
    total: number;
    status: string;
    paymentMethod: "online" | "cod" | null;
    paymentStatus: string | null;
    testGateway: boolean;
    placedAt: string;
  }[];
}

const KEY = ["admin", "test-mode"];

export function useTestMode() {
  return useQuery({ queryKey: KEY, queryFn: () => get<TestModeStatus>("/admin/test-mode") });
}

export function useUpdateTestMode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { enabled?: boolean; testerEmails?: string[]; gateway?: TestGateway }) =>
      put<TestModeStatus>("/admin/test-mode", body),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}

export function useResetTestProducts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => post<TestModeStatus>("/admin/test-mode/products"),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}

export function useTestRazorpayTestKeys() {
  return useMutation({
    mutationFn: () => post<{ ok: boolean; message?: string; error?: string }>("/admin/test-mode/test-connection"),
  });
}

const accountUrl = (email: string) => `/admin/test-mode/accounts/${encodeURIComponent(email)}`;

export function useAddTestAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; code: string; enabled?: boolean }) =>
      post<TestModeStatus>("/admin/test-mode/accounts", body),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}

export function useUpdateTestAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, ...body }: { email: string; code?: string; enabled?: boolean }) =>
      patch<TestModeStatus>(accountUrl(email), body),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}

export function useDeleteTestAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => del<TestModeStatus>(accountUrl(email)),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}
