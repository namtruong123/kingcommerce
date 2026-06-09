"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import {
  AdminRole,
  AdminStaffUser,
  AdminStaffUserPayload,
  adminService,
} from "@/services/admin.service";

const emptyForm: AdminStaffUserPayload = {
  fullName: "",
  email: "",
  phoneNumber: "",
  roleId: "",
  isActive: true,
  password: "",
};

const roleLabels: Record<string, string> = {
  SuperAdmin: "Tổng quản trị",
  Admin: "Quản trị hệ thống",
  Director: "Giám đốc",
  Manager: "Quản lý",
  Sales: "Kinh doanh",
  Marketing: "Marketing",
  Accountant: "Kế toán",
  Warehouse: "Kho vận",
  Customer: "Khách hàng",
};

const roleDescriptions: Record<string, string> = {
  SuperAdmin: "Toàn quyền hệ thống, phân quyền và dữ liệu.",
  Admin: "Quản trị vận hành, sản phẩm, đơn hàng, nội dung.",
  Director: "Theo dõi toàn bộ báo cáo, đơn hàng, khách hàng và hiệu suất.",
  Manager: "Quản lý kinh doanh, đơn hàng, khách hàng và đội nhóm.",
  Sales: "Xử lý đơn hàng, CRM, chat tư vấn và khách hàng.",
  Marketing: "Quản lý banner, voucher, tin tức và chiến dịch.",
  Accountant: "Theo dõi thanh toán, doanh thu, đơn hàng và hóa đơn.",
  Warehouse: "Quản lý tồn kho, sản phẩm và trạng thái giao hàng.",
  Customer: "Tài khoản khách mua hàng.",
};
const fallbackRoles = [
  "SuperAdmin",
  "Admin",
  "Director",
  "Manager",
  "Sales",
  "Marketing",
  "Accountant",
  "Warehouse",
  "Customer",
].map((name) => ({ id: name, name, permissions: [] }));

export default function StaffPage() {
  const [users, setUsers] = useState<AdminStaffUser[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [form, setForm] = useState<AdminStaffUserPayload>(emptyForm);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [selectedUserId, users],
  );
  const selectedRole = useMemo(
    () => roles.find((role) => role.id === form.roleId) ?? null,
    [form.roleId, roles],
  );
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users
      .filter((user) => roleFilter === "all" || user.roleName === roleFilter)
      .filter((user) =>
        !term
          ? true
          : [user.fullName, user.email, user.phoneNumber, user.roleName]
              .join(" ")
              .toLowerCase()
              .includes(term),
      )
      .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.fullName.localeCompare(b.fullName));
  }, [roleFilter, search, users]);
  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((user) => user.isActive).length,
      inactive: users.filter((user) => !user.isActive).length,
      adminRoles: users.filter((user) => user.roleName !== "Customer").length,
    }),
    [users],
  );

  const loadData = async () => {
    setIsLoading(true);
    setError(null);

    const [usersResult, rolesResult] = await Promise.allSettled([
      adminService.getStaffUsers(),
      adminService.getRoles(),
    ]);

    const nextRoles = rolesResult.status === "fulfilled" ? rolesResult.value : fallbackRoles;
    const nextUsers = usersResult.status === "fulfilled" ? usersResult.value : [];

    setRoles(nextRoles);
    setUsers(nextUsers);
    setForm((current) => ({
      ...current,
      roleId: current.roleId || nextRoles.find((role) => role.name === "Sales")?.id || nextRoles[0]?.id || "",
    }));

    if (usersResult.status === "rejected" || rolesResult.status === "rejected") {
      setError(
        usersResult.status === "rejected"
          ? "Chưa tải được danh sách tài khoản. Nếu vừa cập nhật backend, vui lòng restart API rồi tải lại."
          : "Chưa tải được danh sách vai trò. Đang hiển thị vai trò mặc định để tiếp tục thao tác.",
      );
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const startCreate = () => {
    setSelectedUserId(null);
    setForm({
      ...emptyForm,
      roleId: roles.find((role) => role.name === "Sales")?.id || roles[0]?.id || "",
    });
    setMessage(null);
    setError(null);
  };

  const startEdit = (user: AdminStaffUser) => {
    setSelectedUserId(user.id);
    setForm({
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      roleId: user.roleId,
      isActive: user.isActive,
      password: "",
    });
    setMessage(null);
    setError(null);
  };

  const saveUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage(null);
    setError(null);

    try {
      if (!form.fullName.trim() || !form.email.trim() || !form.roleId) {
        setError("Vui lòng nhập tên, email và chọn vai trò.");
        return;
      }

      if (!selectedUser && (!form.password || form.password.length < 8)) {
        setError("Tài khoản mới cần mật khẩu ít nhất 8 ký tự.");
        return;
      }

      if (selectedUser) {
        await adminService.updateStaffUser(selectedUser.id, {
          ...form,
          password: form.password?.trim() || undefined,
        });
        setMessage("Đã cập nhật tài khoản nhân sự.");
      } else {
        await adminService.createStaffUser(form);
        setMessage("Đã tạo tài khoản nhân sự mới.");
      }

      await loadData();
      if (!selectedUser) startCreate();
    } catch (requestError: any) {
      setError(requestError?.response?.data || "Chưa lưu được tài khoản. Kiểm tra email, mật khẩu hoặc quyền truy cập.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (user: AdminStaffUser) => {
    setMessage(null);
    setError(null);
    try {
      await adminService.updateStaffUserStatus(user.id, !user.isActive);
      setMessage(user.isActive ? "Đã khóa tài khoản." : "Đã mở lại tài khoản.");
      await loadData();
    } catch {
      setError("Chưa đổi được trạng thái tài khoản.");
    }
  };

  const resetPassword = async () => {
    if (!selectedUser || !form.password || form.password.length < 8) {
      setError("Nhập mật khẩu mới ít nhất 8 ký tự trước khi reset.");
      return;
    }

    setIsSaving(true);
    setMessage(null);
    setError(null);
    try {
      await adminService.resetStaffPassword(selectedUser.id, form.password);
      setForm((current) => ({ ...current, password: "" }));
      setMessage("Đã reset mật khẩu tài khoản.");
    } catch {
      setError("Chưa reset được mật khẩu.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-4">
        <header className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-sm font-black uppercase text-[#4169e1]">Account & permission</p>
            <h1 className="mt-1 text-2xl font-black text-slate-950">Quản lý tài khoản nhân sự</h1>
            <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-500">
              Tạo tài khoản admin, phân vai trò và kiểm soát quyền cho kinh doanh, quản lý, marketing, giám đốc, kế toán, kho vận.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={startCreate} className="inline-flex h-10 items-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-black text-white">
              <Plus className="h-4 w-4" />
              Tạo tài khoản
            </button>
            <button onClick={loadData} className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 px-4 text-sm font-black text-slate-700">
              <RefreshCw className="h-4 w-4" />
              Tải lại
            </button>
          </div>
        </header>

        <section className="grid gap-3 md:grid-cols-4">
          <StatCard icon={<Users />} label="Tổng tài khoản" value={stats.total.toString()} />
          <StatCard icon={<CheckCircle2 />} label="Đang hoạt động" value={stats.active.toString()} />
          <StatCard icon={<Lock />} label="Đã khóa" value={stats.inactive.toString()} />
          <StatCard icon={<ShieldCheck />} label="Tài khoản nội bộ" value={stats.adminRoles.toString()} />
        </section>

        {message ? <Notice tone="success">{message}</Notice> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}

        <section className="grid h-[calc(100vh-17rem)] min-h-[620px] overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm xl:grid-cols-[390px_minmax(0,1fr)]">
          <aside className="flex min-h-0 flex-col border-b border-slate-200 xl:border-b-0 xl:border-r">
            <div className="space-y-2 border-b border-slate-200 p-3">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm tên, email, SĐT, vai trò..."
                  className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-sm font-bold outline-none ring-[#4169e1] focus:ring-2"
                />
              </label>
              <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-bold outline-none">
                <option value="all">Tất cả vai trò</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.name}>{roleTitle(role.name)}</option>
                ))}
              </select>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {isLoading ? (
                <p className="p-4 text-sm font-bold text-slate-500">Đang tải tài khoản...</p>
              ) : filteredUsers.length === 0 ? (
                <p className="p-4 text-sm font-bold text-slate-500">Chưa có tài khoản phù hợp.</p>
              ) : (
                filteredUsers.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => startEdit(user)}
                    className={`block w-full border-b border-slate-100 p-3 text-left transition ${selectedUserId === user.id ? "bg-blue-50" : "hover:bg-slate-50"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-black text-slate-950">{user.fullName}</p>
                        <p className="truncate text-xs font-semibold text-slate-500">{user.email}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black ${user.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        {user.isActive ? "Active" : "Locked"}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge>{roleTitle(user.roleName)}</Badge>
                      <Badge>{user.permissions.length} quyền</Badge>
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>

          <main className="min-h-0 overflow-y-auto p-4">
            <form onSubmit={saveUser} className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
              <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase text-slate-400">{selectedUser ? "Chỉnh sửa tài khoản" : "Tạo tài khoản mới"}</p>
                    <h2 className="mt-1 text-xl font-black text-slate-950">{selectedUser?.fullName || "Thông tin nhân sự"}</h2>
                  </div>
                  <button disabled={isSaving} className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111116] px-4 text-sm font-black text-white disabled:bg-slate-300">
                    <Save className="h-4 w-4" />
                    Lưu
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Họ tên" value={form.fullName} onChange={(value) => setForm({ ...form, fullName: value })} placeholder="Nguyễn Văn A" required />
                  <Field label="Email đăng nhập" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} placeholder="sale@domain.com" required />
                  <Field label="Số điện thoại" value={form.phoneNumber} onChange={(value) => setForm({ ...form, phoneNumber: value })} placeholder="09..." />
                  <label className="grid gap-1 text-sm font-black text-slate-700">
                    Vai trò
                    <select value={form.roleId} onChange={(event) => setForm({ ...form, roleId: event.target.value })} className="h-11 rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none ring-[#4169e1] focus:ring-2" required>
                      <option value="">Chọn vai trò</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>{roleTitle(role.name)}</option>
                      ))}
                    </select>
                  </label>
                  <Field
                    label={selectedUser ? "Mật khẩu mới nếu cần đổi" : "Mật khẩu"}
                    type="password"
                    value={form.password || ""}
                    onChange={(value) => setForm({ ...form, password: value })}
                    placeholder="Tối thiểu 8 ký tự"
                    required={!selectedUser}
                  />
                  <label className="flex h-11 items-center gap-2 self-end rounded-md border border-slate-200 px-3 text-sm font-black text-slate-700">
                    <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                    Cho phép đăng nhập
                  </label>
                </div>

                {selectedUser ? (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
                    <button type="button" onClick={() => toggleStatus(selectedUser)} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-black text-slate-700 hover:text-[#4169e1]">
                      <Lock className="h-4 w-4" />
                      {selectedUser.isActive ? "Khóa tài khoản" : "Mở tài khoản"}
                    </button>
                    <button type="button" onClick={resetPassword} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-black text-slate-700 hover:text-[#4169e1]">
                      <KeyRound className="h-4 w-4" />
                      Reset mật khẩu
                    </button>
                  </div>
                ) : null}
              </section>

              <aside className="space-y-4">
                <section className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-[#4169e1]">
                    <UserCog className="h-5 w-5" />
                    <h3 className="text-sm font-black uppercase text-slate-700">Vai trò được chọn</h3>
                  </div>
                  <p className="mt-3 text-lg font-black text-slate-950">{selectedRole ? roleTitle(selectedRole.name) : "Chưa chọn"}</p>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
                    {selectedRole ? roleDescriptions[selectedRole.name] || "Vai trò nội bộ có quyền theo cấu hình." : "Chọn vai trò để xem phạm vi quyền."}
                  </p>
                </section>

                <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="text-sm font-black uppercase text-slate-500">Quyền theo vai trò</h3>
                  <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
                    {selectedRole?.permissions.length ? selectedRole.permissions.map((permission) => (
                      <p key={permission.id} className="rounded-md bg-slate-50 px-2 py-1.5 text-xs font-bold text-slate-600">{permission.name}</p>
                    )) : (
                      <p className="text-sm font-bold text-slate-500">Vai trò chưa có quyền hoặc chưa tải dữ liệu.</p>
                    )}
                  </div>
                </section>

                <section className="rounded-md border border-blue-100 bg-blue-50 p-4 text-sm font-semibold leading-6 text-slate-700">
                  <p className="font-black text-[#4169e1]">Gợi ý vận hành</p>
                  <p className="mt-2">Tạo tài khoản theo phòng ban, sau đó vào trang Vai trò để tinh chỉnh quyền chi tiết cho từng nhóm.</p>
                </section>
              </aside>
            </form>
          </main>
        </section>
      </div>
    </AdminLayoutComponent>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[#4169e1]">
        {React.cloneElement(icon as React.ReactElement<{ className?: string }>, { className: "h-4 w-4" })}
        <span className="text-xs font-black uppercase text-slate-500">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-black text-slate-950">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm font-black text-slate-700">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        className="h-11 rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none ring-[#4169e1] focus:ring-2"
      />
    </label>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-black text-[#4169e1]">{children}</span>;
}

function Notice({ children, tone }: { children: React.ReactNode; tone: "success" | "danger" }) {
  return (
    <div className={`rounded-md border px-4 py-3 text-sm font-bold ${tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
      {children}
    </div>
  );
}

function roleTitle(roleName: string) {
  return roleLabels[roleName] || roleName;
}
