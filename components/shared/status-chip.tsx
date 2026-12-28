"use client";

import { statusWords } from "@/lib/utils/order-status";

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  Placed:              { bg: "#EBF0FF", text: "#1C2951" },
  "Awaiting payment":  { bg: "#FFF8E6", text: "#9A5F06" },
  Confirmed:           { bg: "#FFF8E6", text: "#9A5F06" },
  Packed:              { bg: "#FFF3D6", text: "#9A5F06" },
  Dispatched:          { bg: "#2D4070", text: "#FFFFFF" },
  "Out for Delivery":  { bg: "#FFF0E6", text: "#E8650A" },
  Delivered:           { bg: "#E8F5EE", text: "#1F7A3B" },
  Cancelled:           { bg: "#FDECEE", text: "#C62836" },
  "Return Requested":  { bg: "#F5F0FF", text: "#7B2FBE" },
  Active:              { bg: "#E8F5EE", text: "#1F7A3B" },
  Paused:              { bg: "#FFF8E6", text: "#9A5F06" },
  Expired:             { bg: "#F0F0F0", text: "#4F5369" },
  Scheduled:           { bg: "#EBF0FF", text: "#1C2951" },
  Blocked:             { bg: "#FDECEE", text: "#C62836" },
  Captured:            { bg: "#E8F5EE", text: "#1F7A3B" },
  Pending:             { bg: "#FFF8E6", text: "#9A5F06" },
  Processing:          { bg: "#FFF8E6", text: "#9A5F06" },
  "Processed by Razorpay": { bg: "#E8F5EE", text: "#1F7A3B" },
  Failed:              { bg: "#FDECEE", text: "#C62836" },
  Refunded:            { bg: "#F0F0F0", text: "#4F5369" },
  Approved:            { bg: "#E8F5EE", text: "#1F7A3B" },
  Rejected:            { bg: "#FDECEE", text: "#C62836" },
  Flagged:             { bg: "#FFF8E6", text: "#9A5F06" },
  // Messages to customers
  "Waiting for you":   { bg: "#FFF8E6", text: "#9A5F06" },
  "Shown in the app":  { bg: "#E8F5EE", text: "#1F7A3B" },
  Hidden:              { bg: "#F0F0F0", text: "#4F5369" },
  "Can be used":       { bg: "#E8F5EE", text: "#1F7A3B" },
  Off:                 { bg: "#F0F0F0", text: "#4F5369" },
  Ended:               { bg: "#F0F0F0", text: "#4F5369" },
  "Starts later":      { bg: "#EBF0FF", text: "#1C2951" },
  "To collect":        { bg: "#FFF8E6", text: "#9A5F06" },
  "Not collected":     { bg: "#FDECEE", text: "#C62836" },
  Collected:           { bg: "#E8F5EE", text: "#1F7A3B" },
  Reached:             { bg: "#E8F5EE", text: "#1F7A3B" },
  // Return stages
  "Pickup Scheduled":  { bg: "#EBF0FF", text: "#1C2951" },
  "Picked Up":         { bg: "#2D4070", text: "#FFFFFF" },
  "Item Received":     { bg: "#FFF3D6", text: "#9A5F06" },
  "Refund Initiated":  { bg: "#F5F0FF", text: "#7B2FBE" },
};

interface StatusChipProps {
  status: string;
  size?: "sm" | "md";
}

export function StatusChip({ status, size = "sm" }: StatusChipProps) {
  const style = STATUS_STYLES[status] ?? { bg: "#EEEDF0", text: "#4F5369" };
  return (
    <span
      className={`inline-flex items-center rounded-pill font-medium whitespace-nowrap ${size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm"}`}
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {statusWords(status)}
    </span>
  );
}
