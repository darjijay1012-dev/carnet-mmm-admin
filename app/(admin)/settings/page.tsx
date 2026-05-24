"use client";

import { useState } from "react";
import { Eye, EyeOff, Settings, Sliders, AlertTriangle } from "lucide-react";

function InputField({ label, value, type = "text", disabled = false, hint }: { label: string; value: string; type?: string; disabled?: boolean; hint?: string }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label style={{ fontSize: 12, fontWeight: 500, color: "#4F5369", display: "block", marginBottom: 6 }}>{label}</label>
      <div style={{ position: "relative" }}>
        <input
          type={isPassword && !show ? "password" : "text"}
          defaultValue={value}
          disabled={disabled}
          className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal disabled:opacity-60"
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "#9298A8" }}>
            {show ? <EyeOff style={{ width: 16, height: 16 }} /> : <Eye style={{ width: 16, height: 16 }} />}
          </button>
        )}
      </div>
      {hint && <p style={{ fontSize: 11, color: "#9298A8", marginTop: 4 }}>{hint}</p>}
    </div>
  );
}

function ToggleRow({ label, description, defaultChecked = false, danger = false }: { label: string; description?: string; defaultChecked?: boolean; danger?: boolean }) {
  const [on, setOn] = useState(defaultChecked);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
      <div>
        <p style={{ fontSize: 13, fontWeight: 500, color: danger && on ? "#E63946" : "#1A1A2E" }}>{label}</p>
        {description && <p style={{ fontSize: 11.5, color: "#9298A8", marginTop: 2 }}>{description}</p>}
      </div>
      <button
        onClick={() => setOn(!on)}
        style={{
          position: "relative",
          width: 44,
          height: 24,
          borderRadius: 100,
          background: on ? (danger ? "#E63946" : "#2D9B4E") : "#E8E9ED",
          border: "none",
          cursor: "pointer",
          flexShrink: 0,
          transition: "background 0.2s",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: on ? 20 : 2,
            width: 20,
            height: 20,
            background: "#fff",
            borderRadius: "50%",
            boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
            transition: "left 0.2s",
          }}
        />
      </button>
    </div>
  );
}

const TABS = [
  { value: "general", label: "General" },
  { value: "payments", label: "Payments" },
  { value: "shipping", label: "Shipping" },
  { value: "notifications", label: "Notifications" },
  { value: "tax", label: "Tax & GST" },
  { value: "advanced", label: "Advanced" },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Tab bar card */}
      <div className="bg-surface rounded-card shadow-card" style={{ padding: 8, display: "flex", gap: 4 }}>
        {TABS.map(({ value, label }) => {
          const active = activeTab === value;
          return (
            <button
              key={value}
              onClick={() => setActiveTab(value)}
              style={{
                padding: "10px 16px",
                borderRadius: 8,
                background: active ? "#EEEDF0" : "transparent",
                color: active ? "#1A1A2E" : "#4F5369",
                fontSize: 13,
                fontWeight: active ? 600 : 500,
                cursor: "pointer",
                border: "none",
                transition: "all 0.15s",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* General Tab */}
      {activeTab === "general" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {/* Store Information */}
            <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: "#FFF8E6", color: "#E8A020", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Settings style={{ width: 18, height: 18 }} />
                </div>
                <div>
                  <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E" }}>Store Information</p>
                  <p style={{ fontSize: 11.5, color: "#4F5369" }}>Public-facing brand details</p>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <InputField label="Store Name" value="Huseni Stationery & Paper Mart" />
                <InputField label="Tagline" value="Godhra's trusted stationery destination since 1986" />
                <div>
                  <label style={{ fontSize: 12, fontWeight: 500, color: "#4F5369", display: "block", marginBottom: 6 }}>Store Address</label>
                  <div style={{ border: "1.5px solid #E8E9ED", borderRadius: 10, padding: "10px 12px", fontSize: 13, lineHeight: 1.6, color: "#1A1A2E" }}>
                    Pinjarwad, M.G. Road,<br />
                    Near Jama Masjid, Godhra,<br />
                    Panchmahal — 389001, Gujarat
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <InputField label="Phone" value="+91 98245 67890" />
                  <InputField label="Email" value="hello@huseni.in" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <InputField label="GSTIN" value="24AAACH1234C1Z5" />
                  <InputField label="FSSAI Number" value="—" />
                </div>
              </div>
            </div>

            {/* Operational Defaults */}
            <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: "#EBF0FF", color: "#1C2951", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Sliders style={{ width: 18, height: 18 }} />
                </div>
                <div>
                  <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E" }}>Operational Defaults</p>
                  <p style={{ fontSize: 11.5, color: "#4F5369" }}>App-wide configuration</p>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 500, color: "#4F5369", display: "block", marginBottom: 6 }}>Opening Hours</label>
                  <div style={{ border: "1.5px solid #E8E9ED", borderRadius: 10, overflow: "hidden" }}>
                    {[["Monday – Saturday", "10:00 AM – 9:00 PM"], ["Sunday", "10:00 AM – 6:00 PM"]].map(([day, time], i) => (
                      <div key={day} style={{ padding: "10px 12px", display: "flex", justifyContent: "space-between", fontSize: 13, borderTop: i > 0 ? "1px solid #E8E9ED" : "none" }}>
                        <span style={{ color: "#4F5369" }}>{day}</span>
                        <span style={{ fontWeight: 500, color: "#1A1A2E" }}>{time}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <InputField label="COD Maximum Order Value (₹)" value="5,000" hint="Orders above this amount must be prepaid" />
                <InputField label="Free Delivery Threshold (₹)" value="499" hint="Default for Zone B; can be overridden per zone" />
                <InputField label="Low Stock Alert Threshold" value="10" hint="Show alert when product stock drops below this" />

                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: "#FDECEE",
                    border: "1px solid rgba(230,57,70,0.25)",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginTop: 4,
                  }}
                >
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "#E63946", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <AlertTriangle style={{ width: 18, height: 18 }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: "#E63946" }}>Maintenance Mode</p>
                    <p style={{ fontSize: 11.5, color: "#4F5369", marginTop: 2 }}>Temporarily disable orders site-wide</p>
                  </div>
                  <ToggleRow label="" defaultChecked={false} danger />
                </div>
              </div>
            </div>
          </div>

          {/* Save bar */}
          <div className="bg-surface rounded-card shadow-card" style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 12 }}>
            <p style={{ flex: 1, fontSize: 12, color: "#4F5369" }}>Changes saved automatically · Last edited by Murtuza V. on 12 May, 4:18 PM</p>
            <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors">
              Discard Changes
            </button>
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-5 transition-colors">
              Save All Settings
            </button>
          </div>
        </>
      )}

      {/* Payments Tab */}
      {activeTab === "payments" && (
        <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginBottom: 16 }}>Razorpay Configuration</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <InputField label="Razorpay Key ID" value="rzp_live_••••••••••••" />
            <InputField label="Razorpay Key Secret" value="••••••••••••••••••••••••••••" type="password" />
            <InputField label="COD Maximum Order Value (₹)" value="5000" />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-5 transition-colors">Save Changes</button>
          </div>
        </div>
      )}

      {/* Shipping Tab */}
      {activeTab === "shipping" && (
        <>
          <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginBottom: 16 }}>Shiprocket Configuration</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <InputField label="Shiprocket Email" value="huseni@stationery.in" />
              <InputField label="Shiprocket Password" value="••••••••••••••••" type="password" />
            </div>
          </div>
          <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginBottom: 16 }}>Default Pickup Address</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <InputField label="Pickup Name" value="Huseni Stationery & Paper Mart" />
              <InputField label="Pickup Address" value="Pinjarwad M.G. Road, Godhra, Gujarat 389001" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <InputField label="City" value="Godhra" />
                <InputField label="State" value="Gujarat" />
                <InputField label="Pincode" value="389001" />
              </div>
              <InputField label="Phone" value="+91 2672 234567" />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-5 transition-colors">Save Changes</button>
          </div>
        </>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <>
          <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginBottom: 16 }}>Firebase Push Notifications</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <InputField label="FCM Server Key" value="AAAA••••••••••••••••••••••••••••••" type="password" />
              <InputField label="Order Alert Email" value="murtuza@husenistore.in" />
            </div>
          </div>
          <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginBottom: 16 }}>Notification Triggers</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <ToggleRow label="Order Placed" description="Send notification when new order is placed" defaultChecked />
              <ToggleRow label="Order Delivered" description="Notify customer when order is delivered" defaultChecked />
              <ToggleRow label="Low Stock Alert" description="Alert admin when product stock is below threshold" defaultChecked />
              <ToggleRow label="Return Requested" description="Notify admin on return request" defaultChecked />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-5 transition-colors">Save Changes</button>
          </div>
        </>
      )}

      {/* Tax & GST Tab */}
      {activeTab === "tax" && (
        <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginBottom: 16 }}>Tax & GST Configuration</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <InputField label="GSTIN" value="24AAACH1234C1Z5" />
            <InputField label="Default GST Rate (%)" value="18" hint="Applied to taxable products unless overridden" />
            <ToggleRow label="Show Prices with GST" description="Display GST-inclusive prices on the storefront" defaultChecked />
            <ToggleRow label="Generate GST Invoices" description="Auto-generate GST-compliant invoices on order" defaultChecked />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-5 transition-colors">Save Changes</button>
          </div>
        </div>
      )}

      {/* Advanced Tab */}
      {activeTab === "advanced" && (
        <div className="bg-surface rounded-card shadow-card" style={{ padding: 20 }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E", marginBottom: 16 }}>Store Behaviour</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <InputField label="Minimum Order Value (₹)" value="100" />
              <InputField label="Max Cart Items" value="20" />
              <InputField label="Return Window (days)" value="7" />
            </div>
            <ToggleRow label="Maintenance Mode" description="Temporarily disable the storefront for all customers" danger />
            <ToggleRow label="Allow Guest Checkout" description="Let customers order without creating an account" defaultChecked />
            <ToggleRow label="Auto-Confirm Orders" description="Automatically confirm orders after payment" />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-5 transition-colors">Save Changes</button>
          </div>
        </div>
      )}
    </div>
  );
}
