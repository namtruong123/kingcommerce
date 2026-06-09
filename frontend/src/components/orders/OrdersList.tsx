"use client";

import { useMemo, useState } from "react";
import type { Order } from "@/types/order";
import { OrderCard } from "@/components/orders/OrderCard";

export function OrdersList({ orders, onCancel }: { orders: Order[]; onCancel?: (orderId: string) => void }) {
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return orders.filter((order) => {
      const matchStatus = status === "all" || String(order.status).toLowerCase() === status.toLowerCase();
      const matchQuery = !query || order.orderCode.toLowerCase().includes(query.toLowerCase());
      return matchStatus && matchQuery;
    });
  }, [orders, query, status]);

  return (
    <div>
      <div className="mb-4 grid gap-3 rounded-md border border-slate-200 bg-white p-3 shadow-sm md:grid-cols-[1fr_220px]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tìm theo mã đơn..."
          className="h-11 rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="Pending">Chờ xác nhận</option>
          <option value="Confirmed">Đã xác nhận</option>
          <option value="Processing">Đang xử lý</option>
          <option value="Shipping">Đang giao</option>
          <option value="Completed">Hoàn tất</option>
        </select>
      </div>

      {filtered.length ? (
        <div className="space-y-3">
          {filtered.map((order) => (
            <OrderCard key={order.id} order={order} onCancel={onCancel} />
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">Chưa có đơn hàng phù hợp.</div>
      )}
    </div>
  );
}
