"use client";

import { useState } from "react";
import { Eye, CheckCircle, Paperclip, Image, Send } from "lucide-react";
import { mockConversations, Conversation } from "@/lib/mock/inbox";

type TabFilter = "All" | "Open" | "Bulk" | "Resolved";

const AVATAR_COLORS: Record<string, string> = {
  purple: "#7B2FBE",
  green: "#2D9B4E",
  orange: "#E8650A",
  navy: "#1C2951",
  gold: "#E8A020",
};

function Avatar({ name, size = 36, color = "#1C2951" }: { name: string; size?: number; color?: string }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: color,
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.33,
        fontWeight: 600,
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );
}

const CONV_META = [
  { name: "Mehnaaz Sayed", preview: "Hi, is the Camel watercolour set in stock for…", time: "12m", unread: true, active: true, palette: "purple", isBulk: false },
  { name: "Vikram Joshi", preview: "BULK INQUIRY · 200 notebooks for school", time: "1h", unread: true, palette: "green", isBulk: true },
  { name: "Rehana Bohra", preview: "My order HH-028482 hasn't arrived yet…", time: "2h", unread: true, palette: "orange", isBulk: false },
  { name: "Karan Mehta", preview: "Can I cancel order HH-028483?", time: "4h", unread: false, palette: "orange", isBulk: false },
  { name: "Suresh Joshi", preview: "BULK INQUIRY · 50 pen sets, GST invoice", time: "6h", unread: false, palette: "navy", isBulk: true },
  { name: "Nasreen Bohra", preview: "Thanks! Order received in good condition.", time: "Yesterday", unread: false, palette: "gold", isBulk: false },
  { name: "Salim Husain", preview: "Do you stock JK Copier A3 size?", time: "Yesterday", unread: false, palette: "navy", isBulk: false },
  { name: "Amit Solanki", preview: "Resolved — refund processed ✓", time: "2d", unread: false, palette: "green", isBulk: false, resolved: true },
];

const MESSAGES = [
  { from: "customer", text: "Hi, is the Camel watercolour set (12 shade) in stock for delivery to Anand by 20 May?", time: "09:18 AM" },
  { from: "admin", text: "Hi Mehnaaz! Yes, we have 36 sets in stock. Anand is in Zone C — typical delivery is 2–4 days. Order by today evening and you'll receive it by 19 May. 👍", time: "09:22 AM" },
  { from: "customer", text: "Great! Is there a school-pack discount if I order 3 sets together?", time: "09:25 AM" },
];

const TAB_DATA: { label: TabFilter; count: number }[] = [
  { label: "All", count: 34 },
  { label: "Open", count: 8 },
  { label: "Bulk", count: 5 },
  { label: "Resolved", count: 21 },
];

export default function InboxPage() {
  const [activeTab, setActiveTab] = useState<TabFilter>("All");
  const [activeIdx, setActiveIdx] = useState(0);
  const [replyText, setReplyText] = useState("Yes! We offer 8% off on orders of 3+ sets. I'll send a quotation now…");
  const [search, setSearch] = useState("");

  const activeConv = CONV_META[activeIdx];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "35% 1fr", gap: 16, height: "calc(100vh - 200px)", minHeight: 520 }}>
      {/* LEFT — Conversations */}
      <div className="bg-surface rounded-card shadow-card" style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Tabs + Search header */}
        <div style={{ padding: "14px 16px", borderBottom: "1px solid #E8E9ED" }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 10 }}>
            {TAB_DATA.map(({ label, count }) => {
              const active = activeTab === label;
              return (
                <button
                  key={label}
                  onClick={() => setActiveTab(label)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 8,
                    background: active ? "#EEEDF0" : "transparent",
                    color: active ? "#1A1A2E" : "#4F5369",
                    fontSize: 12,
                    fontWeight: active ? 600 : 500,
                    cursor: "pointer",
                    border: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  {label}
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: active ? "#E8A020" : "#9298A8" }}>{count}</span>
                </button>
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#EEEDF0",
              borderRadius: 10,
              padding: "0 12px",
              height: 36,
              color: "#9298A8",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
              style={{ background: "transparent", border: "none", outline: "none", fontSize: 12, color: "#1A1A2E", flex: 1 }}
            />
          </div>
        </div>

        {/* Conversation list */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          {CONV_META.map((c, i) => {
            const isActive = activeIdx === i;
            const borderColor = isActive ? "#E8A020" : c.unread ? "#1C2951" : "transparent";
            return (
              <div
                key={i}
                onClick={() => setActiveIdx(i)}
                style={{
                  position: "relative",
                  padding: "14px 16px",
                  background: c.unread ? "#fff" : "#FAFAFA",
                  borderLeft: `3px solid ${borderColor}`,
                  cursor: "pointer",
                  borderBottom: "1px solid #E8E9ED",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <Avatar name={c.name} size={36} color={AVATAR_COLORS[c.palette] ?? "#1C2951"} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: c.unread ? 600 : 500, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#1A1A2E" }}>{c.name}</span>
                      <span style={{ fontSize: 10.5, color: "#9298A8", flexShrink: 0 }}>{c.time}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "#4F5369", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {c.isBulk ? (
                        <>
                          <span style={{ color: "#E8A020", fontWeight: 600 }}>BULK INQUIRY · </span>
                          <span>{c.preview.split("·")[1]?.trim()}</span>
                        </>
                      ) : c.preview}
                    </div>
                    <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                      {c.isBulk && <span style={{ padding: "1px 7px", background: "#FFF8E6", color: "#C47E10", borderRadius: 100, fontSize: 10, fontWeight: 600 }}>BULK</span>}
                      {c.resolved && <span style={{ padding: "1px 7px", background: "#E8F5EE", color: "#2D9B4E", borderRadius: 100, fontSize: 10, fontWeight: 600 }}>RESOLVED</span>}
                    </div>
                  </div>
                  {c.unread && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#E8A020", marginTop: 14, flexShrink: 0 }} />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT — Active Conversation */}
      <div className="bg-surface rounded-card shadow-card" style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ padding: "14px 20px", borderBottom: "1px solid #E8E9ED", display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar name={activeConv.name} size={40} color={AVATAR_COLORS[activeConv.palette] ?? "#1C2951"} />
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#1A1A2E" }}>{activeConv.name}</p>
            <div style={{ fontSize: 11.5, color: "#9298A8", display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#2D9B4E", display: "inline-block" }} />
              Online · Anand · 14 orders
            </div>
          </div>
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-3 hover:bg-surface-variant transition-colors flex items-center gap-1.5">
            <Eye style={{ width: 13.5, height: 13.5 }} />
            View Profile
          </button>
          <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-9 px-3 transition-colors flex items-center gap-1.5">
            <CheckCircle style={{ width: 13.5, height: 13.5 }} />
            Mark Resolved
          </button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 12, background: "#FAFAFA" }}>
          <div style={{ textAlign: "center", fontSize: 11, color: "#9298A8", padding: "4px 0" }}>Today · 09:18 AM</div>

          {MESSAGES.map((msg, i) => {
            const isAdmin = msg.from === "admin";
            return (
              <div key={i} style={{ display: "flex", alignItems: "flex-end", gap: 8, maxWidth: "78%", marginLeft: isAdmin ? "auto" : 0, flexDirection: isAdmin ? "row-reverse" : "row" }}>
                <Avatar name={isAdmin ? "MV" : activeConv.name} size={24} color={isAdmin ? "#E8A020" : AVATAR_COLORS[activeConv.palette] ?? "#1C2951"} />
                <div
                  style={{
                    background: isAdmin ? "#1C2951" : "#fff",
                    color: isAdmin ? "#fff" : "#1A1A2E",
                    borderRadius: isAdmin ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
                    padding: "10px 14px",
                    fontSize: 13,
                    lineHeight: 1.5,
                    boxShadow: isAdmin ? "none" : "0 1px 2px rgba(0,0,0,0.04)",
                  }}
                >
                  {msg.text}
                  <div style={{ fontSize: 10, color: isAdmin ? "rgba(255,255,255,0.6)" : "#9298A8", marginTop: 4, textAlign: isAdmin ? "right" : "left" }}>{msg.time}</div>
                </div>
              </div>
            );
          })}

          {/* Bulk Inquiry card */}
          {activeConv.isBulk && (
            <div style={{ background: "#fff", border: "1.5px solid #E8A020", borderRadius: 12, padding: 14, maxWidth: 460, alignSelf: "flex-start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ width: 26, height: 26, borderRadius: 7, background: "#FFF8E6", color: "#E8A020", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                </div>
                <p style={{ fontSize: 13, fontWeight: 600, color: "#1A1A2E" }}>Bulk Order Inquiry</p>
                <span style={{ padding: "2px 8px", background: "#FFF8E6", color: "#C47E10", borderRadius: 100, fontSize: 10, fontWeight: 600, marginLeft: "auto" }}>NEW</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 14px", fontSize: 12 }}>
                {[["Product", "Camel Watercolour 12 Shade"], ["Quantity", "3 sets (36 boxes)"], ["Delivery to", "Anand"], ["Required by", "20 May 2026"], ["GST Invoice", "No"], ["Estimated Value", "₹2,340"]].map(([k, v]) => (
                  <div key={k}>
                    <p style={{ color: "#9298A8", fontSize: 10.5, letterSpacing: 0.3 }}>{k.toUpperCase()}</p>
                    <p style={{ color: "#1A1A2E", fontWeight: 500, marginTop: 2 }}>{v}</p>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-xs rounded-button h-8 px-3 transition-colors">Generate Quote</button>
                <button className="border border-divider text-text-secondary font-medium text-xs rounded-button h-8 px-3 hover:bg-surface-variant transition-colors">Decline</button>
              </div>
            </div>
          )}
        </div>

        {/* Reply Box */}
        <div style={{ borderTop: "1px solid #E8E9ED", padding: 14, background: "#fff" }}>
          <div style={{ border: "1.5px solid #E8E9ED", borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            <textarea
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              style={{ border: "none", outline: "none", fontSize: 13, color: "#1A1A2E", resize: "none", fontFamily: "inherit", minHeight: 36 }}
              placeholder="Type your reply…"
            />
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button style={{ width: 32, height: 32, borderRadius: 8, background: "#EEEDF0", border: "none", cursor: "pointer", color: "#4F5369", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <Paperclip style={{ width: 15, height: 15 }} />
              </button>
              <button style={{ width: 32, height: 32, borderRadius: 8, background: "#EEEDF0", border: "none", cursor: "pointer", color: "#4F5369", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <Image style={{ width: 15, height: 15 }} />
              </button>
              <button style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "0 10px", height: 32, borderRadius: 8, border: "1px solid #E8E9ED", fontSize: 12, color: "#4F5369", background: "#fff", cursor: "pointer" }}>
                Quick reply
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
              <div style={{ flex: 1 }} />
              <button
                disabled={!replyText.trim()}
                className="bg-accent hover:bg-accent-dark disabled:opacity-50 text-text-primary font-semibold text-sm rounded-button h-9 px-4 transition-colors flex items-center gap-2"
              >
                <Send style={{ width: 14, height: 14 }} />
                Send Reply
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
