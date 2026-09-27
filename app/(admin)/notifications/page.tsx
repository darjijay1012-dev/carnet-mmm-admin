"use client";

import { useState } from "react";
import {
  Send,
  Clock,
  Users,
  MapPin,
  UserMinus,
  Phone,
  Loader2,
  BarChart3,
} from "lucide-react";
import toast from "react-hot-toast";

import { EmptyState } from "@/components/shared/empty-state";
import { StatusChip } from "@/components/shared/status-chip";
import {
  NotificationTarget,
  useAudienceCount,
  useNotificationHistory,
  useNotificationStats,
  useScheduleNotification,
  useSendNotification,
} from "@/lib/api/notifications";
import { formatDate } from "@/lib/utils/date";

type Tab = "compose" | "history";

function StatsPanel({ id }: { id: string }) {
  const stats = useNotificationStats(id);
  if (stats.isLoading) {
    return (
      <div className="bg-surface rounded-card border border-divider p-4 mt-2 flex items-center gap-2 text-xs text-text-tertiary">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading stats…
      </div>
    );
  }
  if (!stats.data) return null;
  const s = stats.data;
  return (
    <div className="bg-surface-variant rounded-input p-3 mt-2 grid grid-cols-5 gap-3 text-xs">
      <div>
        <p className="text-text-tertiary">Targeted users</p>
        <p className="text-text-primary font-semibold mt-0.5">
          {s.totalRecipients}
        </p>
      </div>
      <div>
        <p className="text-text-tertiary">Registered devices</p>
        <p className="text-text-primary font-semibold mt-0.5">
          {s.reachableRecipients}
        </p>
      </div>
      <div>
        <p className="text-text-tertiary">FCM accepted</p>
        <p className="text-text-primary font-semibold mt-0.5">
          {s.deliveredCount}{" "}
          <span className="text-text-tertiary font-normal">
            ({s.deliveryRate}%)
          </span>
        </p>
      </div>
      <div>
        <p className="text-text-tertiary">Opened</p>
        <p className="text-text-primary font-semibold mt-0.5">
          {s.openCount}{" "}
          <span className="text-text-tertiary font-normal">
            ({s.openRate}%)
          </span>
        </p>
      </div>
      <div>
        <p className="text-text-tertiary">Failed</p>
        <p className="text-text-primary font-semibold mt-0.5">
          {s.failedCount}
        </p>
      </div>
      <div>
        <p className="text-text-tertiary">Tokens attempted</p>
        <p className="text-text-primary font-semibold mt-0.5">
          {s.attemptedTokenCount}
        </p>
      </div>
      {s.failureReason && (
        <p className="col-span-5 text-error">{s.failureReason}</p>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  const [tab, setTab] = useState<Tab>("compose");

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [deepLink, setDeepLink] = useState("");
  const [target, setTarget] = useState<NotificationTarget>("all");
  const [citiesInput, setCitiesInput] = useState("");
  const [phone, setPhone] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");

  const cities = citiesInput
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const audience = useAudienceCount({ target, cities, phone });
  const send = useSendNotification();
  const schedule = useScheduleNotification();
  const history = useNotificationHistory({ page: 1, limit: 50 });
  const historyRows = history.data?.data ?? [];

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const reset = () => {
    setTitle("");
    setBody("");
    setImageUrl("");
    setDeepLink("");
    setCitiesInput("");
    setPhone("");
    setScheduledAt("");
    setScheduleEnabled(false);
  };

  const handleSend = async () => {
    if (!title.trim() || !body.trim()) {
      toast.error("Title and body are required");
      return;
    }
    try {
      if (scheduleEnabled) {
        if (!scheduledAt) {
          toast.error("Pick a schedule time");
          return;
        }
        await schedule.mutateAsync({
          title: title.trim(),
          body: body.trim(),
          imageUrl: imageUrl.trim() || undefined,
          deepLink: deepLink.trim() || undefined,
          target,
          targetCities: target === "city" ? cities : undefined,
          targetPhone: target === "single" ? phone.trim() : undefined,
          scheduledAt: new Date(scheduledAt).toISOString(),
        });
        toast.success("Notification scheduled");
      } else {
        const result = await send.mutateAsync({
          title: title.trim(),
          body: body.trim(),
          imageUrl: imageUrl.trim() || undefined,
          deepLink: deepLink.trim() || undefined,
          target,
          targetCities: target === "city" ? cities : undefined,
          targetPhone: target === "single" ? phone.trim() : undefined,
          sendNow: true,
        });
        if (result.status === "failed") {
          toast.error(
            result.failureReason ?? "FCM did not accept this notification",
          );
        } else {
          toast.success(
            `Accepted by FCM for ${result.deliveredCount}/${result.attemptedTokenCount} device(s)`,
          );
        }
      }
      reset();
      setTab("history");
    } catch (err) {
      toast.error((err as Error).message || "Failed to send");
    }
  };

  const TARGETS: {
    v: NotificationTarget;
    label: string;
    icon: React.ElementType;
  }[] = [
    { v: "all", label: "All users", icon: Users },
    { v: "city", label: "By city", icon: MapPin },
    { v: "inactive", label: "Inactive 30+ days", icon: UserMinus },
    { v: "single", label: "Single user", icon: Phone },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-4 -mt-2">
        {(["compose", "history"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-pill text-sm font-medium transition-colors ${
              tab === t
                ? "bg-primary text-white"
                : "bg-surface text-text-primary border border-divider"
            }`}
          >
            {t === "compose" ? "Compose" : "History"}
          </button>
        ))}
      </div>

      {tab === "compose" ? (
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 bg-surface rounded-card shadow-card p-5 space-y-4">
            <h3 className="text-text-primary font-semibold text-base">
              Compose
            </h3>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Title <span className="text-error">*</span>
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="Up to 120 characters"
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm w-full focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Body <span className="text-error">*</span>
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={500}
                rows={4}
                placeholder="Push notification body — keep it punchy"
                className="bg-surface-variant border border-divider rounded-input p-3 text-sm w-full focus:outline-none focus:border-primary resize-none"
              />
              <p className="text-[11px] text-text-tertiary mt-1 text-right">
                {body.length}/500
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Image URL (optional)
                </label>
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://…"
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm w-full focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Deep link (optional)
                </label>
                <input
                  value={deepLink}
                  onChange={(e) => setDeepLink(e.target.value)}
                  placeholder="/products/123"
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm w-full focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-2">
                Audience
              </label>
              <div className="grid grid-cols-4 gap-2">
                {TARGETS.map(({ v, label, icon: Icon }) => (
                  <button
                    key={v}
                    onClick={() => setTarget(v)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-card border transition-colors ${
                      target === v
                        ? "border-accent bg-accent/5 text-accent"
                        : "border-divider text-text-secondary hover:border-primary/50"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs font-medium text-center">
                      {label}
                    </span>
                  </button>
                ))}
              </div>
              {target === "city" && (
                <input
                  value={citiesInput}
                  onChange={(e) => setCitiesInput(e.target.value)}
                  placeholder="Godhra, Halol, Vadodara"
                  className="mt-3 bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm w-full focus:outline-none focus:border-primary"
                />
              )}
              {target === "single" && (
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                  className="mt-3 bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm w-full focus:outline-none focus:border-primary"
                />
              )}
            </div>

            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scheduleEnabled}
                  onChange={(e) => setScheduleEnabled(e.target.checked)}
                  className="accent-accent"
                />
                <span className="text-sm text-text-primary">
                  Schedule for later
                </span>
              </label>
              {scheduleEnabled && (
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="mt-2 bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm w-full focus:outline-none focus:border-primary"
                />
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-divider">
              <button
                onClick={reset}
                className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
              >
                Clear
              </button>
              <button
                onClick={handleSend}
                disabled={send.isPending || schedule.isPending}
                className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 flex items-center gap-2 disabled:opacity-60"
              >
                {scheduleEnabled ? (
                  <Clock className="w-4 h-4" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {scheduleEnabled
                  ? schedule.isPending
                    ? "Scheduling…"
                    : "Schedule"
                  : send.isPending
                    ? "Sending…"
                    : "Send Now"}
              </button>
            </div>
          </div>

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-text-secondary" />
              Audience size
            </h3>
            <div className="text-center py-6">
              {audience.isLoading ? (
                <Loader2 className="w-6 h-6 text-text-tertiary animate-spin mx-auto" />
              ) : audience.data ? (
                <>
                  <p className="text-4xl font-semibold text-text-primary">
                    {audience.data.count.toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-text-tertiary mt-1">
                    matching users · {audience.data.reachableRecipients} have a
                    registered device
                  </p>
                </>
              ) : (
                <p className="text-sm text-text-tertiary">
                  Fill audience details
                </p>
              )}
            </div>
            <div className="text-xs text-text-tertiary mt-2">
              Calls{" "}
              <span className="font-mono">
                /v1/admin/notifications/audience-count
              </span>{" "}
              live as you change targeting.
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-surface rounded-card shadow-card p-5">
          <h3 className="text-text-primary font-semibold text-base mb-4">
            History
          </h3>
          {history.isLoading && historyRows.length === 0 ? (
            <div className="py-12 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading history…
            </div>
          ) : historyRows.length === 0 ? (
            <EmptyState
              icon={Send}
              title="No notifications sent yet"
              description="Compose your first push from the Compose tab."
            />
          ) : (
            <div className="space-y-3">
              {historyRows.map((n) => (
                <div
                  key={n.id}
                  className="border border-divider rounded-card p-4 hover:bg-surface-variant/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-text-primary font-semibold text-sm">
                          {n.title}
                        </p>
                        <StatusChip
                          status={
                            n.status === "sent" && n.deliveredCount > 0
                              ? "Delivered"
                              : n.status === "scheduled"
                                ? "Pending"
                                : n.status === "cancelled"
                                  ? "Cancelled"
                                  : "Failed"
                          }
                        />
                      </div>
                      <p className="text-xs text-text-secondary mt-1 line-clamp-2">
                        {n.body}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-text-tertiary">
                        <span>{n.targetLabel}</span>
                        {n.sentAt && <span>Sent {formatDate(n.sentAt)}</span>}
                        {n.scheduledAt && !n.sentAt && (
                          <span>Scheduled for {formatDate(n.scheduledAt)}</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        setExpandedId(expandedId === n.id ? null : n.id)
                      }
                      className="border border-divider text-text-secondary text-xs rounded-button h-8 px-3 hover:bg-surface-variant flex items-center gap-1 flex-shrink-0"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      {expandedId === n.id ? "Hide" : "Stats"}
                    </button>
                  </div>
                  {expandedId === n.id && <StatsPanel id={n.id} />}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
