"use client";

import { useState, useMemo } from "react";
import { AlertTriangle, Package, Check, Upload, Download, TrendingDown, X } from "lucide-react";
import { StatusChip } from "@/components/shared/status-chip";
import { formatDate } from "@/lib/utils/date";
import { mockProducts } from "@/lib/mock/products";

type InventoryTab = "All Products" | "Low Stock" | "Out of Stock" | "Best Sellers";

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState<InventoryTab>("All Products");
  const [stockValues, setStockValues] = useState<Record<string, number>>(
    Object.fromEntries(mockProducts.map((p) => [p.id, p.stock]))
  );

  const criticalLow = mockProducts.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold);
  const outOfStock = mockProducts.filter((p) => p.stock === 0);
  const inStock = mockProducts.filter((p) => p.stock > p.lowStockThreshold);

  const tabData: { label: InventoryTab; count: number }[] = [
    { label: "All Products", count: mockProducts.length },
    { label: "Low Stock", count: criticalLow.length },
    { label: "Out of Stock", count: outOfStock.length },
    { label: "Best Sellers", count: 12 },
  ];

  const filtered = useMemo(() => {
    if (activeTab === "Low Stock") return criticalLow;
    if (activeTab === "Out of Stock") return outOfStock;
    return mockProducts;
  }, [activeTab, criticalLow, outOfStock]);

  const kpiCards = [
    { label: "Total Products", value: String(mockProducts.length), color: "#1C2951", icon: Package },
    { label: "In Stock", value: String(inStock.length), color: "#2D9B4E", icon: Check },
    { label: "Low Stock (< 10)", value: String(criticalLow.length), color: "#F59E0B", icon: AlertTriangle },
    { label: "Out of Stock", value: String(outOfStock.length), color: "#E63946", icon: X },
  ];

  function adjust(id: string, delta: number) {
    setStockValues((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Alert Banner */}
      {criticalLow.length > 0 && (
        <div
          style={{
            background: "#FFF8E6",
            borderRadius: 10,
            borderLeft: "4px solid #F59E0B",
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <AlertTriangle style={{ width: 20, height: 20, color: "#F59E0B", flexShrink: 0 }} />
          <div style={{ flex: 1, fontSize: 13.5, color: "#1A1A2E" }}>
            <strong>{criticalLow.length} products are critically low on stock</strong> — these may sell out today. Place a restock order with suppliers now.
          </div>
          <button
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button px-4 transition-colors"
            style={{ height: 34 }}
          >
            Restock Now
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        {kpiCards.map(({ label, value, color, icon: Icon }) => {
          const valueColor = color === "#1C2951" || color === "#2D9B4E" ? "#1A1A2E" : color;
          return (
            <div key={label} className="bg-surface rounded-card shadow-card p-5 flex items-center gap-4">
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${color}18`,
                  color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon style={{ width: 22, height: 22, strokeWidth: 2 }} />
              </div>
              <div>
                <p style={{ fontSize: 12, color: "#4F5369" }}>{label}</p>
                <p style={{ fontSize: 28, fontWeight: 600, lineHeight: 1.1, marginTop: 2, color: valueColor }}>{value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table Card */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {/* Tabs + actions header */}
        <div
          style={{
            padding: "12px 20px",
            display: "flex",
            alignItems: "center",
            gap: 4,
            borderBottom: "1px solid #E8E9ED",
            flexWrap: "wrap",
          }}
        >
          {tabData.map(({ label, count }) => {
            const active = activeTab === label;
            return (
              <button
                key={label}
                onClick={() => setActiveTab(label)}
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  background: active ? "#EEEDF0" : "transparent",
                  color: active ? "#1A1A2E" : "#4F5369",
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  cursor: "pointer",
                  border: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {label}
                <span
                  style={{
                    background: active ? "#1C2951" : "#EEEDF0",
                    color: active ? "#fff" : "#4F5369",
                    padding: "1px 7px",
                    borderRadius: 100,
                    fontSize: 10.5,
                    fontWeight: 600,
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
          <div style={{ flex: 1 }} />
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-3 hover:bg-surface-variant transition-colors flex items-center gap-2">
            <Upload style={{ width: 13, height: 13 }} />
            Import CSV
          </button>
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-3 hover:bg-surface-variant transition-colors flex items-center gap-2 ml-2">
            <Download style={{ width: 13, height: 13 }} />
            Export CSV
          </button>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "#EEEDF0" }}>
            <tr>
              {["Product", "SKU", "Category", "Current Stock", "Threshold", "Status", "Last Restocked", "Quick Update"].map((h) => (
                <th
                  key={h}
                  className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-4"
                  style={{ height: 44 }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((product, i) => {
              const stockVal = stockValues[product.id] ?? product.stock;
              const status = stockVal === 0 ? "Out of Stock" : stockVal <= product.lowStockThreshold ? "Low Stock" : "In Stock";
              const stockColor = stockVal === 0 ? "#E63946" : stockVal <= product.lowStockThreshold ? "#F59E0B" : "#1A1A2E";
              return (
                <tr
                  key={product.id}
                  style={{
                    background: i % 2 ? "#FAFAFA" : "#fff",
                    borderBottom: "1px solid #E8E9ED",
                  }}
                >
                  <td className="px-4 py-3">
                    <p style={{ fontSize: 13.5, fontWeight: 500, color: "#1A1A2E" }}>{product.name}</p>
                    <p style={{ fontSize: 11, color: "#9298A8" }}>{product.brand}</p>
                  </td>
                  <td className="px-4">
                    <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11.5, color: "#4F5369" }}>{product.sku}</span>
                  </td>
                  <td className="px-4">
                    <span style={{ fontSize: 12, color: "#4F5369" }}>{product.category}</span>
                  </td>
                  <td className="px-4 text-center">
                    <span style={{ fontWeight: 600, color: stockColor, fontVariantNumeric: "tabular-nums", fontSize: 15 }}>{stockVal}</span>
                  </td>
                  <td className="px-4 text-center">
                    <span style={{ fontSize: 12, color: "#9298A8" }}>{product.lowStockThreshold}</span>
                  </td>
                  <td className="px-4">
                    <StatusChip status={status} size="sm" />
                  </td>
                  <td className="px-4">
                    <span style={{ fontSize: 12, color: "#4F5369" }}>{formatDate(product.lastRestocked)}</span>
                  </td>
                  <td className="px-4 text-right">
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#fff",
                          border: "1.5px solid #E8E9ED",
                          borderRadius: 8,
                          height: 32,
                          padding: "0 4px",
                        }}
                      >
                        <button
                          onClick={() => adjust(product.id, -1)}
                          style={{ width: 22, height: 22, borderRadius: 5, background: "#EEEDF0", border: "none", cursor: "pointer", color: "#4F5369", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}
                        >
                          −
                        </button>
                        <span style={{ minWidth: 32, textAlign: "center", fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{stockVal}</span>
                        <button
                          onClick={() => adjust(product.id, 1)}
                          style={{ width: 22, height: 22, borderRadius: 5, background: "#EEEDF0", border: "none", cursor: "pointer", color: "#4F5369", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}
                        >
                          +
                        </button>
                      </div>
                      <button
                        style={{ width: 32, height: 32, borderRadius: 8, background: "#2D9B4E", color: "#fff", border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                      >
                        <Check style={{ width: 14, height: 14, strokeWidth: 2.4 }} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
