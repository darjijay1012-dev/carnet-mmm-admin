"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, Layers, GripVertical, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import {
  CategoryModal,
  CategoryModalDraft,
} from "@/components/features/categories/category-modal";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { EmptyState } from "@/components/shared/empty-state";
import { QueryError } from "@/components/shared/query-error";
import { Switch } from "@/components/shared/switch";
import {
  AdminCategory,
  AdminCategorySubcategory,
  useAdminCategories,
  useDeleteCategory,
  useDeleteSubcategory,
  useReorderCategories,
  useToggleSubcategory,
  useUpdateCategory,
} from "@/lib/api/categories";
import { useCan } from "@/lib/hooks/use-can";

function CategoryToggle({ cat, disabled }: { cat: AdminCategory; disabled?: boolean }) {
  const update = useUpdateCategory(cat.id);
  const onToggle = async (next: boolean) => {
    try {
      await update.mutateAsync({ active: next });
      toast.success(`${cat.name} is now ${next ? "visible" : "hidden"} on the app`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't change visibility");
    }
  };
  return (
    <span onClick={(e) => e.stopPropagation()}>
      <Switch
        checked={cat.active}
        onChange={onToggle}
        disabled={disabled || update.isPending}
        label={`${cat.name} active`}
        title={cat.active ? "Visible on the app — click to hide" : "Hidden — click to show on the app"}
      />
    </span>
  );
}

function SubcategoryToggle({
  parentId,
  sub,
  disabled,
}: {
  parentId: string;
  sub: AdminCategorySubcategory;
  disabled?: boolean;
}) {
  const toggle = useToggleSubcategory();
  const active = sub.active ?? true;
  const onToggle = async (next: boolean) => {
    try {
      await toggle.mutateAsync({ parentId, id: sub.id, active: next });
    } catch (err) {
      toast.error((err as Error).message || "Couldn't change visibility");
    }
  };
  return (
    <Switch
      checked={active}
      onChange={onToggle}
      disabled={disabled || toggle.isPending}
      label={`${sub.name} active`}
      title={active ? "Visible on the app — click to hide" : "Hidden — click to show on the app"}
    />
  );
}

export default function CategoriesPage() {
  const categories = useAdminCategories();
  const { can } = useCan();
  const canWrite = can("categories:write");

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDraft, setModalDraft] = useState<CategoryModalDraft | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; name: string; parentId?: string } | null>(null);

  const reorder = useReorderCategories();
  const remove = useDeleteCategory();
  const removeSub = useDeleteSubcategory();

  const [dragId, setDragId] = useState<string | null>(null);

  const list = categories.data ?? [];

  useEffect(() => {
    // Keep a valid selection: the first category initially, and again if the
    // selected one was deleted.
    if (list.length > 0 && !list.some((c) => c.id === selectedCategoryId)) {
      setSelectedCategoryId(list[0].id);
    }
  }, [list, selectedCategoryId]);

  const totalSubs = list.reduce((s, c) => s + c.subcategories.length, 0);
  const selectedCategory = list.find((c) => c.id === selectedCategoryId);

  const openModal = (draft: CategoryModalDraft | null, parentId: string | null = null) => {
    setModalDraft(draft);
    setDefaultParentId(parentId);
    setModalOpen(true);
  };

  const onDrop = async (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    const orderedIds = list.map((c) => c.id);
    const fromIdx = orderedIds.indexOf(dragId);
    const toIdx = orderedIds.indexOf(targetId);
    setDragId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    orderedIds.splice(toIdx, 0, orderedIds.splice(fromIdx, 1)[0]);
    try {
      await reorder.mutateAsync(orderedIds);
      toast.success("Order saved");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save the new order");
    }
  };

  const handleConfirmDelete = async () => {
    if (!toDelete) return;
    const target = toDelete;
    try {
      if (target.parentId) {
        await removeSub.mutateAsync({ parentId: target.parentId, id: target.id });
      } else {
        await remove.mutateAsync(target.id);
      }
      toast.success(`Deleted ${target.name}`);
    } catch (err) {
      toast.error((err as Error).message || "Delete failed", { duration: 6000 });
    } finally {
      setToDelete(null);
    }
  };

  if (categories.isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-text-tertiary text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading categories…
      </div>
    );
  }

  if (categories.isError) {
    return (
      <div className="bg-surface rounded-card shadow-card">
        <QueryError
          title="Couldn't load categories"
          detail={(categories.error as Error)?.message}
          onRetry={() => categories.refetch()}
          retrying={categories.isFetching}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between -mt-2">
        <p className="text-text-secondary text-[12.5px]">
          {list.length} parent categories · {totalSubs} subcategories total
        </p>
        {canWrite && (
          <button
            onClick={() => openModal(null)}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Category
          </button>
        )}
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-2 bg-surface rounded-card shadow-card overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-divider">
            <div>
              <p className="text-[15px] font-semibold text-text-primary">
                Parent Categories <span className="text-text-tertiary font-normal">({list.length})</span>
              </p>
              <p className="text-[11.5px] text-text-tertiary mt-0.5">
                {canWrite ? "Drag to reorder · " : ""}Click to view subcategories
              </p>
            </div>
            {reorder.isPending ? (
              <Loader2 className="w-4 h-4 text-text-tertiary animate-spin" />
            ) : (
              <Layers className="w-4 h-4 text-text-tertiary" />
            )}
          </div>
          <div className="p-3 overflow-y-auto max-h-[700px]">
            {list.length === 0 ? (
              <EmptyState
                title="No categories yet"
                description={canWrite ? "Add your first category to start listing products." : undefined}
              />
            ) : (
              list.map((cat) => {
                const isOpen = selectedCategoryId === cat.id;
                return (
                  <div
                    key={cat.id}
                    draggable={canWrite}
                    onDragStart={() => setDragId(cat.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => onDrop(cat.id)}
                    onDragEnd={() => setDragId(null)}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`flex items-center gap-3 p-3 rounded-input cursor-pointer mb-1 border transition-all ${
                      isOpen ? "bg-accent/10 border-accent/30" : "border-transparent hover:bg-surface-variant"
                    } ${dragId === cat.id ? "opacity-40" : ""}`}
                  >
                    {canWrite && <GripVertical className="w-3.5 h-3.5 text-text-tertiary flex-shrink-0 cursor-grab" />}
                    <div className="w-10 h-10 rounded-input bg-primary-surface text-primary flex items-center justify-center text-base font-semibold flex-shrink-0">
                      {cat.name[0]?.toUpperCase() ?? "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-medium text-text-primary truncate">{cat.name}</p>
                      <p className="text-[11.5px] text-text-tertiary">
                        {cat.subcategories.length} subcategories · {cat.productCount} products
                      </p>
                    </div>
                    <CategoryToggle cat={cat} disabled={!canWrite} />
                    {canWrite && (
                      <>
                        <button
                          title="Edit category"
                          onClick={(e) => {
                            e.stopPropagation();
                            openModal({ id: cat.id, name: cat.name, slug: cat.slug, type: "parent", active: cat.active });
                          }}
                          className="w-7 h-7 rounded-md hover:bg-surface-variant text-text-tertiary flex items-center justify-center"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          title="Delete category"
                          onClick={(e) => {
                            e.stopPropagation();
                            setToDelete({ id: cat.id, name: cat.name });
                          }}
                          className="w-7 h-7 rounded-md hover:bg-error-surface text-error flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="col-span-3 bg-surface rounded-card shadow-card overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-divider">
            <div>
              <p className="text-[11px] text-text-tertiary font-medium tracking-wider uppercase">Subcategories under</p>
              <p className="text-[15px] font-semibold text-text-primary mt-0.5">
                {selectedCategory?.name ?? "—"}{" "}
                <span className="text-text-tertiary font-normal">({selectedCategory?.subcategories.length ?? 0})</span>
              </p>
            </div>
            {selectedCategory && canWrite && (
              <button
                onClick={() =>
                  openModal({ name: "", type: "subcategory", parentId: selectedCategory.id }, selectedCategory.id)
                }
                className="border border-primary text-primary font-medium text-sm rounded-button h-9 px-3 hover:bg-primary-surface flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Subcategory
              </button>
            )}
          </div>
          {selectedCategory && selectedCategory.subcategories.length > 0 ? (
            <div className="p-3 overflow-y-auto max-h-[700px]">
              {selectedCategory.subcategories.map((sub) => (
                <div
                  key={sub.id}
                  className={`flex items-center gap-3 p-3 rounded-input bg-surface border border-divider mb-1.5 ${
                    sub.active === false ? "opacity-70" : ""
                  }`}
                >
                  <div className="w-10 h-10 rounded-input bg-surface-variant text-text-secondary flex items-center justify-center text-base font-semibold flex-shrink-0">
                    {sub.name[0]?.toUpperCase() ?? "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-medium text-text-primary truncate">{sub.name}</p>
                    <p className="text-[11.5px] text-text-tertiary mt-0.5">
                      {sub.productCount ?? 0} products{sub.active === false ? " · hidden" : ""}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 bg-surface-variant text-text-secondary rounded-pill text-[11px] font-mono">
                    /{sub.slug}
                  </span>
                  <SubcategoryToggle parentId={selectedCategory.id} sub={sub} disabled={!canWrite} />
                  {canWrite && (
                    <>
                      <button
                        title="Edit subcategory"
                        onClick={() =>
                          openModal(
                            { id: sub.id, name: sub.name, slug: sub.slug, type: "subcategory", parentId: selectedCategory.id },
                            selectedCategory.id,
                          )
                        }
                        className="w-7 h-7 rounded-md hover:bg-surface-variant text-text-tertiary flex items-center justify-center"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        title="Delete subcategory"
                        onClick={() => setToDelete({ id: sub.id, name: sub.name, parentId: selectedCategory.id })}
                        className="w-7 h-7 rounded-md hover:bg-error-surface text-error flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : selectedCategory ? (
            <div className="flex flex-col items-center justify-center h-[200px] gap-2">
              <p className="text-sm text-text-secondary font-medium">No subcategories yet</p>
              {canWrite && <p className="text-xs text-text-tertiary">Click &ldquo;Add Subcategory&rdquo; above</p>}
            </div>
          ) : (
            <EmptyState title="Select a category" description="Pick a parent on the left to see its subcategories." />
          )}
        </div>
      </div>

      <CategoryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        draft={modalDraft}
        defaultParentId={defaultParentId}
        onSaved={(parentId) => parentId && setSelectedCategoryId(parentId)}
      />

      <ConfirmDeleteModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleConfirmDelete}
        itemName={toDelete?.name ?? ""}
        itemType={toDelete?.parentId ? "subcategory" : "category"}
      />
    </div>
  );
}
