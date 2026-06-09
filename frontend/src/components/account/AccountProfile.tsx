"use client";

import type { ReactNode } from "react";
import { LogOut, Mail, Phone, Shield, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { authService, type User as UserType } from "@/services/auth.service";

export function AccountProfile({ user }: { user: UserType | null }) {
  const router = useRouter();

  const logout = async () => {
    await authService.logout();
    router.push("/");
  };

  return (
    <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-md bg-[#4169e1] text-xl font-black text-white">
            {(user?.fullName || user?.email || "HP").slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-950">{user?.fullName || "Khách hàng Huy Phát"}</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">Quản lý thông tin mua hàng và bảo hành.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 text-sm font-extrabold text-red-600"
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <Info icon={<User />} label="Họ tên" value={user?.fullName || "Chưa cập nhật"} />
        <Info icon={<Mail />} label="Email" value={user?.email || "Chưa cập nhật"} />
        <Info icon={<Phone />} label="Điện thoại" value={user?.phone || "Chưa cập nhật"} />
        <Info icon={<Shield />} label="Vai trò" value={user?.role || "Khách hàng"} />
      </div>
    </section>
  );
}

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-[#4169e1]">
        <span className="[&_svg]:h-4 [&_svg]:w-4">{icon}</span>
        <p className="text-xs font-extrabold uppercase">{label}</p>
      </div>
      <p className="mt-2 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}
