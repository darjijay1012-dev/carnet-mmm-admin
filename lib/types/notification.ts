export type NotificationTarget = "all" | "city" | "inactive" | "single";

export interface PushNotification {
  id: string;
  title: string;
  body: string;
  imageUrl?: string;
  deepLink?: string;
  target: NotificationTarget;
  targetLabel: string;
  sentAt: string;
  reachableRecipients: number;
  attemptedTokenCount: number;
  deliveredCount: number;
  openCount: number;
  totalRecipients: number;
  failureReason?: string | null;
}
