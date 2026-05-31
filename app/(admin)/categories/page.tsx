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
import {
  AdminCategory,
  useAdminCategories,
  useDeleteCategory,
  useDeleteSubcategory,
  useReorderCategories,
  useUpdateCategory,
} from "@/lib/api/categories";

function ToggleSwitch({
  active,
  busy,
  onClick,
}: {
  active: boolean;
  busy?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className={`relative w-[30px] h-4 rounded-pill transition-colors flex-shrink-0 ${
        active ? "bg-accent" : "bg-surface-variant border border-divider"
      } ${busy ? "opacity-50" : ""}`}
    >
      <span
        className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-all ${
          active ? "left-[14px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function CategoryToggle({ cat }: { cat: AdminCategory }) {
  const update = useUpdateCategory(cat.id);
  const onToggle = async () => {
    try {
      await update.mutateAsync({ active: !cat.active });
    } catch (err) {
      toast.error((err as Error).message || "Failed to toggle");
    }
  };
  return <ToggleSwitch active={cat.active} busy={update.isPending} onClick={onToggle} />;
}

export default function CategoriesPage() {
  const categories = useAdminCategories();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDraft, setModalDraft] = useState<CategoryModalDraft | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; name: string; parentId?: string } | null>(null);

  const reorder = useReorderCategories();
  const remove = useDeleteCategory();
  const removeSub = useDeleteSubcategory(toDelete?.parentId ?? "");

  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => {
    if (categories.data && categories.data.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories.data[0].id);
    }
  }, [categories.data, selectedCategoryId]);

  const list = categories.data ?? [];
  const totalSubs = list.reduce((s, c) => s + c.subcategories.length, 0);
  const selectedCategory = list.find((c) => c.id === selectedCategoryId);

  const onDragStart = (id: string) => setDragId(id);
  const onDragOver = (e: React.DragEvent) => e.preventDefault();
  const onDrop = async (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    const orderedIds = list.map((c) => c.id);
    const fromIdx = orderedIds.indexOf(dragId);
    const toIdx = orderedIds.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    orderedIds.splice(toIdx, 0, orderedIds.splice(fromIdx, 1)[0]);
    setDragId(null);
    try {
      await reorder.mutateAsync(orderedIds);
      toast.success("Order saved");
    } catch (err) {
      toast.error((err as Error).message || "Failed to reorder");
    }
  };

  const handleConfirmDelete = async () => {
    if (!toDelete) return;
    try {
      if (toDelete.parentId) {
        await removeSub.mutateAsync(toDelete.id);
      } else {
        await remove.mutateAsync(toDelete.id);
      }
      toast.success(`Deleted ${toDelete.name}`);
      setToDelete(null);
    } catch (err) {
      toast.error((err as Error).message || "Delete failed");
    }
  };

  if (categories.isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-text-tertiary text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading categories…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between -mt-2">
        <p className="text-text-secondary text-[12.5px]">
          {list.length} parent categories · {totalSubs} subcategories total
        </p>
        <button
          onClick={() => {
            setModalDraft(null);
            setDefaultParentId(null);
            setModalOpen(true);
          }}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Category
        </button>
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-2 bg-surface rounded-card shadow-card overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-divider">
            <div>
              <p className="text-[15px] font-semibold text-text-primary">
                Parent Categories <span className="text-text-tertiary font-normal">({list.length})</span>
              </p>
              <p className="text-[11.5px] text-text-tertiary mt-0.5">Drag to reorder · Click to view subcategories</p>
            </div>
            <Layers className="w-4 h-4 text-text-tertiary" />
          </div>
          <div className="p-3 overflow-y-auto max-h-[700px]">
            {list.length === 0 ? (
              <EmptyState title="No categories yet" />
            ) : (
              list.map((cat) => {
                const isOpen = selectedCategoryId === cat.id;
                return (
                  <div
                    key={cat.id}
                    draggable
                    onDragStart={() => onDragStart(cat.id)}
                    onDragOver={onDragOver}
                    onDrop={() => onDrop(cat.id)}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`flex items-center gap-3 p-3 rounded-input cursor-pointer mb-1 border transition-all ${
                      isOpen ? "bg-accent/10 border-accent/30" : "border-transparent hover:bg-surface-variant"
                    } ${dragId === cat.id ? "opacity-40" : ""}`}
                  >
                    <GripVertical className="w-3.5 h-3.5 text-text-tertiary flex-shrink-0 cursor-grab" />
                    <div className="w-10 h-10 rounded-input bg-primary-surface text-primary flex items-center justify-center text-base font-semibold flex-shrink-0">
                      {cat.name[0]?.toUpperCase() ?? "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-medium text-text-primary truncate">{cat.name}</p>
                      <p className="text-[11.5px] text-text-tertiary">
                        {cat.subcategories.length} subcategories · {cat.productCount} products
                      </p>
                    </div>
                    <CategoryToggle cat={cat} />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setModalDraft({
                          id: cat.id,
                          name: cat.name,
                          type: "parent",
                          active: cat.active,
                        });
                        setDefaultParentId(null);
                        setModalOpen(true);
                      }}
                      className="w-7 h-7 rounded-md hover:bg-surface-variant text-text-tertiary flex items-center justify-center"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setToDelete({ id: cat.id, name: cat.name });
                      }}
                      className="w-7 h-7 rounded-md hover:bg-error-surface text-error flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="col-span-3 bg-surface rounded-card shadow-card overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-divider">
            <div>
              <p className="text-[11px] text-text-tertiary font-medium tracking-wider uppercase">
                Subcategories under
              </p>
              <p className="text-[15px] font-semibold text-text-primary mt-0.5">
                {selectedCategory?.name ?? "—"}{" "}
                <span className="text-text-tertiary font-normal">
                  ({selectedCategory?.subcategories.length ?? 0})
                </span>
              </p>
            </div>
            {selectedCategory && (
              <button
                onClick={() => {
                  setModalDraft({
                    name: "",
                    type: "subcategory",
                    parentId: selectedCategory.id,
                  });
                  setDefaultParentId(selectedCategory.id);
                  setModalOpen(true);
                }}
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
                  className="flex items-center gap-3 p-3 rounded-input bg-surface border border-divider mb-1.5"
                >
                  <div className="w-10 h-10 rounded-input bg-surface-variant flex items-center justify-center text-base flex-shrink-0">
                    📦
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-medium text-text-primary">{sub.name}</p>
                    <p className="text-[11.5px] text-text-tertiary mt-0.5">
                      {sub.productCount ?? 0} products
                    </p>
                  </div>
                  <span className="px-2 py-0.5 bg-surface-variant text-text-secondary rounded-pill text-[11px] font-mono">
                    /{sub.slug}
                  </span>
                  <button
                    onClick={() =>
                      setToDelete({
                        id: sub.id,
                        name: sub.name,
                        parentId: selectedCategory.id,
                      })
                    }
                    className="w-7 h-7 rounded-md hover:bg-error-surface text-error flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : selectedCategory ? (
            <div className="flex flex-col items-center justify-center h-[200px] gap-2">
              <p className="text-sm text-text-secondary font-medium">No subcategories yet</p>
              <p className="text-xs text-text-tertiary">Click &ldquo;Add Subcategory&rdquo; above</p>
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
