"use client";

import { CheckCircle2, Circle } from "lucide-react";
import type { TrackingEvent } from "@/types/order";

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

export function TrackingTimeline({ events }: { events: TrackingEvent[] }) {
  if (!events.length) {
    return <div className="rounded-md border border-slate-200 bg-white p-5 text-sm font-bold text-slate-500">Chưa có lịch sử vận chuyển.</div>;
  }

  return (
    <div className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-950">Tiến trình đơn hàng</h2>
      <div className="mt-5 space-y-4">
        {events.map((event, index) => {
          const active = index === 0;
          return (
            <div key={event.id || `${event.status}-${event.eventTime}`} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
              <div className="flex flex-col items-center">
                {active ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : <Circle className="h-5 w-5 text-slate-300" />}
                {index < events.length - 1 ? <div className="mt-2 h-full min-h-8 w-px bg-slate-200" /> : null}
              </div>
              <div className="pb-4">
                <p className="text-sm font-black text-slate-900">{trackingStatusLabels[String(event.status)] || event.status}</p>
                <p className="mt-1 text-sm font-semibold text-slate-600">{event.description}</p>
                <p className="mt-1 text-xs font-bold text-slate-400">
                  {event.location || "Huy Phát"} - {new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(event.eventTime))}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
