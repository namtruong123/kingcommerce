"use client";

import { NotificationCard } from "@/components/notifications/NotificationCard";
import type { AccountNotification } from "@/types/notification";

export function NotificationsList({
  notifications,
  onRead,
  onDelete,
}: {
  notifications: AccountNotification[];
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  if (notifications.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm font-bold text-slate-500">Chưa có thông báo nào.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notifications.map((notification) => (
        <NotificationCard key={notification.id} notification={notification} onRead={onRead} onDelete={onDelete} />
      ))}
    </div>
  );
}
