"use client";

import React from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";

export default function NotificationsPage() {
  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Thông báo</h1>
          <p className="text-gray-600 mt-2">Theo dõi thông báo hệ thống, cảnh báo tồn kho và trạng thái vận hành.</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <p className="text-gray-500">Module thông báo đã có khung giao diện. Bước tiếp theo là kết nối nguồn thông báo realtime hoặc backend.</p>
        </div>
      </div>
    </AdminLayoutComponent>
  );
}
