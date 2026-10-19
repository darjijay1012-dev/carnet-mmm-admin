"use client";

import { useEffect, useState } from "react";
import { QueryError, TableSkeleton } from "@/components/shared/query-error";
import { CheckCircle, Send, Loader2, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";

import { EmptyState } from "@/components/shared/empty-state";
import {
  ConversationStatus,
  useConversation,
  useConversations,
  useSendInboxMessage,
  useUpdateConversationStatus,
} from "@/lib/api/inbox";

const TABS: { label: string; value: "all" | ConversationStatus }[] = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "Pending", value: "pending" },
  { label: "Resolved", value: "resolved" },
];

function Avatar({ name, color = "#1C2951" }: { name: string; color?: string }) {
  const init = name.split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase();
  return (
    <div
      style={{
        width: 36,
        height: 36,
        borderRadius: "50%",
        background: color,
      }}
      className="text-white flex items-center justify-center text-xs font-semibold flex-shrink-0"
    >
      {init || "?"}
    </div>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d`;
}

export default function InboxPage() {
  const [tab, setTab] = useState<"all" | ConversationStatus>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const conversations = useConversations({ status: tab, search: search.trim() || undefined });
  const conv = useConversation(selectedId);
  const send = useSendInboxMessage(selectedId ?? "");
  const updateStatus = useUpdateConversationStatus(selectedId ?? "");

  const list = conversations.data?.data ?? [];

  useEffect(() => {
    if (!selectedId && list.length > 0) setSelectedId(list[0].id);
  }, [list, selectedId]);

  const handleSend = async () => {
    if (!draft.trim() || !selectedId) return;
    try {
      await send.mutateAsync({ body: draft.trim() });
      setDraft("");
    } catch (err) {
      toast.error((err as Error).message || "Failed to send");
    }
  };

  const handleResolve = async () => {
    if (!selectedId) return;
    try {
      await updateStatus.mutateAsync("resolved");
      toast.success("Conversation marked resolved");
    } catch (err) {
      toast.error((err as Error).message || "Failed to update");
    }
  };

  return (
    <div className="grid grid-cols-3 gap-4 h-[calc(100vh-150px)]">
      <div className="col-span-1 bg-surface rounded-card shadow-card overflow-hidden flex flex-col">
        <div className="p-3 border-b border-divider flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`px-3 py-1.5 rounded-pill text-xs font-medium whitespace-nowrap transition-colors ${
                tab === t.value
                  ? "bg-primary text-white"
                  : "bg-surface text-text-primary border border-divider"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-3 border-b border-divider">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search messages…"
            className="bg-surface-variant border border-divider rounded-input h-9 px-3 text-sm w-full focus:outline-none focus:border-primary"
          />
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.isLoading && list.length === 0 ? (
            <div className="py-16 text-center text-text-tertiary text-sm">Loading…</div>
          ) : list.length === 0 ? (
            <EmptyState icon={MessageSquare} title="No conversations" />
          ) : (
            list.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left p-3 border-b border-divider hover:bg-surface-variant transition-colors ${
                  selectedId === c.id ? "bg-surface-variant" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <Avatar name={c.customerName} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-text-primary truncate">{c.customerName}</p>
                      <span className="text-[11px] text-text-tertiary flex-shrink-0">
                        {timeAgo(c.lastMessageAt)}
                      </span>
                    </div>
                    <p className="text-xs text-text-tertiary truncate mt-0.5">{c.subject}</p>
                    <p className="text-xs text-text-secondary truncate mt-0.5">
                      {c.lastMessagePreview}
                    </p>
                    {c.unreadCount > 0 && (
                      <span className="inline-flex items-center justify-center bg-accent text-text-primary text-[10px] font-bold rounded-pill min-w-[18px] h-[18px] px-1 mt-1">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="col-span-2 bg-surface rounded-card shadow-card overflow-hidden flex flex-col">
        {!selectedId ? (
          <EmptyState
            icon={MessageSquare}
            title="No conversation selected"
            description="Pick a customer from the list to view messages"
          />
        ) : conv.isLoading ? (
          <div className="flex-1 flex items-center justify-center text-text-tertiary text-sm gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading conversation…
          </div>
        ) : conv.data ? (
          <>
            <div className="p-4 border-b border-divider flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar name={conv.data.customerName} />
                <div>
                  <p className="text-text-primary font-semibold text-sm">{conv.data.customerName}</p>
                  <p className="text-xs text-text-tertiary">
                    {conv.data.customerPhone} · {conv.data.status}
                  </p>
                </div>
              </div>
              {conv.data.status !== "resolved" && conv.data.status !== "closed" && (
                <button
                  onClick={handleResolve}
                  disabled={updateStatus.isPending}
                  className="border border-success text-success font-medium text-xs rounded-button h-9 px-3 hover:bg-success-surface flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  {updateStatus.isPending ? "Updating…" : "Mark Resolved"}
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {conv.data.messages.length === 0 ? (
                <p className="text-center text-text-tertiary text-sm py-8">No messages yet</p>
              ) : (
                conv.data.messages.map((m) => {
                  const isAdmin = m.author === "admin";
                  return (
                    <div key={m.id} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[70%] rounded-card px-3 py-2 text-sm ${
                          isAdmin
                            ? "bg-primary text-white"
                            : "bg-surface-variant text-text-primary"
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap">{m.body}</p>
                        <p
                          className={`text-[10px] mt-1 ${
                            isAdmin ? "text-white/60" : "text-text-tertiary"
                          }`}
                        >
                          {timeAgo(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-divider flex items-end gap-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSend();
                }}
                rows={2}
                placeholder="Type a reply… (⌘+Enter to send)"
                className="flex-1 bg-surface-variant border border-divider rounded-input p-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary resize-none"
              />
              <button
                onClick={handleSend}
                disabled={!draft.trim() || send.isPending}
                className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 disabled:opacity-50 flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                {send.isPending ? "Sending…" : "Send"}
              </button>
            </div>
          </>
        ) : (
          <EmptyState icon={MessageSquare} title="Conversation not found" />
        )}
      </div>
    </div>
  );
}
