import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post } from "./client";
import { createWithSlug } from "./create-with-slug";

export interface AdminCategorySubcategory {
  id: string;
  name: string;
  slug: string;
  productCount?: number;
  icon?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  active: boolean;
  sortOrder: number;
  productCount: number;
  subcategories: AdminCategorySubcategory[];
}

export interface CategoryDraft {
  name: string;
  /** Leave out to derive it from the name. */
  slug?: string;
  icon?: string;
  active?: boolean;
}

const CATEGORIES_KEY = ["admin", "categories"] as const;

export function useAdminCategories() {
  return useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: () => get<AdminCategory[]>("/admin/categories"),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: CategoryDraft) =>
      createWithSlug(draft, ({ slug }) => post<AdminCategory>("/admin/categories", { ...draft, slug }), "category"),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

/** Update any category; the id travels with the call so one hook serves every row. */
export function useUpdateCategoryById() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patchBody }: Partial<CategoryDraft> & { id: string }) =>
      patch<AdminCategory>(`/admin/categories/${id}`, patchBody),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useUpdateCategory(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: Partial<CategoryDraft>) =>
      patch<AdminCategory>(`/admin/categories/${id}`, patchBody),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del<{ deleted: boolean }>(`/admin/categories/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

/**
 * Drag-and-drop reorder. The body is `{ order }` (API_SPEC §7.7); this used to
 * send `{ ids }`, which the backend rejected, so the new order never saved.
 */
export function useReorderCategories() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      patch<AdminCategory[]>("/admin/categories/reorder", { order: orderedIds }),
    onMutate: async (orderedIds) => {
      // Show the new order straight away; roll back if the save fails.
      await qc.cancelQueries({ queryKey: CATEGORIES_KEY });
      const previous = qc.getQueryData<AdminCategory[]>(CATEGORIES_KEY);
      if (previous) {
        const byId = new Map(previous.map((c) => [c.id, c]));
        qc.setQueryData(
          CATEGORIES_KEY,
          orderedIds.map((id, i) => ({ ...byId.get(id)!, sortOrder: i })).filter((c) => c.id),
        );
      }
      return { previous };
    },
    onError: (_e, _ids, ctx) => {
      if (ctx?.previous) qc.setQueryData(CATEGORIES_KEY, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export interface SubcategoryDraft {
  parentId: string;
  name: string;
  slug?: string;
  active?: boolean;
}

/**
 * The parent is part of each call, not of the hook: the modal lets the admin
 * pick the parent after it opens, and a hook bound to the parent at render
 * time posted to `/admin/categories//subcategories`.
 */
export function useCreateSubcategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, ...draft }: SubcategoryDraft) =>
      createWithSlug(
        draft,
        ({ slug }) => post<AdminCategory>(`/admin/categories/${parentId}/subcategories`, { ...draft, slug }),
        "subcategory",
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useUpdateSubcategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, id, ...body }: { parentId: string; id: string; name?: string; slug?: string }) =>
      patch<AdminCategory>(`/admin/categories/${parentId}/subcategories/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useToggleSubcategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, id, active }: { parentId: string; id: string; active: boolean }) =>
      patch<AdminCategory>(`/admin/categories/${parentId}/subcategories/${id}/toggle`, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useDeleteSubcategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, id }: { parentId: string; id: string }) =>
      del<{ deleted: boolean }>(`/admin/categories/${parentId}/subcategories/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}
