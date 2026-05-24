"use client";

import { useMemo } from "react";
import { Truck, Package, Check, AlertTriangle, RefreshCw, ChevronRight, ChevronDown } from "lucide-react";
import { StatusChip } from "@/components/shared/status-chip";
import { mockOrders } from "@/lib/mock/orders";

const DELIVERY_DATA = [
  { id: "HH-028491", name: "Salim Husain", addr: "Polan Bazaar, Godhra", awb: "SR8290183928", agent: "Rizwan K.", zone: "A", status: "Out for Delivery", eta: "Today 4 PM" },
  { id: "HH-028490", name: "Priya Shah", addr: "Alkapuri, Vadodara", awb: "SR8290183920", agent: "Vivek P.", zone: "C", status: "Out for Delivery", eta: "Today 6 PM" },
  { id: "HH-028489", name: "Rajan Patel", addr: "Kalol Road, Godhra", awb: "SR8290183915", agent: "—", zone: "A", status: "Packed", eta: "18 May" },
  { id: "HH-028488", name: "Zainab M.", addr: "Maninagar, Ahmedabad", awb: "SR8290183911", agent: "Akash D.", zone: "C", status: "Dispatched", eta: "19 May" },
  { id: "HH-028485", name: "Vikram Joshi", addr: "Halol Township", awb: "SR8290183886", agent: "Rizwan K.", zone: "B", status: "Out for Delivery", eta: "Today 7 PM" },
  { id: "HH-028484", name: "Nasreen Bohra", addr: "Lunawada Market Rd", awb: "SR8290183872", agent: "Vivek P.", zone: "B", status: "Dispatched", eta: "18 May" },
  { id: "HH-028477", name: "Karan Mehta", addr: "Godhra Station Rd", awb: "SR8290183841", agent: "Akash D.", zone: "A", status: "Delivered", eta: "—" },
  { id: "HH-028475", name: "Fatema K.", addr: "Pinjarwad, Godhra", awb: "SR8290183829", agent: "Rizwan K.", zone: "A", status: "Out for Delivery", eta: "Today 5 PM" },
];

const AGENTS = [
  { name: "Rizwan Khan", total: 8, done: 6, palette: "#2D9B4E" },
  { name: "Vivek Patel", total: 6, done: 4, palette: "#1C2951" },
  { name: "Akash Desai", total: 5, done: 3, palette: "#E8650A" },
];

export default function DeliveryPage() {
  const outForDelivery = useMemo(() => mockOrders.filter((o) => o.status === "Out for Delivery").length, []);
  const dispatchedToday = useMemo(() => mockOrders.filter((o) => o.status === "Dispatched").length, []);
  const deliveredToday = useMemo(() => mockOrders.filter((o) => o.status === "Delivered").length, []);

  const kpiCards = [
    { label: "Out for Delivery", value: String(outForDelivery || 4), color: "#F59E0B", icon: Truck },
    { label: "Dispatched Today", value: String(dispatchedToday || 11), color: "#1C2951", icon: Package },
    { label: "Delivered Today", value: String(deliveredToday || 18), color: "#2D9B4E", icon: Check },
    { label: "Failed Delivery", value: "1", color: "#E63946", icon: AlertTriangle },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        {kpiCards.map(({ label, value, color, icon: Icon }) => {
          const valueColor = color === "#1C2951" || color === "#2D9B4E" ? "#1A1A2E" : color;
          return (
            <div key={label} className="bg-surface rounded-card shadow-card p-5 flex items-center gap-4">
              <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}18`, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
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

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Filters */}
          <div className="bg-surface rounded-card shadow-card" style={{ padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#EEEDF0", borderRadius: 10, padding: "0 10px", height: 36, fontSize: 12, color: "#4F5369" }}>
                📅 17 May 2026
              </div>
              {["All Zones", "All Agents", "All Statuses"].map((f) => (
                <div key={f} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#fff", border: "1px solid #E8E9ED", borderRadius: 10, padding: "0 10px", height: 36, fontSize: 12, color: "#4F5369", cursor: "pointer" }}>
                  {f} <ChevronDown style={{ width: 12, height: 12 }} />
                </div>
              ))}
              <div style={{ flex: 1 }} />
              <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-9 px-3 transition-colors flex items-center gap-2">
                <RefreshCw style={{ width: 13, height: 13 }} />
                Sync Shiprocket
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="bg-surface rounded-card shadow-card overflow-hidden">
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#EEEDF0" }}>
                <tr>
                  {["Order ID", "Customer", "Address", "AWB", "Agent", "Zone", "Status", "ETA", ""].map((h) => (
                    <th key={h} className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-4" style={{ height: 44 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DELIVERY_DATA.map((row, i) => (
                  <tr key={row.id} style={{ background: i % 2 ? "#FAFAFA" : "#fff", borderBottom: "1px solid #E8E9ED" }}>
                    <td className="px-4 py-3">
                      <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12.5, fontWeight: 500, color: "#1C2951" }}>{row.id}</span>
                    </td>
                    <td className="px-4">
                      <span style={{ fontWeight: 500, fontSize: 13, color: "#1A1A2E" }}>{row.name}</span>
                    </td>
                    <td className="px-4">
                      <span style={{ fontSize: 12, color: "#4F5369" }}>{row.addr}</span>
                    </td>
                    <td className="px-4">
                      <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11.5, color: "#4F5369" }}>{row.awb}</span>
                    </td>
                    <td className="px-4">
                      <span style={{ fontSize: 12, color: row.agent === "—" ? "#9298A8" : "#1A1A2E" }}>{row.agent}</span>
                    </td>
                    <td className="px-4">
                      <span style={{ padding: "2px 8px", background: "#EEEDF0", borderRadius: 100, fontSize: 11, fontWeight: 500, color: "#4F5369" }}>{row.zone}</span>
                    </td>
                    <td className="px-4">
                      <StatusChip status={row.status} size="sm" />
                    </td>
                    <td className="px-4">
                      <span style={{ fontSize: 12, color: "#4F5369" }}>{row.eta}</span>
                    </td>
                    <td className="px-4 text-right">
                      <button style={{ padding: "6px 12px", borderRadius: 8, background: "#fff", border: "1.5px solid #E8E9ED", color: "#1A1A2E", fontSize: 11.5, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        Track <ChevronRight style={{ width: 12, height: 12 }} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Agent Performance Sidebar */}
        <div className="bg-surface rounded-card shadow-card" style={{ padding: 18, overflow: "auto" }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E" }}>Delivery Agents Today</p>
          <p style={{ fontSize: 11.5, color: "#4F5369", marginTop: 2, marginBottom: 16 }}>17 May · 3 active</p>

          {AGENTS.map((agent) => {
            const pct = Math.round((agent.done / agent.total) * 100);
            const initials = agent.name.split(" ").map((n) => n[0]).join("").slice(0, 2);
            return (
              <div key={agent.name} style={{ padding: "12px 0", borderBottom: "1px solid #E8E9ED" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: agent.palette, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                    {initials}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "#1A1A2E" }}>{agent.name}</p>
                    <p style={{ fontSize: 11, color: "#9298A8" }}>{agent.done}/{agent.total} deliveries</p>
                  </div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "#2D9B4E" }}>{pct}%</p>
                </div>
                <div style={{ height: 6, background: "#EEEDF0", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: "#2D9B4E", borderRadius: 3 }} />
                </div>
              </div>
            );
          })}

          <div style={{ marginTop: 16, padding: 12, background: "#FFF8E6", borderRadius: 10 }}>
            <p style={{ fontSize: 12, fontWeight: 500, color: "#C47E10", marginBottom: 4 }}>Zone B coverage low</p>
            <p style={{ fontSize: 11.5, color: "#4F5369" }}>Consider assigning a second agent for tomorrow&apos;s batch.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
