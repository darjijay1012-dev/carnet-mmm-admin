import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { get, patch } from "./client";

/** classic: the photo edge to edge. colour: the photo as a card on a colour. */
export type ProductPageLook = "classic" | "colour";

export interface AppLook {
  productPage: ProductPageLook;
  /** Products whose background colour is still the automatic one. */
  withoutColour: number;
}

const KEY = ["admin", "app-look"];

export function useAppLook(opts: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: KEY,
    queryFn: () => get<AppLook>("/admin/app-look"),
    enabled: opts.enabled ?? true,
    // A server from before the looks answers 404: there is only the classic one.
    retry: false,
  });
}

export function useSaveAppLook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { productPage: ProductPageLook }) => patch<AppLook>("/admin/app-look", body),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}
