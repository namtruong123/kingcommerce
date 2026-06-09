"use client";

import Link from "next/link";
import { CalendarDays, PackageSearch, RotateCcw } from "lucide-react";
import type { Order } from "@/types/order";

const statusLabels: Record<string, string> = {
  "0": "Chờ xác nhận",
  "1": "Đã xác nhận",
  "2": "Đã thanh toán",
  "3": "Đang xử lý",
  "4": "Đang giao",
  "5": "Hoàn tất",
  Pending: "Chờ xác nhận",
  Confirmed: "Đã xác nhận",
  Paid: "Đã thanh toán",
  Processing: "Đang xử lý",
  Shipping: "Đang giao",
  Completed: "Hoàn tất",
  Cancelled: "Đã hủy",
};

const paymentStatusLabels: Record<string, string> = {
  "0": "Chờ thanh toán",
  "1": "Đã thanh toán",
  "2": "Thanh toán lỗi",
  Pending: "Chờ thanh toán",
  Paid: "Đã thanh toán",
  Failed: "Thanh toán lỗi",
  Refunded: "Đã hoàn tiền",
};

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")} đ`;
const formatDate = (value: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(value));

export function OrderCard({ order, onCancel }: { order: Order; onCancel?: (orderId: string) => void }) {
  const status = statusLabels[String(order.status)] || String(order.status);
  const canCancel = ["0", "Pending", "Confirmed", "1"].includes(String(order.status));

  return (
    <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-black text-[#4169e1]">{order.orderCode}</p>
          <p className="mt-1 flex items-center gap-1 text-xs font-bold text-slate-500">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDate(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-sm bg-blue-50 px-2 py-1 text-xs font-extrabold text-[#4169e1]">{status}</span>
          <span className="rounded-sm bg-emerald-50 px-2 py-1 text-xs font-extrabold text-emerald-700">{paymentStatusLabels[String(order.paymentStatus)] || String(order.paymentStatus)}</span>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {order.items.slice(0, 3).map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
            <p className="line-clamp-1 font-bold text-slate-700">{item.productName}</p>
            <p className="shrink-0 font-black text-slate-900">x{item.quantity}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg font-black text-[#4169e1]">{formatCurrency(order.totalAmount)}</p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/orders?code=${encodeURIComponent(order.orderCode)}`} className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-3 text-sm font-extrabold text-slate-700">
            Chi tiết
          </Link>
          <Link href={`/orders/${order.id}/tracking`} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-3 text-sm font-extrabold text-white">
            <PackageSearch className="h-4 w-4" />
            Theo dõi
          </Link>
          {canCancel && onCancel ? (
            <button type="button" onClick={() => onCancel(order.id)} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-red-50 px-3 text-sm font-extrabold text-red-600">
              <RotateCcw className="h-4 w-4" />
              Hủy
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
