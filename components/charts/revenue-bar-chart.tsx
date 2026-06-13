"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { formatINR } from "@/lib/utils/currency";

interface BarData {
  name: string;
  revenue: number;
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface shadow-card-md rounded-card px-3 py-2 border border-divider">
        <p className="text-text-secondary text-xs">{label}</p>
        <p className="font-semibold text-sm text-text-primary">{formatINR(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

export function RevenueBarChart({ data }: { data: BarData[] }) {
  const max = Math.max(1, ...data.map((d) => d.revenue));
  return (
    <div style={{ width: "100%", height: 220 }}>
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 220 }}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#4F5369" }} axisLine={false} tickLine={false} width={130} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(232,160,32,0.05)" }} />
        <Bar dataKey="revenue" barSize={14} radius={[0, 6, 6, 0]}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={`rgba(232, 160, 32, ${0.4 + 0.6 * (entry.revenue / max)})`}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    </div>
  );
}
