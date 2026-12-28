import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post } from "./client";

export interface DeliveryZone {
  id: string;
  letter: string;
  name: string;
  coverage?: string;
  pincodes: string[];
  /** Free text such as "1-2 days" (older zones may hold a number). */
  deliveryDays: string | number;
  charge: number;
  /** null = no threshold; "Always Free" = delivery is never charged. */
  freeAbove?: number | "Always Free" | null;
  active: boolean;
  color?: string;
  sortOrder?: number;
}

export interface ZoneDraft {
  letter: string;
  name: string;
  coverage?: string;
  pincodes?: string[];
  deliveryDays: string;
  charge: number;
  freeAbove?: number | "Always Free" | null;
  active?: boolean;
  color?: string;
  sortOrder?: number;
}

/** "2" → "2 days", "1-2" → "1-2 days"; anything else is shown as typed. */
export function formatDeliveryDays(v: string | number | null | undefined): string {
  if (v === null || v === undefined || v === "") return "—";
  const s = String(v).trim();
  if (/^\d+$/.test(s)) return s === "0" ? "Same day" : `${s} day${s === "1" ? "" : "s"}`;
  if (/^\d+\s*-\s*\d+$/.test(s)) return `${s.replace(/\s+/g, "")} days`;
  return s;
}

export function useDeliveryZones() {
  return useQuery({
    queryKey: ["admin", "zones"],
    queryFn: () => get<DeliveryZone[]>("/admin/zones"),
  });
}

export function useCreateZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: ZoneDraft) => post<DeliveryZone>("/admin/zones", draft),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "zones"] }),
  });
}

export function useUpdateZone(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: Partial<ZoneDraft>) =>
      patch<DeliveryZone>(`/admin/zones/${id}`, patchBody),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "zones"] }),
  });
}

export function useDeleteZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del<{ deleted: boolean }>(`/admin/zones/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "zones"] }),
  });
}

export interface PincodeCheckResult {
  pincode: string;
  serviceable: boolean;
  city?: string | null;
  state?: string | null;
  zone?: { id: string; letter: string; name: string; coverage?: string } | null;
  charge?: number | null;
  deliveryDays?: string | number | null;
  freeAbove?: number | "Always Free" | null;
}

/** POST /admin/settings/pincode-check — is a pincode served, and by which zone. */
export function useCheckPincode() {
  return useMutation({
    mutationFn: (pincode: string) =>
      post<PincodeCheckResult>("/admin/settings/pincode-check", { pincode }),
  });
}
