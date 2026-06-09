"use client";

import React from "react";
import { Bell, LogOut, Menu, Moon, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { useNotificationStore } from "@/stores/notification.store";

interface TopbarProps {
  onSidebarToggle: () => void;
}

const titleMap: Record<string, string> = {
  dashboard: "Tổng quan",
  products: "Sản phẩm",
  categories: "Danh mục",
  brands: "Thương hiệu",
  orders: "Đơn hàng",
  inventory: "Kho hàng",
  customers: "Khách hàng",
  marketing: "Marketing",
  vouchers: "Mã giảm giá",
  banners: "Banner",
  news: "Tin tức",
  analytics: "Báo cáo",
  staff: "Nhân sự",
  "access-control": "Phân quyền",
  roles: "Vai trò",
  permissions: "Quyền truy cập",
  "audit-logs": "Nhật ký thao tác",
  notifications: "Thông báo",
  settings: "Cài đặt",
};

const getPageTitle = (pathname: string): string => {
  const segments = pathname.split("/").filter(Boolean);
  const title = segments[segments.length - 1] ?? "dashboard";
  return titleMap[title] ?? title;
};

export function Topbar({ onSidebarToggle }: TopbarProps) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const notifications = useNotificationStore((state) => state.notifications);
  const [showNotifications, setShowNotifications] = React.useState(false);
  const pageTitle = getPageTitle(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-[#eef3fb]/95 px-3 py-3 backdrop-blur md:px-5">
      <div className="flex h-16 items-center justify-between rounded-md border border-slate-200 bg-white px-3 shadow-sm md:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onSidebarToggle}
            className="rounded-md p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
            aria-label="Thu gọn menu quản trị"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-black text-slate-950 md:text-xl">
              {pageTitle}
            </h1>
            <p className="hidden text-xs font-semibold text-slate-500 sm:block">
              Hệ thống quản trị Huy Phát Electronics
            </p>
          </div>
        </div>

        <div className="hidden w-full max-w-md items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500 lg:flex">
          <Search className="h-4 w-4" />
          <input
            className="w-full bg-transparent text-sm font-semibold outline-none placeholder:text-slate-400"
            placeholder="Tìm đơn hàng, sản phẩm, khách hàng..."
          />
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative rounded-md p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
              aria-label="Thông báo"
            >
              <Bell className="h-5 w-5" />
              {notifications.length > 0 ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff9418] px-1 text-[10px] font-black text-white">
                  {notifications.length}
                </span>
              ) : null}
            </button>

            {showNotifications && (
              <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl">
                <div className="border-b border-slate-100 p-4">
                  <h3 className="text-sm font-black text-slate-950">Thông báo</h3>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className="cursor-pointer border-b border-slate-100 p-4 transition hover:bg-slate-50"
                      >
                        <p className="font-bold text-slate-950">{notif.title}</p>
                        <p className="mt-1 text-sm font-medium text-slate-600">{notif.message}</p>
                      </div>
                    ))
                  ) : (
                    <div className="p-5 text-center text-sm font-semibold text-slate-500">
                      Chưa có thông báo mới
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="rounded-md p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
            aria-label="Đổi giao diện sáng tối"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <div className="hidden h-9 w-px bg-slate-200 md:block" />

          <div className="hidden items-center gap-3 md:flex">
            <div className="text-right">
              <p className="max-w-40 truncate text-sm font-black text-slate-950">
                {user?.fullName || user?.email || "Admin User"}
              </p>
              <p className="text-xs font-semibold text-slate-500">{user?.role || "Admin"}</p>
            </div>
            <button
              onClick={logout}
              className="rounded-md p-2 text-red-600 transition hover:bg-red-50"
              aria-label="Đăng xuất"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
