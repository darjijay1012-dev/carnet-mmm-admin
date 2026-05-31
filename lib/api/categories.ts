import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post } from "./client";

export interface AdminCategorySubcategory {
  id: string;
  name: string;
  slug: string;
  productCount?: number;
  imageUrl?: string | null;
  active?: boolean;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  active: boolean;
  sortOrder: number;
  productCount: number;
  subcategories: AdminCategorySubcategory[];
}

export interface CategoryDraft {
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  active?: boolean;
  parentId?: string | null;
}

export function useAdminCategories() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => get<AdminCategory[]>("/admin/categories"),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: CategoryDraft) =>
      post<AdminCategory>("/admin/categories", draft),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "categories"] }),
  });
}

export function useUpdateCategory(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: Partial<CategoryDraft>) =>
      patch<AdminCategory>(`/admin/categories/${id}`, patchBody),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "categories"] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      del<{ deleted: boolean }>(`/admin/categories/${id}`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "categories"] }),
  });
}

/** Reorder uses PATCH per backend reality (guide said PUT — wrong). */
export function useReorderCategories() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      patch<{ ok: boolean }>("/admin/categories/reorder", {
        ids: orderedIds,
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "categories"] }),
  });
}

export function useCreateSubcategory(parentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: { name: string; slug?: string; imageUrl?: string }) =>
      post<AdminCategorySubcategory>(
        `/admin/categories/${parentId}/subcategories`,
        draft,
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "categories"] }),
  });
}

export function useDeleteSubcategory(parentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subId: string) =>
      del<{ deleted: boolean }>(
        `/admin/categories/${parentId}/subcategories/${subId}`,
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "categories"] }),
  });
}
