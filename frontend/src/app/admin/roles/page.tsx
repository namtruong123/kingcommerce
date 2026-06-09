"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminPermission, AdminRole, adminService } from "@/services/admin.service";
import { Plus, Save, ShieldCheck, Trash2 } from "lucide-react";

const standardRoles = [
  { name: "Director", label: "Giám đốc", permissions: ["dashboard", "analytics", "order", "customer", "product", "chat"] },
  { name: "Manager", label: "Quản lý", permissions: ["dashboard", "order", "customer", "product", "inventory", "chat"] },
  { name: "Sales", label: "Kinh doanh", permissions: ["dashboard", "order", "customer", "chat"] },
  { name: "Marketing", label: "Marketing", permissions: ["dashboard", "voucher", "banner", "news", "homepage"] },
  { name: "Accountant", label: "Kế toán", permissions: ["dashboard", "analytics", "payment", "order"] },
  { name: "Warehouse", label: "Kho vận", permissions: ["dashboard", "inventory", "product", "order"] },
];

export default function RolesPage() {
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([]);
  const [roleName, setRoleName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedRole = roles.find((role) => role.id === selectedRoleId);
  const groupedPermissions = useMemo(() => {
    return permissions.reduce<Record<string, AdminPermission[]>>((acc, permission) => {
      const group = permission.name.split(".")[0] || "other";
      acc[group] = [...(acc[group] || []), permission];
      return acc;
    }, {});
  }, [permissions]);

  const loadData = async () => {
    setError(null);
    try {
      const [nextRoles, nextPermissions] = await Promise.all([adminService.getRoles(), adminService.getPermissions()]);
      setRoles(nextRoles);
      setPermissions(nextPermissions);
      const currentRole = nextRoles.find((role) => role.id === selectedRoleId) || nextRoles[0];
      if (currentRole) chooseRole(currentRole);
    } catch {
      setError("Không thể tải vai trò hoặc quyền. Vui lòng restart backend nếu vừa cập nhật API.");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const chooseRole = (role: AdminRole) => {
    setSelectedRoleId(role.id);
    setRoleName(role.name);
    setSelectedPermissionIds(role.permissions.map((permission) => permission.id));
    setMessage(null);
    setError(null);
  };

  const startNewRole = () => {
    setSelectedRoleId("");
    setRoleName("");
    setSelectedPermissionIds([]);
    setMessage(null);
    setError(null);
  };

  const togglePermission = (id: string) => {
    setSelectedPermissionIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const save = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!roleName.trim()) {
      setError("Vui lòng nhập tên vai trò.");
      return;
    }

    setError(null);
    setMessage(null);
    try {
      if (selectedRoleId) {
        await adminService.updateRole(selectedRoleId, { name: roleName.trim(), permissionIds: selectedPermissionIds });
        setMessage("Đã cập nhật vai trò.");
      } else {
        await adminService.createRole({ name: roleName.trim(), permissionIds: selectedPermissionIds });
        setMessage("Đã tạo vai trò mới.");
      }
      await loadData();
    } catch (requestError: any) {
      setError(requestError?.response?.data || "Chưa lưu được vai trò.");
    }
  };

  const remove = async () => {
    if (!selectedRoleId || !selectedRole) return;
    if (!window.confirm(`Xóa vai trò "${selectedRole.name}"?`)) return;

    try {
      await adminService.deleteRole(selectedRoleId);
      setMessage("Đã xóa vai trò.");
      startNewRole();
      await loadData();
    } catch (requestError: any) {
      setError(requestError?.response?.data || "Không thể xóa vai trò đang được sử dụng.");
    }
  };

  const applyPreset = (preset: (typeof standardRoles)[number]) => {
    const nextPermissionIds = permissions
      .filter((permission) => preset.permissions.some((keyword) => permission.name.toLowerCase().includes(keyword)))
      .map((permission) => permission.id);

    setRoleName(preset.name);
    setSelectedPermissionIds(nextPermissionIds);
    setSelectedRoleId(roles.find((role) => role.name === preset.name)?.id || "");
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-4">
        <header className="rounded-md border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-black uppercase text-[#4169e1]">Role permission</p>
          <h1 className="mt-1 text-2xl font-black text-slate-950">Vai trò và quyền truy cập</h1>
          <p className="mt-2 text-sm font-semibold text-slate-500">Tạo vai trò chuẩn cho kinh doanh, quản lý, marketing, giám đốc, kế toán và gán quyền chi tiết.</p>
        </header>

        {message ? <Notice tone="success">{message}</Notice> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}

        <section className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="rounded-md border border-slate-200 bg-white p-3 shadow-sm">
            <button onClick={startNewRole} className="mb-3 flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#4169e1] text-sm font-black text-white">
              <Plus className="h-4 w-4" />
              Tạo vai trò
            </button>
            {roles.map((role) => (
              <button
                key={role.id}
                onClick={() => chooseRole(role)}
                className={`mb-2 block w-full rounded-md px-4 py-3 text-left text-sm font-black ${selectedRoleId === role.id ? "bg-[#111116] text-white" : "hover:bg-slate-100"}`}
              >
                {roleTitle(role.name)}
                <span className="block text-xs font-semibold opacity-75">{role.permissions.length} quyền</span>
              </button>
            ))}
          </aside>

          <main className="space-y-4">
            <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
              <p className="mb-2 text-xs font-black uppercase text-slate-400">Mẫu vai trò chuẩn</p>
              <div className="flex flex-wrap gap-2">
                {standardRoles.map((preset) => (
                  <button key={preset.name} onClick={() => applyPreset(preset)} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-black text-slate-700 hover:border-blue-200 hover:text-[#4169e1]">
                    {preset.label}
                  </button>
                ))}
              </div>
            </section>

            <form onSubmit={save} className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <label className="grid flex-1 gap-1 text-sm font-black text-slate-700">
                  Tên vai trò
                  <input value={roleName} onChange={(event) => setRoleName(event.target.value)} placeholder="Sales, Marketing, Director..." className="h-11 rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none ring-[#4169e1] focus:ring-2" />
                </label>
                <div className="flex gap-2">
                  {selectedRoleId ? (
                    <button type="button" onClick={remove} className="inline-flex h-11 items-center gap-2 rounded-md border border-red-200 px-4 text-sm font-black text-red-600">
                      <Trash2 className="h-4 w-4" />
                      Xóa
                    </button>
                  ) : null}
                  <button className="inline-flex h-11 items-center gap-2 rounded-md bg-[#ff9418] px-4 text-sm font-black text-white">
                    <Save className="h-4 w-4" />
                    Lưu vai trò
                  </button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {Object.entries(groupedPermissions).map(([group, items]) => (
                  <section key={group} className="rounded-md border border-slate-200 p-3">
                    <p className="mb-2 flex items-center gap-2 text-sm font-black uppercase text-slate-700">
                      <ShieldCheck className="h-4 w-4 text-[#4169e1]" />
                      {group}
                    </p>
                    <div className="space-y-1">
                      {items.map((permission) => (
                        <label key={permission.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-bold text-slate-700 hover:bg-blue-50">
                          <input type="checkbox" checked={selectedPermissionIds.includes(permission.id)} onChange={() => togglePermission(permission.id)} />
                          {permission.name}
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </form>
          </main>
        </section>
      </div>
    </AdminLayoutComponent>
  );
}

function roleTitle(roleName: string) {
  const labels: Record<string, string> = {
    SuperAdmin: "Tổng quản trị",
    Admin: "Quản trị",
    Director: "Giám đốc",
    Manager: "Quản lý",
    Sales: "Kinh doanh",
    Marketing: "Marketing",
    Accountant: "Kế toán",
    Warehouse: "Kho vận",
    Customer: "Khách hàng",
  };
  return labels[roleName] || roleName;
}

function Notice({ children, tone }: { children: React.ReactNode; tone: "success" | "danger" }) {
  return (
    <div className={`rounded-md border px-4 py-3 text-sm font-bold ${tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
      {children}
    </div>
  );
}
