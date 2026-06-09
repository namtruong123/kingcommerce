"use client";

import React from "react";

const recentOrders = [
  { id: "#HP-001", customer: "Nguyễn Văn An", amount: "1.580.000đ", status: "Hoàn tất", date: "2 giờ trước" },
  { id: "#HP-002", customer: "Trần Minh Khoa", amount: "2.805.000đ", status: "Đang xử lý", date: "4 giờ trước" },
  { id: "#HP-003", customer: "Công ty TNHH Sao Việt", amount: "9.575.000đ", status: "Chờ xác nhận", date: "1 ngày trước" },
  { id: "#HP-004", customer: "Lê Thị Hạnh", amount: "4.200.000đ", status: "Hoàn tất", date: "2 ngày trước" },
  { id: "#HP-005", customer: "Phòng IT Trường An", amount: "18.999.000đ", status: "Đã giao", date: "3 ngày trước" },
];

const statusColors: Record<string, string> = {
  "Hoàn tất": "bg-emerald-50 text-emerald-700 border-emerald-100",
  "Đang xử lý": "bg-blue-50 text-blue-700 border-blue-100",
  "Chờ xác nhận": "bg-amber-50 text-amber-700 border-amber-100",
  "Đã giao": "bg-violet-50 text-violet-700 border-violet-100",
};

export function RecentOrders() {
  return (
    <article className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h2 className="text-lg font-black text-slate-950">Đơn hàng gần đây</h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">
          Theo dõi các đơn mới và trạng thái xử lý.
        </p>
      </div>

      <div className="space-y-3">
        {recentOrders.map((order) => (
          <div
            key={order.id}
            className="flex items-center justify-between gap-3 rounded-md border border-slate-100 p-3 transition hover:border-blue-100 hover:bg-blue-50/30"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-black text-slate-950">{order.id}</p>
                <span
                  className={`rounded-md border px-2 py-1 text-[11px] font-black ${
                    statusColors[order.status] || "border-slate-100 bg-slate-50 text-slate-600"
                  }`}
                >
                  {order.status}
                </span>
              </div>
              <p className="mt-1 truncate text-sm font-semibold text-slate-500">
                {order.customer} · {order.date}
              </p>
            </div>
            <p className="shrink-0 text-sm font-black text-slate-950">{order.amount}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
