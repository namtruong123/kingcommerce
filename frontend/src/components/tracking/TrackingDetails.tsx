"use client";

import { ExternalLink, MapPin, Truck } from "lucide-react";
import type { OrderTracking } from "@/types/order";

const trackingStatusLabels: Record<string, string> = {
  Pending: "Chờ xử lý",
  Confirmed: "Đã xác nhận",
  Processing: "Đang xử lý",
  Shipping: "Đang giao",
  InTransit: "Đang vận chuyển",
  OutForDelivery: "Đang giao đến bạn",
  Delivered: "Đã giao hàng",
  Failed: "Giao hàng thất bại",
  Cancelled: "Đã hủy",
};

export function TrackingDetails({ tracking }: { tracking: OrderTracking }) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-[#4169e1]">
        <Truck className="h-5 w-5" />
        <h2 className="text-lg font-black">Thông tin vận chuyển</h2>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Info label="Mã vận đơn" value={tracking.trackingNumber || "Đang cập nhật"} />
        <Info label="Đơn vị" value={tracking.carrier || "Huy Phát Delivery"} />
        <Info label="Trạng thái" value={trackingStatusLabels[String(tracking.status)] || String(tracking.status || "Chờ xử lý")} />
        <Info label="Dự kiến giao" value={tracking.estimatedDeliveryDate ? new Intl.DateTimeFormat("vi-VN").format(new Date(tracking.estimatedDeliveryDate)) : "Đang cập nhật"} />
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-md bg-slate-50 p-3 text-sm font-semibold text-slate-600">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#4169e1]" />
        <span>{tracking.currentLocation || "Huy Phát Electronics"}</span>
      </div>

      {tracking.carrierUrl ? (
        <a href={tracking.carrierUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white">
          Mở trang đơn vị vận chuyển
          <ExternalLink className="h-4 w-4" />
        </a>
      ) : null}
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 p-3">
      <p className="text-xs font-extrabold uppercase text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-black text-slate-900">{value}</p>
    </div>
  );
}
