"use client";

import { useState } from "react";
import { Plus, Edit, Trash2, Layers, Upload } from "lucide-react";
import { CategoryModal } from "@/components/features/categories/category-modal";
import { mockCategories, Subcategory } from "@/lib/mock/categories";

export default function CategoriesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(mockCategories[0]?.id ?? "");
  const [toggleStates, setToggleStates] = useState<Record<string, boolean>>(
    Object.fromEntries(mockCategories.map((c) => [c.id, c.active]))
  );
  const [subToggleStates, setSubToggleStates] = useState<Record<string, boolean>>({});

  const selectedCategory = mockCategories.find((c) => c.id === selectedCategoryId);
  const totalSubs = mockCategories.reduce((s, c) => s + c.subcategories.length, 0);

  function toggleCategory(id: string) {
    setToggleStates((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleSub(id: string, defaultVal: boolean) {
    setSubToggleStates((prev) => ({ ...prev, [id]: id in prev ? !prev[id] : !defaultVal }));
  }

  const ICON_COLORS = ["#EBF0FF", "#EEEDF0"] as const;
  const ICON_TEXT_COLORS = ["#1C2951", "#4F5369"] as const;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: -8 }}>
        <p style={{ fontSize: 12.5, color: "#4F5369" }}>
          {mockCategories.length} parent categories · {totalSubs} subcategories total
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2">
            <Upload style={{ width: 13.5, height: 13.5 }} />
            Import
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2"
          >
            <Plus style={{ width: 13.5, height: 13.5 }} />
            Add Category
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 3fr", gap: 16 }}>
        {/* Left: Parent Categories */}
        <div className="bg-surface rounded-card shadow-card overflow-hidden">
          <div
            style={{
              padding: "16px 20px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #E8E9ED",
            }}
          >
            <div>
              <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E" }}>
                Parent Categories{" "}
                <span style={{ color: "#9298A8", fontWeight: 400 }}>({mockCategories.length})</span>
              </p>
              <p style={{ fontSize: 11.5, color: "#9298A8", marginTop: 2 }}>
                Click to view subcategories
              </p>
            </div>
            <Layers style={{ width: 16, height: 16, color: "#9298A8" }} />
          </div>
          <div style={{ padding: 12, overflowY: "auto", maxHeight: 700 }}>
            {mockCategories.map((cat, i) => {
              const isOpen = selectedCategoryId === cat.id;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px",
                    borderRadius: 10,
                    background: isOpen ? "rgba(232,160,32,0.08)" : "transparent",
                    border: isOpen ? "1px solid rgba(232,160,32,0.3)" : "1px solid transparent",
                    cursor: "pointer",
                    marginBottom: 4,
                    transition: "all 0.15s",
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: ICON_COLORS[i % 2],
                      color: ICON_TEXT_COLORS[i % 2],
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                      flexShrink: 0,
                    }}
                  >
                    {cat.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13.5, fontWeight: 500, color: "#1A1A2E", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{cat.name}</p>
                    <p style={{ fontSize: 11.5, color: "#9298A8" }}>{cat.subcategories.length} subcategories</p>
                  </div>
                  {/* Toggle */}
                  <div
                    onClick={(e) => { e.stopPropagation(); toggleCategory(cat.id); }}
                    style={{
                      position: "relative",
                      width: 30,
                      height: 16,
                      borderRadius: 100,
                      background: toggleStates[cat.id] ? "#E8A020" : "#EEEDF0",
                      border: toggleStates[cat.id] ? "none" : "1px solid #E8E9ED",
                      cursor: "pointer",
                      flexShrink: 0,
                      transition: "background 0.2s",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: toggleStates[cat.id] ? 2 : 1,
                        left: toggleStates[cat.id] ? 14 : 2,
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: "#fff",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                        transition: "left 0.2s",
                      }}
                    />
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); setModalOpen(true); }}
                    style={{ width: 28, height: 28, borderRadius: 7, background: "transparent", border: "none", cursor: "pointer", color: "#9298A8", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                  >
                    <Edit style={{ width: 13, height: 13 }} />
                  </button>
                  <button
                    onClick={(e) => e.stopPropagation()}
                    style={{ width: 28, height: 28, borderRadius: 7, background: "transparent", border: "none", cursor: "pointer", color: "#E63946", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                  >
                    <Trash2 style={{ width: 13, height: 13 }} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Subcategories */}
        <div className="bg-surface rounded-card shadow-card overflow-hidden">
          <div
            style={{
              padding: "16px 20px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #E8E9ED",
            }}
          >
            <div>
              <p style={{ fontSize: 11, color: "#9298A8", fontWeight: 500, letterSpacing: 0.4, textTransform: "uppercase" }}>
                SUBCATEGORIES UNDER
              </p>
              <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginTop: 2 }}>
                {selectedCategory?.icon} {selectedCategory?.name}{" "}
                <span style={{ color: "#9298A8", fontWeight: 400 }}>({selectedCategory?.subcategories.length ?? 0})</span>
              </p>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              className="border border-primary text-primary font-medium text-sm rounded-button h-9 px-3 hover:bg-primary-surface transition-colors flex items-center gap-1.5"
            >
              <Plus style={{ width: 13.5, height: 13.5 }} />
              Add Subcategory
            </button>
          </div>

          {selectedCategory && selectedCategory.subcategories.length > 0 ? (
            <div style={{ padding: 12, overflowY: "auto", maxHeight: 700 }}>
              {selectedCategory.subcategories.map((sub: Subcategory) => {
                const subActive = sub.id in subToggleStates ? subToggleStates[sub.id] : sub.active;
                const slug = `/${sub.name.toLowerCase().replace(/[^a-z]+/g, "-")}`;
                return (
                  <div
                    key={sub.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px",
                      borderRadius: 10,
                      background: "#fff",
                      border: "1px solid #E8E9ED",
                      marginBottom: 6,
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: "#EEEDF0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 18,
                        flexShrink: 0,
                      }}
                    >
                      📦
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 13.5, fontWeight: 500, color: "#1A1A2E" }}>{sub.name}</p>
                      <p style={{ fontSize: 11.5, color: "#9298A8", marginTop: 2 }}>{sub.productCount} products</p>
                    </div>
                    <span
                      style={{
                        padding: "3px 8px",
                        background: "#EEEDF0",
                        color: "#4F5369",
                        borderRadius: 100,
                        fontSize: 11,
                        fontWeight: 500,
                        whiteSpace: "nowrap",
                        fontFamily: "ui-monospace, Menlo, monospace",
                      }}
                    >
                      SLUG: {slug}
                    </span>
                    {/* Toggle */}
                    <div
                      onClick={() => toggleSub(sub.id, sub.active)}
                      style={{
                        position: "relative",
                        width: 30,
                        height: 16,
                        borderRadius: 100,
                        background: subActive ? "#E8A020" : "#EEEDF0",
                        border: subActive ? "none" : "1px solid #E8E9ED",
                        cursor: "pointer",
                        flexShrink: 0,
                        transition: "background 0.2s",
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          top: subActive ? 2 : 1,
                          left: subActive ? 14 : 2,
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          background: "#fff",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                          transition: "left 0.2s",
                        }}
                      />
                    </div>
                    <button
                      style={{ width: 28, height: 28, borderRadius: 7, background: "#EEEDF0", border: "none", cursor: "pointer", color: "#4F5369", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                    >
                      <Edit style={{ width: 13, height: 13 }} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 200, gap: 8 }}>
              <p style={{ fontSize: 14, color: "#4F5369", fontWeight: 500 }}>No subcategories yet</p>
              <p style={{ fontSize: 12, color: "#9298A8" }}>Click &ldquo;Add Subcategory&rdquo; to create one</p>
            </div>
          )}
        </div>
      </div>

      <CategoryModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
