import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { del, get, getPaged, post } from "./client";

export type NotificationTarget = "all" | "city" | "inactive" | "single";

export interface PushNotificationRow {
  id: string;
  title: string;
  body: string;
  imageUrl?: string | null;
  deepLink?: string | null;
  target: NotificationTarget;
  targetLabel: string;
  targetCities?: string[];
  targetPhone?: string | null;
  totalRecipients: number;
  reachableRecipients: number;
  attemptedTokenCount: number;
  deliveredCount: number;
  openCount: number;
  failureReason?: string | null;
  status: "scheduled" | "sending" | "sent" | "cancelled" | "failed";
  sentAt?: string | null;
  scheduledAt?: string | null;
  createdAt: string;
}

export interface NotificationStats {
  id: string;
  title: string;
  target: NotificationTarget;
  targetLabel: string;
  totalRecipients: number;
  reachableRecipients: number;
  attemptedTokenCount: number;
  deliveredCount: number;
  openCount: number;
  failedCount: number;
  failureReason?: string | null;
  deliveryRate: number;
  openRate: number;
  status: PushNotificationRow["status"];
  sentAt?: string | null;
  scheduledAt?: string | null;
}

export interface SendNotificationInput {
  title: string;
  body: string;
  imageUrl?: string;
  deepLink?: string;
  target: NotificationTarget;
  targetCities?: string[];
  targetPhone?: string;
  sendNow?: boolean;
  scheduledAt?: string;
  idempotencyKey?: string;
}

export interface ScheduleNotificationInput {
  title: string;
  body: string;
  imageUrl?: string;
  deepLink?: string;
  target: NotificationTarget;
  targetCities?: string[];
  targetPhone?: string;
  scheduledAt: string;
  idempotencyKey?: string;
}

export function useAudienceCount(args: {
  target: NotificationTarget;
  cities?: string[];
  phone?: string;
}) {
  const params: Record<string, string> = { target: args.target };
  if (args.cities && args.cities.length) params.cities = args.cities.join(",");
  if (args.phone) params.phone = args.phone;
  return useQuery({
    queryKey: ["admin", "notifications", "audience-count", args],
    queryFn: () =>
      get<{ count: number; reachableRecipients: number }>(
        "/admin/notifications/audience-count",
        {
          params,
        },
      ),
    enabled:
      args.target === "all" ||
      args.target === "inactive" ||
      (args.target === "city" && !!args.cities?.length) ||
      (args.target === "single" && !!args.phone),
  });
}

export function useSendNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SendNotificationInput) =>
      post<PushNotificationRow>("/admin/notifications/send", input),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "notifications", "history"] }),
  });
}

/**
 * Scheduled send — POST /v1/admin/notifications/schedule
 * (One of the 5 missing endpoints we built earlier in the session.)
 */
export function useScheduleNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ScheduleNotificationInput) =>
      post<PushNotificationRow>("/admin/notifications/schedule", input),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "notifications", "history"] }),
  });
}

export function useNotificationHistory(args: {
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["admin", "notifications", "history", args],
    queryFn: () =>
      getPaged<PushNotificationRow[]>("/admin/notifications/history", {
        params: args,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useNotificationDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin", "notifications", id],
    enabled: !!id,
    queryFn: () => get<PushNotificationRow>(`/admin/notifications/${id}`),
  });
}

/**
 * Per-notification stats — GET /v1/admin/notifications/:id/stats
 * (One of the 5 missing endpoints we built earlier in the session.)
 */
export function useNotificationStats(id: string | null) {
  return useQuery({
    queryKey: ["admin", "notifications", id, "stats"],
    enabled: !!id,
    queryFn: () => get<NotificationStats>(`/admin/notifications/${id}/stats`),
  });
}

export function useCancelScheduledNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      del<{ cancelled: boolean }>(`/admin/notifications/${id}`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "notifications", "history"] }),
  });
}

/* ----------------------------------------------------------------- *
 * In-app admin alert feed (top-bar bell). Distinct from the customer  *
 * push history above. Backed by the backend scheduler / cron jobs.    *
 * ----------------------------------------------------------------- */

export type AdminFeedType =
  "order" | "low_stock" | "return" | "payment" | "push" | "system";

export interface AdminFeedItem {
  id: string;
  type: AdminFeedType;
  title: string;
  message: string;
  link?: string | null;
  severity: "info" | "success" | "warning" | "error";
  read: boolean;
  createdAt: string;
}

export function useNotificationFeed(
  args: { limit?: number; unread?: boolean } = {},
) {
  const params: Record<string, string> = {};
  if (args.limit) params.limit = String(args.limit);
  if (args.unread) params.unread = "true";
  return useQuery({
    queryKey: ["admin", "notifications", "feed", args],
    queryFn: () =>
      getPaged<AdminFeedItem[]>("/admin/notifications/feed", { params }),
    refetchInterval: 30_000,
  });
}

export function useNotificationFeedUnreadCount() {
  return useQuery({
    queryKey: ["admin", "notifications", "feed", "unread-count"],
    queryFn: () =>
      get<{ count: number }>("/admin/notifications/feed/unread-count"),
    refetchInterval: 30_000,
  });
}

export function useMarkFeedRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      post<AdminFeedItem>(`/admin/notifications/feed/${id}/read`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "notifications", "feed"] }),
  });
}

export function useMarkAllFeedRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      post<{ updated: number }>("/admin/notifications/feed/read-all"),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "notifications", "feed"] }),
  });
}
