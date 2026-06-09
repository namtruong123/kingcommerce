"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader, Lock, Mail, ShieldCheck } from "lucide-react";
import { authService } from "@/services/auth.service";
import { isAdminRole } from "@/lib/auth-roles";

const demoEmail = "admin@kingcommerce.com";
const demoPassword = "Admin123!";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(demoEmail);
  const [password, setPassword] = useState(demoPassword);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await authService.login({ email: email.trim(), password });

      if (!isAdminRole(result.user.role)) {
        await authService.logout();
        setError("Tài khoản khách hàng không có quyền vào khu vực quản trị.");
        return;
      }

      const redirectTo = new URLSearchParams(window.location.search).get("redirect") || "/admin/dashboard";
      router.push(redirectTo.startsWith("/admin") && redirectTo !== "/admin/login" ? redirectTo : "/admin/dashboard");
      router.refresh();
    } catch (err: any) {
      const status = err.response?.status;
      const message = err.response?.data?.message;

      if (status === 0 || err.code === "ERR_NETWORK") {
        setError("Không kết nối được backend. Vui lòng chạy API ở http://localhost:5171 rồi thử lại.");
      } else {
        setError(message || "Đăng nhập quản trị không thành công. Vui lòng kiểm tra email và mật khẩu.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef3fb] p-4">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-2xl md:grid-cols-[0.9fr_1.1fr]">
        <div className="hidden bg-[#111116] p-8 text-white md:flex md:flex-col md:justify-between">
          <div>
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#4169e1] shadow-lg shadow-blue-600/25">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h1 className="text-3xl font-black leading-tight">Huy Phát Admin</h1>
            <p className="mt-3 text-sm font-semibold leading-6 text-slate-300">
              Khu vực dành cho nhân viên và quản trị viên xử lý sản phẩm, đơn hàng, khách hàng và chat hỗ trợ.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-bold leading-6 text-slate-300">
            Khách hàng mua hàng vui lòng đăng nhập tại <Link href="/login" className="text-white underline">/login</Link>.
          </div>
        </div>

        <div className="p-6 md:p-8">
          <p className="text-xs font-black uppercase tracking-wide text-[#ff9418]">Quản trị nội bộ</p>
          <h2 className="mt-1 text-2xl font-black text-slate-950">Đăng nhập quản trị</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">Chỉ tài khoản nhân viên/quản trị viên được phép truy cập.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <AdminField icon={<Mail />} label="Email quản trị" type="email" value={email} onChange={setEmail} autoComplete="email" />
            <AdminField icon={<Lock />} label="Mật khẩu" type="password" value={password} onChange={setPassword} autoComplete="current-password" />

            {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</div> : null}

            <button type="submit" disabled={isLoading} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#111116] text-sm font-black text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
              {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : null}
              {isLoading ? "Đang đăng nhập..." : "Vào trang quản trị"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setEmail(demoEmail);
              setPassword(demoPassword);
              setError("");
            }}
            className="mt-4 w-full rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-black text-[#4169e1] transition hover:bg-blue-100"
          >
            Dùng tài khoản admin demo
          </button>

          <p className="mt-3 text-center text-xs font-semibold text-slate-400">
            Demo: {demoEmail} / {demoPassword}
          </p>
        </div>
      </section>
    </div>
  );
}

function AdminField({
  icon,
  label,
  value,
  onChange,
  type,
  autoComplete,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type: string;
  autoComplete: string;
}) {
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      <span className="relative block">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        <input
          required
          type={type}
          value={value}
          autoComplete={autoComplete}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm font-semibold text-slate-950 outline-none ring-[#4169e1] transition focus:ring-2"
        />
      </span>
    </label>
  );
}
