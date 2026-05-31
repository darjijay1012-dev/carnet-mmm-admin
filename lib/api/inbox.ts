import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { get, getPaged, patch, post } from "./client";

/**
 * Admin inbox endpoints (survey-verified):
 *   GET  /v1/admin/inbox/conversations
 *   GET  /v1/admin/inbox/conversations/:id
 *   POST /v1/admin/inbox/conversations/:id/messages
 *   PATCH /v1/admin/inbox/conversations/:id/status
 */

export type ConversationStatus = "open" | "pending" | "resolved" | "closed";

export interface ConversationListItem {
  id: string;
  customerName: string;
  customerPhone: string;
  subject: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCount: number;
  status: ConversationStatus;
  channel?: string;
}

export interface InboxMessage {
  id: string;
  conversationId: string;
  author: "customer" | "admin" | "system";
  authorName?: string;
  body: string;
  attachments?: string[];
  createdAt: string;
}

export interface ConversationDetail extends ConversationListItem {
  messages: InboxMessage[];
}

export interface ConversationsArgs {
  status?: ConversationStatus | "all";
  search?: string;
  page?: number;
  limit?: number;
}

export function useConversations(args: ConversationsArgs) {
  return useQuery({
    queryKey: ["admin", "inbox", "conversations", args],
    queryFn: () =>
      getPaged<ConversationListItem[]>("/admin/inbox/conversations", {
        params: args,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: ["admin", "inbox", "conversations", id],
    enabled: !!id,
    queryFn: () =>
      get<ConversationDetail>(`/admin/inbox/conversations/${id}`),
    refetchInterval: id ? 15_000 : false,
  });
}

export function useSendInboxMessage(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { body: string; attachments?: string[] }) =>
      post<InboxMessage>(
        `/admin/inbox/conversations/${conversationId}/messages`,
        input,
      ),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["admin", "inbox", "conversations", conversationId],
      });
      qc.invalidateQueries({
        queryKey: ["admin", "inbox", "conversations"],
      });
    },
  });
}

export function useUpdateConversationStatus(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: ConversationStatus) =>
      patch<ConversationDetail>(
        `/admin/inbox/conversations/${conversationId}/status`,
        { status },
      ),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["admin", "inbox", "conversations", conversationId],
      });
      qc.invalidateQueries({
        queryKey: ["admin", "inbox", "conversations"],
      });
    },
  });
}

export function useInboxUnreadCount() {
  return useQuery({
    queryKey: ["admin", "inbox", "unread-count"],
    queryFn: () => get<{ count: number }>("/admin/inbox/unread-count"),
    refetchInterval: 30_000,
  });
}
