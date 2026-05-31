import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { get, patch, post } from "./client";

export interface AdminSettings {
  general?: {
    storeName?: string;
    supportEmail?: string;
    supportPhone?: string;
    storeAddress?: string;
    storeHours?: string;
    storeLat?: number;
    storeLng?: number;
    timezone?: string;
  };
  payments?: {
    razorpayKeyId?: string;
    razorpayWebhookSecret?: string;
    codEnabled?: boolean;
    codLimit?: number;
    onlinePaymentsEnabled?: boolean;
  };
  shipping?: {
    shiprocketToken?: string;
    freeDeliveryAbove?: number;
    defaultDeliveryCharge?: number;
    pickupPincode?: string;
  };
  notifications?: {
    fcmServerKey?: string;
    smsSenderId?: string;
    emailFrom?: string;
  };
  tax?: {
    gstEnabled?: boolean;
    gstNumber?: string;
    gstPercent?: number;
  };
  advanced?: {
    maintenanceMode?: boolean;
    maintenanceMessage?: string;
    minSupportedVersion?: string;
    forceUpdate?: boolean;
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
