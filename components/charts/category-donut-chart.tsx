"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { formatINR } from "@/lib/utils/currency";

interface CategoryData {
  name: string;
  value: number;
  revenue: number;
  color: string;
}

interface CategoryDonutChartProps {
  data: CategoryData[];
  total: number;
}

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: { payload: CategoryData }[] }) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className="bg-surface shadow-card-md rounded-card px-3 py-2 border border-divider">
        <p className="font-medium text-sm text-text-primary">{d.name}</p>
        <p className="text-text-secondary text-xs">{d.value} orders · {formatINR(d.revenue)}</p>
      </div>
    );
  }
  return null;
};

export function CategoryDonutChart({ data, total }: CategoryDonutChartProps) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: 180, height: 180 }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 180, height: 180 }}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={85}
              dataKey="value"
              strokeWidth={2}
              stroke="#F5F3EF"
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-semibold text-2xl text-text-primary leading-none">{total}</span>
          <span className="text-text-tertiary text-[11px] mt-0.5">orders</span>
        </div>
      </div>
      <div className="mt-4 w-full space-y-1.5">
        {data.map((d) => {
          const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <div key={d.name} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-text-secondary truncate max-w-[110px]">{d.name}</span>
              </div>
              <div className="flex items-center gap-2 text-right">
                <span className="text-text-tertiary">{pct}%</span>
                <span className="text-text-primary font-medium">{formatINR(d.revenue)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
