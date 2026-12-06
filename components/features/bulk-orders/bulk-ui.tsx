"use client";

import { useEffect, useState } from "react";
import { Boxes, Smartphone, UserRound } from "lucide-react";

import {
  BulkBilling,
  BulkPaymentStatus,
  BulkRequestStatus,
  bulkStatusLabel,
} from "@/lib/api/bulk-orders";

/* Shared look for the bulk request screens. */

export const inputCls =
  "w-full bg-surface border border-divider rounded-input h-10 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary disabled:bg-surface-variant disabled:text-text-tertiary";
export const textareaCls =
  "w-full bg-surface border border-divider rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary resize-none disabled:bg-surface-variant";
export const labelCls = "block text-xs font-medium text-text-secondary mb-1";
export const primaryBtn =
  "inline-flex items-center justify-center gap-1.5 bg-primary text-white font-medium text-sm rounded-button h-10 px-4 disabled:opacity-50 transition-opacity hover:opacity-90";
export const accentBtn =
  "inline-flex items-center justify-center gap-1.5 bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors disabled:opacity-50";
export const outlineBtn =
  "inline-flex items-center justify-center gap-1.5 border border-primary text-primary font-medium text-sm rounded-button h-9 px-3 hover:bg-primary-surface transition-colors disabled:opacity-50";
export const ghostBtn =
  "inline-flex items-center justify-center gap-1.5 border border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors disabled:opacity-50";
export const cardCls = "bg-surface rounded-card shadow-card p-5";
export const cardTitleCls = "text-text-primary font-semibold text-base flex items-center gap-2";

const STATUS_STYLE: Record<BulkRequestStatus, { bg: string; text: string }> = {
  received: { bg: "#FFF8E6", text: "#C47E10" },
  in_review: { bg: "#EBF0FF", text: "#1C2951" },
  quoted: { bg: "#F5F0FF", text: "#7B2FBE" },
  invoiced: { bg: "#2D4070", text: "#FFFFFF" },
  paid: { bg: "#E8F5EE", text: "#2D9B4E" },
  completed: { bg: "#2D9B4E", text: "#FFFFFF" },
  cancelled: { bg: "#FDECEE", text: "#E63946" },
};

export function BulkStatusChip({ status, size = "sm" }: { status: BulkRequestStatus; size?: "sm" | "md" }) {
  const s = STATUS_STYLE[status] ?? { bg: "#EEEDF0", text: "#4F5369" };
  return (
    <span
      className={`inline-flex items-center rounded-pill font-medium whitespace-nowrap ${
        size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm"
      }`}
      style={{ backgroundColor: s.bg, color: s.text }}
    >
      {bulkStatusLabel(status)}
    </span>
  );
}

const PAYMENT_STYLE: Record<BulkPaymentStatus, { label: string; cls: string }> = {
  unpaid: { label: "Unpaid", cls: "bg-surface-variant text-text-secondary" },
  partial: { label: "Partial", cls: "bg-warning-surface text-accent-dark" },
  paid: { label: "Paid", cls: "bg-success-surface text-success" },
};

export function PaymentChip({ status }: { status?: BulkPaymentStatus | null }) {
  const s = PAYMENT_STYLE[status ?? "unpaid"] ?? PAYMENT_STYLE.unpaid;
  return (
    <span className={`inline-flex items-center rounded-pill font-medium whitespace-nowrap px-3 py-1 text-xs ${s.cls}`}>
      {s.label}
    </span>
  );
}

export function SourceBadge({ source }: { source?: "app" | "admin" | null }) {
  return source === "admin" ? (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-pill bg-accent-light text-accent-dark">
      <UserRound className="w-3 h-3" /> Created by admin
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-pill bg-primary-surface text-primary">
      <Smartphone className="w-3 h-3" /> App request
    </span>
  );
}

/** Category picture, emoji icon, or a neutral box. */
export function ItemThumb({ imageUrl, icon }: { imageUrl?: string | null; icon?: string | null }) {
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl} alt="" className="w-9 h-9 rounded-lg object-cover bg-surface-variant flex-shrink-0" />;
  }
  const emoji = icon && [...icon].length <= 3 ? icon : null;
  return (
    <div className="w-9 h-9 rounded-lg bg-surface-variant flex items-center justify-center flex-shrink-0 text-base">
      {emoji ?? <Boxes className="w-4 h-4 text-text-tertiary" />}
    </div>
  );
}

export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export const inr2 = (n: number | null | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(n ?? 0));

export function formatDateTime(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function addressLines(b?: BulkBilling | null): string[] {
  const a = b?.address;
  if (!a) return [];
  const cityLine = [a.city, a.state].filter(Boolean).join(", ") + (a.pincode ? ` ${a.pincode}` : "");
  return [a.line1, a.line2, cityLine.trim()].filter((x): x is string => !!x && !!x.trim());
}
