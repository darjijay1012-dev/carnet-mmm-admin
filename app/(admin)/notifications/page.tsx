"use client";

import { useState } from "react";
import { Send, Users, MapPin, Clock, User, TrendingUp } from "lucide-react";
import { formatDate } from "@/lib/utils/date";
import { mockNotifications } from "@/lib/mock/notifications";

type TargetType = "all" | "city" | "inactive" | "single";

const CITIES = ["Godhra", "Vadodara", "Ahmedabad", "Anand", "Halol", "Lunawada", "Kalol"];

const TARGET_OPTIONS: {
  value: TargetType;
  label: string;
  sub: string;
  icon: React.ElementType;
}[] = [
  { value: "all", label: "All Users", sub: "1,284 customers", icon: Users },
  { value: "city", label: "By City", sub: "Multi-select cities", icon: MapPin },
  { value: "inactive", label: "Inactive 7+ days", sub: "342 customers", icon: Clock },
  { value: "single", label: "Single Customer", sub: "Enter phone number", icon: User },
];

export default function NotificationsPage() {
  const [title, setTitle] = useState("🎒 Back to School Sale — 30% off!");
  const [body, setBody] = useState(
    "Stock up on all your school stationery essentials before classes restart. Use code BACK2SCHOOL at checkout for 30% off until 31 May."
  );
  const [imageUrl, setImageUrl] = useState("");
  const [deepLink, setDeepLink] = useState("");
  const [target, setTarget] = useState<TargetType>("all");
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [singlePhone, setSinglePhone] = useState("");
  const [sendNow, setSendNow] = useState(true);
  const [scheduledAt, setScheduledAt] = useState("");

  function toggleCity(city: string) {
    setSelectedCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "55fr 45fr", gap: 16 }}>
        {/* LEFT — Compose */}
        <div className="bg-surface rounded-card shadow-card p-5 overflow-auto">
          <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 16, color: "#1A1A2E" }}>
            Send New Notification
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Title */}
            <div>
              <label className="block text-text-secondary text-xs font-medium mb-1.5">
                Notification Title <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Back to School Sale — 30% OFF!"
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
              />
              <p className="text-text-tertiary text-xs mt-1">
                Up to 65 characters · current: {title.length}
              </p>
            </div>

            {/* Body */}
            <div>
              <label className="block text-text-secondary text-xs font-medium mb-1.5">
                Message Body <span className="text-error">*</span>
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                className="bg-surface-variant border border-divider rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none"
              />
              <p className="text-text-tertiary text-xs mt-1">{body.length}/240 characters</p>
            </div>

            {/* Image + Deep Link */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-text-secondary text-xs font-medium mb-1.5">
                  Image URL (optional)
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://cdn.huseni.in/..."
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
                />
              </div>
              <div>
                <label className="block text-text-secondary text-xs font-medium mb-1.5">
                  Deep Link (optional)
                </label>
                <input
                  type="text"
                  value={deepLink}
                  onChange={(e) => setDeepLink(e.target.value)}
                  placeholder="/offers/back-to-school"
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
                />
              </div>
            </div>

            {/* Target Audience */}
            <div>
              <p
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: "#4F5369",
                  marginBottom: 8,
                  letterSpacing: 0.3,
                }}
              >
                TARGET AUDIENCE
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {TARGET_OPTIONS.map(({ value, label, sub, icon: Icon }) => {
                  const on = target === value;
                  return (
                    <div
                      key={value}
                      onClick={() => setTarget(value)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 12,
                        borderRadius: 10,
                        border: on ? "1.5px solid #E8A020" : "1px solid #E8E9ED",
                        background: on ? "rgba(232,160,32,0.04)" : "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <div
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: "50%",
                          border: `2px solid ${on ? "#E8A020" : "#E8E9ED"}`,
                          background: on ? "#E8A020" : "transparent",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {on && (
                          <div
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: "#fff",
                            }}
                          />
                        )}
                      </div>
                      <Icon
                        style={{
                          width: 16,
                          height: 16,
                          color: on ? "#E8A020" : "#4F5369",
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: 13, fontWeight: 500, color: "#1A1A2E" }}>{label}</p>
                        <p style={{ fontSize: 11.5, color: "#9298A8", marginTop: 1 }}>{sub}</p>
                      </div>
                    </div>
                  );
                })}
                {target === "city" && (
                  <div className="flex flex-wrap gap-2 px-1">
                    {CITIES.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => toggleCity(city)}
                        className={`px-3 py-1 text-xs font-medium rounded-pill border transition-colors ${
                          selectedCities.includes(city)
                            ? "bg-accent text-text-primary border-accent"
                            : "bg-surface-variant text-text-secondary border-divider hover:border-accent"
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                )}
                {target === "single" && (
                  <input
                    type="tel"
                    value={singlePhone}
                    onChange={(e) => setSinglePhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="bg-surface-variant border border-divider rounded-input h-10 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
                  />
                )}
              </div>
            </div>

            {/* Schedule */}
            <div>
              <p
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: "#4F5369",
                  marginBottom: 8,
                  letterSpacing: 0.3,
                }}
              >
                SCHEDULE
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: 12,
                  borderRadius: 10,
                  border: "1px solid #E8E9ED",
                  marginBottom: 8,
                }}
              >
                <button
                  onClick={() => setSendNow(!sendNow)}
                  style={{
                    width: 40,
                    height: 22,
                    borderRadius: 100,
                    border: "none",
                    cursor: "pointer",
                    background: sendNow ? "#E8A020" : "#EEEDF0",
                    position: "relative",
                    flexShrink: 0,
                    transition: "background 0.15s",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: 2,
                      left: sendNow ? 20 : 2,
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      background: "#fff",
                      transition: "left 0.15s",
                      display: "block",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                    }}
                  />
                </button>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 500, color: "#1A1A2E" }}>Send Now</p>
                  <p style={{ fontSize: 11.5, color: "#9298A8" }}>
                    Notification will fire immediately
                  </p>
                </div>
              </div>
              {!sendNow && (
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
                />
              )}
            </div>

            {/* Send Button */}
            <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button flex items-center justify-center gap-2 w-full transition-colors" style={{ height: 52 }}>
              <Send className="w-4 h-4" />
              {sendNow ? "Send Notification to 1,284 Users" : "Schedule Notification"}
            </button>
          </div>
        </div>

        {/* RIGHT — Preview + History */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Phone Preview */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <p style={{ fontSize: 14, fontWeight: 600, color: "#1A1A2E", marginBottom: 4 }}>
              Live Preview
            </p>
            <p style={{ fontSize: 11.5, color: "#4F5369", marginBottom: 12 }}>
              How customers will see it on their lock screen
            </p>
            <div
              style={{
                background: "linear-gradient(135deg, #2d1f3d, #1a1730)",
                borderRadius: 24,
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <p
                style={{
                  textAlign: "center",
                  color: "rgba(255,255,255,0.7)",
                  fontSize: 10,
                  marginBottom: 4,
                }}
              >
                9:41 · Sunday, 17 May
              </p>
              <div
                style={{
                  background: "rgba(255,255,255,0.18)",
                  backdropFilter: "blur(20px)",
                  borderRadius: 14,
                  padding: 12,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: "#E8A020",
                    color: "#1C2951",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 17,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  H
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                    }}
                  >
                    <span style={{ color: "#fff", fontSize: 12, fontWeight: 600 }}>
                      Huseni Hub
                    </span>
                    <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 10 }}>now</span>
                  </div>
                  <p
                    style={{
                      color: "#fff",
                      fontSize: 13,
                      fontWeight: 600,
                      marginTop: 4,
                      lineHeight: 1.3,
                    }}
                  >
                    {title || "Notification Title"}
                  </p>
                  <p
                    style={{
                      color: "rgba(255,255,255,0.85)",
                      fontSize: 12,
                      marginTop: 3,
                      lineHeight: 1.4,
                      overflow: "hidden",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical" as const,
                    }}
                  >
                    {body || "Your message will appear here..."}
                  </p>
                </div>
              </div>
              <p
                style={{
                  textAlign: "center",
                  color: "rgba(255,255,255,0.5)",
                  fontSize: 9,
                  marginTop: 4,
                }}
              >
                Slide to unlock · iPhone preview
              </p>
            </div>
          </div>

          {/* Notification History */}
          <div className="bg-surface rounded-card shadow-card overflow-hidden flex flex-col flex-1">
            <div className="p-5 pb-2.5 flex items-center justify-between">
              <div>
                <p style={{ fontSize: 15, fontWeight: 600, color: "#1A1A2E" }}>
                  Sent Notifications{" "}
                  <span style={{ color: "#9298A8", fontWeight: 400 }}>
                    ({mockNotifications.length})
                  </span>
                </p>
                <p style={{ fontSize: 11.5, color: "#9298A8", marginTop: 2 }}>Last 30 days</p>
              </div>
              <span
                style={{
                  fontSize: 12,
                  color: "#E8A020",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                View All →
              </span>
            </div>

            <div className="overflow-auto px-5 pb-5">
              {mockNotifications.map((notif) => {
                const openRate = Math.round((notif.openCount / notif.deliveredCount) * 100);
                return (
                  <div
                    key={notif.id}
                    style={{ padding: "14px 0", borderBottom: "1px solid #E8E9ED" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <p
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#1A1A2E",
                          flex: 1,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {notif.title}
                      </p>
                      <span style={{ fontSize: 11, color: "#9298A8", flexShrink: 0 }}>
                        {formatDate(notif.sentAt)}
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: 11.5,
                        color: "#4F5369",
                        marginTop: 3,
                        lineHeight: 1.45,
                      }}
                    >
                      {notif.body}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        marginTop: 8,
                      }}
                    >
                      <span
                        style={{
                          padding: "2px 8px",
                          background: "#EEEDF0",
                          borderRadius: 100,
                          fontSize: 10.5,
                          color: "#4F5369",
                          fontWeight: 500,
                        }}
                      >
                        {notif.targetLabel}
                      </span>
                      <span style={{ fontSize: 11, color: "#9298A8" }}>·</span>
                      <div className="flex items-center gap-1">
                        <TrendingUp style={{ width: 11, height: 11, color: "#9298A8" }} />
                        <span style={{ fontSize: 11, color: "#4F5369", fontWeight: 500 }}>
                          {Math.round((notif.deliveredCount * openRate) / 100)} / {notif.deliveredCount} opened ({openRate}%)
                        </span>
                      </div>
                      <div
                        style={{
                          flex: 1,
                          height: 4,
                          background: "#EEEDF0",
                          borderRadius: 2,
                        }}
                      >
                        <div
                          style={{
                            width: `${openRate}%`,
                            height: "100%",
                            background:
                              openRate > 50
                                ? "#2D9B4E"
                                : openRate > 25
                                ? "#E8A020"
                                : "#F59E0B",
                            borderRadius: 2,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
