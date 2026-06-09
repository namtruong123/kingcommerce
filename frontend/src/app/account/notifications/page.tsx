"use client";

import { useEffect, useState } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { NotificationsList } from "@/components/notifications/NotificationsList";
import { accountNotificationService } from "@/services/account-notification.service";
import type { AccountNotification } from "@/types/notification";

export default function AccountNotificationsPage() {
  const [notifications, setNotifications] = useState<AccountNotification[]>([]);
  const [typeFilter, setTypeFilter] = useState("all");
  const [readFilter, setReadFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      setNotifications(await accountNotificationService.getNotifications());
    } catch (err) {
      console.error("Failed to load notifications", err);
      setError("Không thể tải thông báo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const filteredNotifications = notifications.filter((notification) => {
    const matchType = typeFilter === "all" || notification.type === typeFilter;
    const matchRead =
      readFilter === "all" ||
      (readFilter === "unread" && !notification.isRead) ||
      (readFilter === "read" && notification.isRead);
    return matchType && matchRead;
  });

  const notificationTypes = Array.from(new Set(notifications.map((item) => item.type))).filter(Boolean);

  return (
    <AccountShell title="Thông báo">
      <div className="mb-4 grid gap-3 rounded-md border border-slate-200 bg-white p-3 shadow-sm md:grid-cols-[1fr_220px_220px_auto]">
        <div>
          <p className="text-sm font-black text-slate-900">Trung tâm thông báo</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">Theo dõi đơn hàng, thanh toán và vận chuyển.</p>
        </div>
        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
        >
          <option value="all">Tất cả loại</option>
          {notificationTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <select
          value={readFilter}
          onChange={(event) => setReadFilter(event.target.value)}
          className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="unread">Chưa đọc</option>
          <option value="read">Đã đọc</option>
        </select>
        <button
          type="button"
          onClick={async () => {
            await accountNotificationService.markAllAsRead();
            await loadNotifications();
          }}
          className="h-10 rounded-md border border-slate-200 bg-white px-4 text-sm font-extrabold text-slate-700"
        >
          Đánh dấu tất cả đã đọc
        </button>
      </div>

      {loading ? (
        <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">Đang tải thông báo...</div>
      ) : error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600">{error}</div>
      ) : (
        <NotificationsList
          notifications={filteredNotifications}
          onRead={async (id) => {
            await accountNotificationService.markAsRead(id);
            await loadNotifications();
          }}
          onDelete={async (id) => {
            await accountNotificationService.deleteNotification(id);
            await loadNotifications();
          }}
        />
      )}
    </AccountShell>
  );
}
