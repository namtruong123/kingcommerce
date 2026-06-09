"use client";

import React from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const data = [
  { month: "Th1", revenue: 88, orders: 240 },
  { month: "Th2", revenue: 74, orders: 221 },
  { month: "Th3", revenue: 69, orders: 229 },
  { month: "Th4", revenue: 93, orders: 268 },
  { month: "Th5", revenue: 112, orders: 301 },
  { month: "Th6", revenue: 105, orders: 286 },
  { month: "Th7", revenue: 128, orders: 334 },
  { month: "Th8", revenue: 84, orders: 215 },
  { month: "Th9", revenue: 98, orders: 251 },
  { month: "Th10", revenue: 117, orders: 309 },
  { month: "Th11", revenue: 136, orders: 352 },
  { month: "Th12", revenue: 125, orders: 327 },
];

export function SalesChart() {
  return (
    <article className="h-full rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-950">Phân tích bán hàng</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Doanh thu và số đơn theo từng tháng.
          </p>
        </div>
        <div className="rounded-md border border-slate-200 px-3 py-2 text-xs font-black text-slate-600">
          Đơn vị: triệu đồng
        </div>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="#e5e7eb" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="month" stroke="#64748b" tickLine={false} axisLine={false} />
          <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: "rgba(65,105,225,0.06)" }}
            contentStyle={{
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
              fontWeight: 700,
            }}
            formatter={(value, name) => [
              name === "revenue" ? `${value} triệu` : `${value} đơn`,
              name === "revenue" ? "Doanh thu" : "Đơn hàng",
            ]}
          />
          <Bar dataKey="revenue" fill="#c7b9ff" radius={[6, 6, 0, 0]} barSize={28} />
          <Line
            type="monotone"
            dataKey="orders"
            stroke="#111116"
            strokeWidth={3}
            dot={{ fill: "#111116", strokeWidth: 0, r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </article>
  );
}
