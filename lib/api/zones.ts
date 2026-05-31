import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post } from "./client";

export interface DeliveryZone {
  id: string;
  letter: string;
  name: string;
  coverage?: string;
  pincodes: string[];
  deliveryDays: number;
  charge: number;
  freeAbove?: number | null;
  active: boolean;
  color?: string;
  sortOrder?: number;
}

export interface ZoneDraft {
  letter: string;
  name: string;
  coverage?: string;
  pincodes?: string[];
  deliveryDays: number;
  charge: number;
  freeAbove?: number;
  active?: boolean;
  color?: string;
  sortOrder?: number;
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
  deliveryDays?: number | null;
  freeAbove?: number | null;
}

/**
 * Pincode check — POST /v1/admin/settings/pincode-check
 * (One of the 5 missing endpoints we built earlier in the session.)
 */
export function useCheckPincode() {
  return useMutation({
    mutationFn: (pincode: string) =>
      post<PincodeCheckResult>("/admin/settings/pincode-check", { pincode }),
  });
}
