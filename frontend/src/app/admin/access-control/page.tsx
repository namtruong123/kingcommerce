"use client";

import React from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";

export default function AccessControlPage() {
  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Phân quyền</h1>
          <p className="text-gray-600 mt-2">Quản lý vai trò, quyền truy cập và phạm vi thao tác của nhân sự.</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <p className="text-gray-500">Đã có route quản trị vai trò và quyền truy cập. Bước tiếp theo là kết nối CRUD quyền với backend.</p>
        </div>
      </div>
    </AdminLayoutComponent>
  );
}
