"use client";

import React, { useEffect, useState } from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminPermission, adminService } from "@/services/admin.service";

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);

  useEffect(() => {
    adminService.getPermissions().then(setPermissions);
  }, []);

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="rounded-md border border-blue-100 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Permission list</p>
          <h1 className="mt-2 text-3xl font-extrabold text-gray-900">Quyền truy cập</h1>
          <p className="mt-2 text-gray-600">Danh sách quyền đang được seed và dùng cho phân quyền vai trò.</p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {permissions.map((permission) => (
            <div key={permission.id} className="rounded-md border border-gray-200 bg-white p-4 text-sm font-extrabold text-slate-700 shadow-sm">
              {permission.name}
            </div>
          ))}
        </div>
      </div>
    </AdminLayoutComponent>
  );
}
