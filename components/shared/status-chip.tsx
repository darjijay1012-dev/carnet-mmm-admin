"use client";

import { OrderStatus } from "@/lib/types/common";

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  Placed:              { bg: "#EBF0FF", text: "#1C2951" },
  "Awaiting payment":  { bg: "#FFF8E6", text: "#C47E10" },
  Confirmed:           { bg: "#FFF8E6", text: "#C47E10" },
  Packed:              { bg: "#FFF3D6", text: "#E8A020" },
  Dispatched:          { bg: "#2D4070", text: "#FFFFFF" },
  "Out for Delivery":  { bg: "#FFF0E6", text: "#E8650A" },
  Delivered:           { bg: "#E8F5EE", text: "#2D9B4E" },
  Cancelled:           { bg: "#FDECEE", text: "#E63946" },
  "Return Requested":  { bg: "#F5F0FF", text: "#7B2FBE" },
  Active:              { bg: "#E8F5EE", text: "#2D9B4E" },
  Paused:              { bg: "#FFF8E6", text: "#C47E10" },
  Expired:             { bg: "#F0F0F0", text: "#4F5369" },
  Scheduled:           { bg: "#EBF0FF", text: "#1C2951" },
  Blocked:             { bg: "#FDECEE", text: "#E63946" },
  Captured:            { bg: "#E8F5EE", text: "#2D9B4E" },
  Pending:             { bg: "#FFF8E6", text: "#C47E10" },
  Processing:          { bg: "#FFF8E6", text: "#C47E10" },
  "Processed by Razorpay": { bg: "#E8F5EE", text: "#2D9B4E" },
  Failed:              { bg: "#FDECEE", text: "#E63946" },
  Refunded:            { bg: "#F0F0F0", text: "#4F5369" },
  Approved:            { bg: "#E8F5EE", text: "#2D9B4E" },
  Rejected:            { bg: "#FDECEE", text: "#E63946" },
  Flagged:             { bg: "#FFF8E6", text: "#C47E10" },
  // Return stages
  "Pickup Scheduled":  { bg: "#EBF0FF", text: "#1C2951" },
  "Picked Up":         { bg: "#2D4070", text: "#FFFFFF" },
  "Item Received":     { bg: "#FFF3D6", text: "#E8A020" },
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
      {status}
    </span>
  );
}
