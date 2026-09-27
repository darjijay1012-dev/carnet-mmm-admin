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
export type ShipmentTrigger = "placed" | "confirmed" | "off";
export type DeliveryChargeMode = "weight" | "flat";

export interface AdminSettings {
  general?: {
    storeName?: string;
    legalName?: string;
    storeEmail?: string;
    storePhone?: string;
    storeAddress?: string;
    /** Seller address on the invoice, one entry per printed line (max 4). */
    addressLines?: string[];
    authorisedSignatory?: string;
    maintenanceMode?: boolean;
    maintenanceMessage?: string;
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
  };
  shipping?: {
    chargeMode?: DeliveryChargeMode;
    /** Flat mode only. */
    deliveryFee?: number;
    /** ₹ per chargeable kg, delivery inside tax.homeState. */
    ratePerKgInState?: number;
    /** ₹ per chargeable kg, delivery to any other state. */
    ratePerKgOutOfState?: number;
    /** Weight is rounded up to a multiple of this. 0 = exact weight. */
    weightSlabKg?: number;
    /** Used for products with no weight set. */
    defaultProductWeightKg?: number;
    /** 0 means free delivery is off. */
    freeShippingThreshold?: number;
    shiprocketEnabled?: boolean;
    shiprocketEmail?: string;
    /** Write-only: sent to set the password, never returned. */
    shiprocketPassword?: string;
    /** Read-only: a password is stored. */
    shiprocketPasswordSet?: boolean;
    /** Write-only: forget the stored login. */
    shiprocketDisconnect?: true;
    pickupLocation?: string;
    autoCreateOn?: ShipmentTrigger;
    autoAssignAwb?: boolean;
    autoSchedulePickup?: boolean;
    autoSyncTracking?: boolean;
    cancelOnShiprocket?: boolean;
    parcelWeightKg?: number;
    parcelLengthCm?: number;
    parcelBreadthCm?: number;
    parcelHeightCm?: number;
  };
  notifications?: {
    orderConfirmationEmail?: boolean;
    lowStockAlertEmail?: boolean;
  };
  tax?: {
    gstEnabled?: boolean;
    gstNumber?: string;
    defaultGstRate?: number;
    /** Registered state: CGST+SGST and the in-state delivery rate apply here. */
    homeState?: string;
  };
  advanced?: {
    auditLogEnabled?: boolean;
    apiRateLimit?: number;
  };
}

/**
 * Read-only: integrations whose credentials are environment variables on the
 * server (Render), so they are shown, not edited.
 */
export interface IntegrationStatus {
  razorpay: { configured: boolean; mode: "test" | "live" | "unknown" | null; keyId: string | null };
  shiprocket: { configured: boolean; account: string | null; source: "settings" | "env" | null };
  push: { configured: boolean };
  mail: { configured: boolean };
}

export type AdminSettingsResponse = AdminSettings & { integrations?: IntegrationStatus };

export type SettingsSection = keyof AdminSettings;

export function useAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => get<AdminSettingsResponse>("/admin/settings"),
  });
}

export function useUpdateAdminSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: AdminSettings) =>
      patch<AdminSettingsResponse>("/admin/settings", patchBody),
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

/** Tests the given (unsaved) login, or the stored one when omitted. */
export function useTestShiprocket() {
  return useMutation({
    mutationFn: (creds?: { email: string; password: string }) =>
      post<{ ok: boolean; message?: string; error?: string }>(
        "/admin/settings/shipping/test-shiprocket",
        creds ?? {},
      ),
  });
}

export interface PickupLocation {
  name: string;
  address: string;
  phone: string | null;
  primary: boolean;
}

export function useShiprocketPickupLocations(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "settings", "shiprocket-pickups"],
    queryFn: () =>
      get<{ ok: boolean; error?: string; locations: PickupLocation[] }>(
        "/admin/settings/shipping/pickup-locations",
      ),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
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
