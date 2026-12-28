"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { Switch } from "@/components/shared/switch";
import { ApiError } from "@/lib/api/client";
import {
  AdminCategory,
  useAdminCategories,
  useCreateCategory,
  useCreateSubcategory,
  useUpdateCategoryById,
  useUpdateSubcategory,
} from "@/lib/api/categories";
import { slugify } from "@/lib/utils/slug";

export interface CategoryModalDraft {
  /** Set when editing an existing category / subcategory. */
  id?: string;
  name: string;
  slug?: string;
  type: "parent" | "subcategory";
  parentId?: string;
  active?: boolean;
}

interface CategoryModalProps {
  open: boolean;
  onClose: () => void;
  draft?: CategoryModalDraft | null;
  defaultParentId?: string | null;
  /** Called with the saved record's parent id, so the page can select it. */
  onSaved?: (parentId: string) => void;
}

type FieldErrors = Partial<Record<"name" | "slug" | "parentId", string>>;

const inputCls = (invalid?: boolean) =>
  `bg-surface-variant border rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none w-full font-normal ${
    invalid ? "border-error focus:border-error" : "border-divider focus:border-primary"
  }`;

export function CategoryModal({ open, onClose, draft, defaultParentId, onSaved }: CategoryModalProps) {
  const categories = useAdminCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategoryById();
  const createSub = useCreateSubcategory();
  const updateSub = useUpdateSubcategory();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState<"parent" | "subcategory">("parent");
  const [parentId, setParentId] = useState("");
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!open) return;
    setName(draft?.name ?? "");
    setSlug(draft?.slug ?? "");
    setType(draft?.type ?? (defaultParentId ? "subcategory" : "parent"));
    setParentId(draft?.parentId ?? defaultParentId ?? "");
    setActive(draft?.active ?? true);
    setErrors({});
  }, [open, draft, defaultParentId]);

  const isEdit = !!draft?.id;
  const isSub = type === "subcategory";
  const submitting =
    createCategory.isPending || updateCategory.isPending || createSub.isPending || updateSub.isPending;
  const slugPreview = slug.trim() ? slugify(slug) : slugify(name);
  const noun = isSub ? "Subcategory" : "Category";

  async function handleSave() {
    if (submitting) return;
    const next: FieldErrors = {};
    if (!name.trim()) next.name = `${noun} name is required`;
    if (isSub && !parentId) next.parentId = "Choose which category it goes inside";
    if (slug.trim() && !slugify(slug)) next.slug = "Use letters or numbers";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = { name: name.trim(), ...(slug.trim() ? { slug: slugify(slug) } : {}) };
    try {
      if (isSub && isEdit) {
        await updateSub.mutateAsync({ parentId, id: draft!.id!, ...body });
        toast.success("Subcategory updated");
      } else if (isSub) {
        await createSub.mutateAsync({ parentId, ...body });
        toast.success(`Added "${body.name}"`);
      } else if (isEdit) {
        await updateCategory.mutateAsync({ id: draft!.id!, ...body, active });
        toast.success("Category updated");
      } else {
        const created = await createCategory.mutateAsync({ ...body, active });
        toast.success(`Created "${created.name}"`);
        onSaved?.(created.id);
        onClose();
        return;
      }
      onSaved?.(parentId || draft?.id || "");
      onClose();
    } catch (err) {
      const e = err as ApiError;
      if (e.field === "name" || e.field === "slug") setErrors({ [e.field]: e.message });
      toast.error(e.message || "Couldn't save");
    }
  }

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={`${isEdit ? "Edit" : "Add"} ${noun}`}
      width="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="category-form"
            disabled={submitting}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors disabled:opacity-60"
          >
            {submitting ? "Saving…" : `Save ${noun}`}
          </button>
        </>
      }
    >
      <form
        id="category-form"
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void handleSave();
        }}
        noValidate
      >
        {!isEdit && (
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-3">What kind?</label>
            <div className="flex gap-4">
              {(["parent", "subcategory"] as const).map((t) => (
                <label
                  key={t}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-card border cursor-pointer transition-colors ${
                    type === t ? "border-accent bg-accent/5 text-accent" : "border-divider text-text-secondary hover:border-primary/50"
                  }`}
                >
                  <input
                    type="radio"
                    className="hidden"
                    checked={type === t}
                    onChange={() => {
                      setType(t);
                      setErrors({});
                    }}
                  />
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      type === t ? "border-accent" : "border-divider"
                    }`}
                  >
                    {type === t && <div className="w-2 h-2 rounded-full bg-accent" />}
                  </div>
                  <span className="text-sm font-medium">{t === "parent" ? "A main category" : "Inside another one"}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {isSub && (
          <div>
            <label htmlFor="category-parent" className="block text-text-secondary text-sm font-medium mb-2">
              Inside which one? <span className="text-error">*</span>
            </label>
            <select
              id="category-parent"
              value={parentId}
              disabled={isEdit}
              onChange={(e) => {
                setParentId(e.target.value);
                setErrors((p) => ({ ...p, parentId: undefined }));
              }}
              className={`${inputCls(!!errors.parentId)} disabled:opacity-60`}
            >
              <option value="">
                {categories.isLoading ? "Loading categories…" : "Choose a category"}
              </option>
              {(categories.data ?? []).map((c: AdminCategory) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.parentId && <p className="text-error text-xs mt-1.5">{errors.parentId}</p>}
          </div>
        )}

        <div>
          <label htmlFor="category-name" className="block text-text-secondary text-sm font-medium mb-2">
            {noun} Name <span className="text-error">*</span>
          </label>
          <input
            id="category-name"
            type="text"
            autoFocus
            maxLength={80}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((p) => ({ ...p, name: undefined }));
            }}
            placeholder={isSub ? "e.g. Notebooks" : "e.g. School Stationery"}
            className={inputCls(!!errors.name)}
          />
          {errors.name && <p className="text-error text-xs mt-1.5">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="category-slug" className="block text-text-secondary text-sm font-medium mb-2">
            Web address <span className="text-text-tertiary font-normal">(optional)</span>
          </label>
          <input
            id="category-slug"
            type="text"
            maxLength={80}
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setErrors((p) => ({ ...p, slug: undefined }));
            }}
            placeholder={isEdit ? "Leave it as it is" : "Made from the name by itself"}
            className={inputCls(!!errors.slug)}
          />
          {errors.slug ? (
            <p className="text-error text-xs mt-1.5">{errors.slug}</p>
          ) : (
            <p className="text-text-tertiary text-xs mt-1.5">
              /{slugPreview || (isSub ? "subcategory" : "category")}
              {isEdit && !slug.trim() && draft?.slug ? ` · currently /${draft.slug}` : ""}
            </p>
          )}
        </div>

        {!isSub && (
          <div className="flex items-center justify-between pt-2 border-t border-divider">
            <div>
              <p className="text-text-primary text-sm font-medium">Show it in the app</p>
              <p className="text-text-tertiary text-xs mt-0.5">Turn off to hide it from customers</p>
            </div>
            <Switch checked={active} onChange={setActive} label="Show it in the app" />
          </div>
        )}
      </form>
    </ModalWrapper>
  );
}
