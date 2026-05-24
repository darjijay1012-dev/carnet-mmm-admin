"use client";

import { useState } from "react";
import { Upload, Plus, Edit, Trash2, CheckCircle } from "lucide-react";
import { StatusChip } from "@/components/shared/status-chip";
import { formatINR } from "@/lib/utils/currency";

interface Zone {
  id: string;
  letter: string;
  name: string;
  coverage: string;
  pincodes: string;
  deliveryDays: string;
  charge: number;
  freeAbove: number | "Always Free";
  color: string;
}

const zones: Zone[] = [
  { id: "A", letter: "A", name: "Zone A", coverage: "Godhra City", pincodes: "389001, 389002, 389003", deliveryDays: "Same / Next Day", charge: 0, freeAbove: "Always Free", color: "#2D9B4E" },
  { id: "B", letter: "B", name: "Zone B", coverage: "Panchmahal District", pincodes: "Halol, Kalol, Lunawada (15 pincodes)", deliveryDays: "1 – 2 Days", charge: 40, freeAbove: 499, color: "#E8A020" },
  { id: "C", letter: "C", name: "Zone C", coverage: "Rest of Gujarat", pincodes: "Ahmedabad, Vadodara, Anand + 42 cities", deliveryDays: "2 – 4 Days", charge: 60, freeAbove: 799, color: "#1C2951" },
  { id: "D", letter: "D", name: "Zone D", coverage: "Pan India", pincodes: "All other serviceable pincodes", deliveryDays: "4 – 7 Days", charge: 80, freeAbove: 999, color: "#6D40C7" },
];

function checkPincode(pincode: string): { zone: Zone; message: string } | null {
  if (pincode === "389001") return { zone: zones[0], message: "Godhra City · Free Delivery" };
  if (pincode.startsWith("389")) return { zone: zones[1], message: "Panchmahal District · ₹40 delivery" };
  if (pincode.startsWith("38") || pincode.startsWith("39")) return { zone: zones[2], message: "Gujarat · ₹60 delivery" };
  return { zone: zones[3], message: "Pan India · ₹80 delivery" };
}

export default function ZonesPage() {
  const [pincodeQuery, setPincodeQuery] = useState("389001");
  const [pincodeResult, setPincodeResult] = useState<ReturnType<typeof checkPincode>>(checkPincode("389001"));

  const handleCheck = () => {
    if (pincodeQuery.length === 6) {
      setPincodeResult(checkPincode(pincodeQuery));
    }
  };

  return (
    <div>
      {/* Header row */}
      <div className="flex items-center justify-between mb-5" style={{ marginTop: -8 }}>
        <p className="text-text-secondary" style={{ fontSize: 12.5 }}>
          4 active zones · last updated 12 May 2026
        </p>
        <div className="flex gap-2">
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2">
            <Upload className="w-3.5 h-3.5" />
            Import Pincodes
          </button>
          <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2">
            <Plus className="w-3.5 h-3.5" />
            Add Zone
          </button>
        </div>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 320px" }}>
        {/* Zones Table */}
        <div className="bg-surface rounded-card shadow-card overflow-hidden">
          <table className="w-full" style={{ borderCollapse: "collapse" }}>
            <thead style={{ background: "#EEEDF0" }}>
              <tr>
                {["Zone", "Coverage", "Delivery Days", "Charge", "Free Above", "Status", "Actions"].map((h) => (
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
              {zones.map((zone, i) => (
                <tr
                  key={zone.id}
                  style={{
                    background: i % 2 ? "#FAFAFA" : "#fff",
                    borderBottom: "1px solid #E8E9ED",
                  }}
                >
                  <td className="px-4 py-3">
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          background: `${zone.color}18`,
                          color: zone.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 15,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {zone.letter}
                      </div>
                      <div>
                        <p style={{ fontSize: 13.5, fontWeight: 600, color: "#1A1A2E" }}>
                          {zone.name}
                        </p>
                        <p style={{ fontSize: 11, color: "#9298A8" }}>{zone.coverage}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4">
                    <span style={{ fontSize: 12, color: "#4F5369" }}>{zone.pincodes}</span>
                  </td>
                  <td className="px-4">
                    <span style={{ fontSize: 12.5, fontWeight: 500, color: "#1A1A2E" }}>
                      {zone.deliveryDays}
                    </span>
                  </td>
                  <td className="px-4 text-right">
                    <span
                      style={{
                        fontWeight: 600,
                        fontVariantNumeric: "tabular-nums",
                        color: zone.charge === 0 ? "#2D9B4E" : "#1A1A2E",
                      }}
                    >
                      {zone.charge === 0 ? "FREE" : formatINR(zone.charge)}
                    </span>
                  </td>
                  <td className="px-4 text-right">
                    <span style={{ fontVariantNumeric: "tabular-nums", fontSize: 12, color: "#4F5369" }}>
                      {typeof zone.freeAbove === "string"
                        ? zone.freeAbove
                        : `₹${zone.freeAbove}`}
                    </span>
                  </td>
                  <td className="px-4">
                    <StatusChip status="Active" size="sm" />
                  </td>
                  <td className="px-4">
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 7,
                          background: "#EEEDF0",
                          border: "none",
                          cursor: "pointer",
                          color: "#4F5369",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Edit style={{ width: 13, height: 13 }} />
                      </button>
                      <button
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 7,
                          background: "#FDECEE",
                          border: "none",
                          cursor: "pointer",
                          color: "#E63946",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Trash2 style={{ width: 13, height: 13 }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Pincode Checker */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <p style={{ fontSize: 14, fontWeight: 600, color: "#1A1A2E", marginBottom: 4 }}>
              Pincode Checker
            </p>
            <p style={{ fontSize: 11.5, color: "#4F5369", marginBottom: 14 }}>
              Look up zone, charge and ETA
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={pincodeQuery}
                onChange={(e) => setPincodeQuery(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit pincode"
                className="bg-surface-variant border border-divider rounded-input h-10 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary font-normal flex-1"
              />
              <button
                onClick={handleCheck}
                disabled={pincodeQuery.length !== 6}
                className="bg-accent hover:bg-accent-dark disabled:opacity-50 text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex-shrink-0"
              >
                Check
              </button>
            </div>

            {pincodeResult && (
              <div
                style={{
                  marginTop: 14,
                  padding: 14,
                  background: "linear-gradient(135deg, rgba(45,155,78,0.08), rgba(45,155,78,0.02))",
                  borderRadius: 10,
                  border: "1px solid rgba(45,155,78,0.2)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: "#2D9B4E",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CheckCircle style={{ width: 14, height: 14 }} />
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: "#2D9B4E" }}>
                      Serviceable in {pincodeResult.zone.name}
                    </p>
                    <p style={{ fontSize: 11, color: "#9298A8" }}>
                      {pincodeResult.zone.coverage} · {pincodeQuery}
                    </p>
                  </div>
                </div>
                <div
                  style={{
                    marginTop: 12,
                    paddingTop: 12,
                    borderTop: "1px solid rgba(45,155,78,0.2)",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                  }}
                >
                  <div>
                    <p style={{ fontSize: 10.5, color: "#9298A8", letterSpacing: 0.3 }}>CHARGE</p>
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: pincodeResult.zone.charge === 0 ? "#2D9B4E" : "#1A1A2E",
                      }}
                    >
                      {pincodeResult.zone.charge === 0 ? "FREE" : formatINR(pincodeResult.zone.charge)}
                    </p>
                  </div>
                  <div>
                    <p style={{ fontSize: 10.5, color: "#9298A8", letterSpacing: 0.3 }}>ESTIMATED</p>
                    <p style={{ fontSize: 14, fontWeight: 600, color: "#1A1A2E" }}>
                      {pincodeResult.zone.deliveryDays}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Zone Coverage Map */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <p style={{ fontSize: 14, fontWeight: 600, color: "#1A1A2E" }}>Zone Coverage Map</p>
            <p style={{ fontSize: 11.5, color: "#9298A8", marginTop: 2, marginBottom: 12 }}>
              Gujarat district view
            </p>
            <div
              style={{
                aspectRatio: "1 / 0.7",
                borderRadius: 10,
                background: "#F8F4EC",
                position: "relative",
                overflow: "hidden",
                border: "1px solid #E8E9ED",
              }}
            >
              <svg
                width="100%"
                height="100%"
                viewBox="0 0 280 196"
                preserveAspectRatio="xMidYMid meet"
              >
                <path
                  d="M30 80 Q40 50 70 45 L120 30 Q160 25 195 40 Q230 55 240 90 Q245 120 220 145 Q190 170 150 170 Q110 170 80 160 Q50 150 35 130 Q25 105 30 80 Z"
                  fill="#EDE4D2"
                  stroke="#E8E9ED"
                  strokeWidth="1"
                />
                <circle cx="140" cy="100" r="22" fill="#2D9B4E" fillOpacity="0.35" stroke="#2D9B4E" strokeWidth="1.5" />
                <circle cx="140" cy="100" r="6" fill="#2D9B4E" />
                <text x="140" y="78" fontSize="9" textAnchor="middle" fontWeight="600" fill="#2D9B4E">Zone A · Godhra</text>
                <circle cx="115" cy="120" r="35" fill="#E8A020" fillOpacity="0.18" stroke="#E8A020" strokeWidth="1.2" strokeDasharray="3 2" />
                <text x="100" y="148" fontSize="8" fill="#E8A020" fontWeight="600">Zone B</text>
                <circle cx="120" cy="100" r="68" fill="#1C2951" fillOpacity="0.06" stroke="#1C2951" strokeWidth="1" strokeDasharray="4 3" />
                <text x="200" y="50" fontSize="8" fill="#1C2951" fontWeight="600">Zone C</text>
                <text x="240" y="190" fontSize="8" fill="#6D40C7" fontWeight="600">Zone D · Rest of India</text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
