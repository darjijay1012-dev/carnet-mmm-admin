import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { get, patch, post } from "./client";

/**
 * Field names here MUST match DEFAULT_SETTINGS in the backend's
 * modules/admin/models/settings.model.js.
 *
 * They drifted once already: this file declared `payments.codLimit` and
 * `payments.onlinePaymentsEnabled` while the backend only ever read
 * `codMaxOrder` and had no such boolean. Because the sections are stored as
 * Mixed and were validated as free-form records, every save was accepted and
 * silently ignored — the Payments tab looked like it worked and changed
 * nothing. The payments section is now strictly validated server-side, so a
 * mismatch here fails loudly instead.
 */
export type PaymentMode = "both" | "cod_only" | "prepaid_only";

export interface AdminSettings {
  general?: {
    storeName?: string;
    legalName?: string;
    storeEmail?: string;
    storePhone?: string;
    storeAddress?: string;
    addressLines?: string[];
    authorisedSignatory?: string;
    currency?: string;
    timezone?: string;
    maintenanceMode?: boolean;
  };
  payments?: {
    mode?: PaymentMode;
    codMinOrder?: number;
    /** 0 means no ceiling. */
    codMaxOrder?: number;
    codDisabledMessage?: string;
    onlineDisabledMessage?: string;
    codBlockedPincodes?: string[];
    razorpayEnabled?: boolean;
    razorpayKeyId?: string;
    walletEnabled?: boolean;
  };
  shipping?: {
    defaultZoneId?: string | null;
    freeShippingThreshold?: number;
    shiprocketEnabled?: boolean;
    shiprocketToken?: string;
  };
  notifications?: {
    orderConfirmationEmail?: boolean;
    orderConfirmationSms?: boolean;
    lowStockAlertEmail?: boolean;
    fcmServerKey?: string;
  };
  tax?: {
    gstEnabled?: boolean;
    gstNumber?: string;
    defaultGstRate?: number;
  };
  advanced?: {
    auditLogEnabled?: boolean;
    apiRateLimit?: number;
    [key: string]: unknown;
  };
}

export function useAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => get<AdminSettings>("/admin/settings"),
  });
}

export function useUpdateAdminSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: AdminSettings) =>
      patch<AdminSettings>("/admin/settings", patchBody),
    onSuccess: (data) => {
      qc.setQueryData(["admin", "settings"], data);
    },
  });
}

export function useTestRazorpay() {
  return useMutation({
    mutationFn: () =>
      post<{ ok: boolean; message?: string; error?: string }>(
        "/admin/settings/payments/test-razorpay",
      ),
  });
}

export function useTestShiprocket() {
  return useMutation({
    mutationFn: () =>
      post<{ ok: boolean; message?: string; error?: string }>(
        "/admin/settings/shipping/test-shiprocket",
      ),
  });
}

/**
 * Verifies the SMTP connection without sending anything. Worth its own button:
 * email OTP is the only way a customer can sign in, so broken SMTP means nobody
 * can log in at all.
 */
export function useTestSmtp() {
  return useMutation({
    mutationFn: () =>
      post<{ ok: boolean; message?: string; error?: string }>(
        "/admin/settings/notifications/test-smtp",
      ),
  });
}
