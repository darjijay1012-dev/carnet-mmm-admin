"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { formatINR } from "@/lib/utils/currency";

interface StackedData {
  month: string;
  prepaid: number;
  cod: number;
}

export function PaymentStackedChart({ data }: { data: StackedData[] }) {
  return (
    <div style={{ width: "100%", height: 220 }}>
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 220 }}>
      <BarChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="4 4" stroke="#E8E9ED" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9298A8" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "#9298A8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
        <Tooltip formatter={(value) => formatINR(Number(value))} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="prepaid" name="Prepaid" stackId="a" fill="#1C2951" radius={[0, 0, 0, 0]} />
        <Bar dataKey="cod" name="COD" stackId="a" fill="#E8A020" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
    </div>
  );
}
