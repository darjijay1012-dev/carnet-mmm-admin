"use client";

import { useState } from "react";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { mockCategories } from "@/lib/mock/categories";

interface CategoryModalProps {
  open: boolean;
  onClose: () => void;
  editCategory?: { id: string; name: string; type: "parent" | "subcategory"; parentId?: string; active: boolean } | null;
}

export function CategoryModal({ open, onClose, editCategory }: CategoryModalProps) {
  const [name, setName] = useState(editCategory?.name ?? "");
  const [type, setType] = useState<"parent" | "subcategory">(editCategory?.type ?? "parent");
  const [parentId, setParentId] = useState(editCategory?.parentId ?? "");
  const [active, setActive] = useState(editCategory?.active ?? true);

  function handleSave() {
    onClose();
  }

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={editCategory ? "Edit Category" : "Add Category"}
      width="max-w-md"
      footer={
        <>
          <button
            onClick={onClose}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors"
          >
            Save Category
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Category Name */}
        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">
            Category Name <span className="text-error">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. School Stationery"
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
          />
        </div>

        {/* Type Radio */}
        <div>
          <label className="block text-text-secondary text-sm font-medium mb-3">Type</label>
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
                  onChange={() => setType(t)}
                />
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    type === t ? "border-accent" : "border-divider"
                  }`}
                >
                  {type === t && <div className="w-2 h-2 rounded-full bg-accent" />}
                </div>
                <span className="text-sm font-medium capitalize">{t === "parent" ? "Parent Category" : "Subcategory"}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Parent dropdown (only for subcategory) */}
        {type === "subcategory" && (
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              Parent Category <span className="text-error">*</span>
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
            >
              <option value="">Select parent category</option>
              {mockCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Active Toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-divider">
          <div>
            <p className="text-text-primary text-sm font-medium">Active</p>
            <p className="text-text-tertiary text-xs mt-0.5">Visible on the customer app</p>
          </div>
          <div
            onClick={() => setActive(!active)}
            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${active ? "bg-accent" : "bg-surface-variant border border-divider"}`}
          >
            <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${active ? "translate-x-5" : "translate-x-0.5"}`} />
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}
