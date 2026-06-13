"use client";

import {
  AreaChart,
  Area,
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Legend,
} from "recharts";
import { formatINR } from "@/lib/utils/currency";

interface DataPoint {
  date: string;
  revenue: number;
  current?: number;
  previous?: number;
}

interface RevenueLineChartProps {
  data: DataPoint[];
  period?: "7D" | "30D" | "90D";
  onPeriodChange?: (p: "7D" | "30D" | "90D") => void;
  showComparison?: boolean;
  height?: number;
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface shadow-card-md rounded-card px-4 py-3 border border-divider">
        <p className="text-text-secondary text-xs mb-2">{label}</p>
        {payload.map((p) => (
          <p key={p.name} className="font-semibold text-sm text-text-primary">
            {p.name !== "previous" ? formatINR(p.value) : <span className="text-primary-light">{formatINR(p.value)}</span>}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function RevenueLineChart({ data, period = "7D", onPeriodChange, showComparison = false, height = 280 }: RevenueLineChartProps) {
  const hasComparison = showComparison && data.some((d) => d.previous !== undefined);

  return (
    <div>
      {onPeriodChange && (
        <div className="flex gap-1 mb-4">
          {(["7D", "30D", "90D"] as const).map((p) => (
            <button
              key={p}
              onClick={() => onPeriodChange(p)}
              className={`px-3 py-1 text-xs font-medium rounded-pill transition-colors ${
                period === p ? "bg-accent text-text-primary" : "bg-surface-variant text-text-secondary hover:bg-accent/10"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
      <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
        {hasComparison ? (
          <ComposedChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#E8E9ED" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9298A8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#9298A8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <defs>
              <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#E8A020" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#E8A020" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="current" stroke="#E8A020" strokeWidth={2.5} fill="url(#goldFill)" name="current" dot={false} activeDot={{ r: 4, fill: "#E8A020" }} />
            <Line type="monotone" dataKey="previous" stroke="#1C2951" strokeWidth={1.5} strokeDasharray="5 4" name="previous" dot={false} activeDot={{ r: 3, fill: "#1C2951" }} />
          </ComposedChart>
        ) : (
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="goldFillSingle" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#E8A020" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#E8A020" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="#E8E9ED" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9298A8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#9298A8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="revenue" stroke="#E8A020" strokeWidth={2.5} fill="url(#goldFillSingle)" name="Revenue" dot={false} activeDot={{ r: 4, fill: "#E8A020" }} />
          </AreaChart>
        )}
      </ResponsiveContainer>
      </div>
    </div>
  );
}
