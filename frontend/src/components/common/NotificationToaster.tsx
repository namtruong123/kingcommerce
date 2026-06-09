"use client";

import React from "react";
import { CheckCircle2, Info, AlertTriangle, X, XCircle } from "lucide-react";
import { useNotificationStore, type Notification } from "@/stores/notification.store";

const typeStyles: Record<Notification["type"], { icon: React.ReactNode; tone: string; title: string }> = {
  success: {
    icon: <CheckCircle2 className="h-5 w-5" />,
    tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
    title: "text-emerald-900",
  },
  error: {
    icon: <XCircle className="h-5 w-5" />,
    tone: "border-red-200 bg-red-50 text-red-700",
    title: "text-red-900",
  },
  warning: {
    icon: <AlertTriangle className="h-5 w-5" />,
    tone: "border-amber-200 bg-amber-50 text-amber-700",
    title: "text-amber-900",
  },
  info: {
    icon: <Info className="h-5 w-5" />,
    tone: "border-blue-200 bg-blue-50 text-blue-700",
    title: "text-blue-900",
  },
};

export function NotificationToaster() {
  const notifications = useNotificationStore((state) => state.notifications);
  const removeNotification = useNotificationStore((state) => state.removeNotification);

  if (!notifications.length) return null;

  return (
    <div className="fixed right-3 top-3 z-[100] flex w-[calc(100vw-24px)] max-w-sm flex-col gap-2 sm:right-5 sm:top-5">
      {notifications.map((notification) => {
        const style = typeStyles[notification.type];

        return (
          <div
            key={notification.id}
            className={`flex items-start gap-3 rounded-md border p-3 shadow-lg backdrop-blur ${style.tone}`}
            role="status"
          >
            <span className="mt-0.5 shrink-0">{style.icon}</span>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-extrabold ${style.title}`}>{notification.title}</p>
              <p className="mt-0.5 text-sm font-semibold leading-5">{notification.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeNotification(notification.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/70 transition hover:bg-white"
              aria-label="Đóng thông báo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
