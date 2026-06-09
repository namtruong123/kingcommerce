"use client";

import { Bell, Check, PackageCheck, ReceiptText, Truck } from "lucide-react";
import type { AccountNotification } from "@/types/notification";

export function NotificationCard({
  notification,
  onRead,
  onDelete,
}: {
  notification: AccountNotification;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const Icon = getIcon(notification.type);

  return (
    <article className={`rounded-md border p-4 shadow-sm ${notification.isRead ? "border-slate-200 bg-white" : "border-blue-200 bg-blue-50"}`}>
      <div className="flex gap-3">
        <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-md bg-white text-[#4169e1] shadow-sm">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-sm font-black text-slate-950">{notification.title}</h3>
            <time className="text-xs font-bold text-slate-500">{new Date(notification.createdAt).toLocaleString("vi-VN")}</time>
          </div>
          <p className="mt-1 text-sm font-semibold leading-6 text-slate-600">{notification.message}</p>
          <div className="mt-3 flex gap-2">
            {!notification.isRead && (
              <button type="button" onClick={() => onRead(notification.id)} className="inline-flex h-8 items-center gap-1 rounded-md bg-[#4169e1] px-3 text-xs font-black text-white">
                <Check className="h-3.5 w-3.5" />
                Đã đọc
              </button>
            )}
            <button type="button" onClick={() => onDelete(notification.id)} className="h-8 rounded-md border border-slate-200 px-3 text-xs font-black text-slate-600">
              Xóa
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function getIcon(type: string) {
  if (type === "PaymentReceived") return ReceiptText;
  if (type === "ShipmentUpdated") return Truck;
  if (type === "Delivered" || type === "OrderConfirmed") return PackageCheck;
  return Bell;
}
