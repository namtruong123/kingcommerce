"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader, Lock, Mail, Phone, ShoppingBag, UserRound } from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { authService } from "@/services/auth.service";
import { isAdminRole } from "@/lib/auth-roles";

type AuthMode = "login" | "register";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result =
        mode === "login"
          ? await authService.login({ email: email.trim(), password })
          : await authService.register({ email: email.trim(), password, fullName: fullName.trim(), phone: phone.trim() });

      if (isAdminRole(result.user.role)) {
        await authService.logout();
        setError("Tài khoản quản trị vui lòng đăng nhập tại trang quản trị riêng.");
        return;
      }

      const redirectTo = new URLSearchParams(window.location.search).get("redirect") || "/account";
      router.push(redirectTo.startsWith("/admin") ? "/account" : redirectTo);
      router.refresh();
    } catch (err: any) {
      const status = err.response?.status;
      const message = err.response?.data?.message;

      if (status === 0 || err.code === "ERR_NETWORK") {
        setError("Không kết nối được hệ thống. Vui lòng thử lại sau.");
      } else {
        setError(message || (mode === "login" ? "Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu." : "Chưa tạo được tài khoản. Vui lòng kiểm tra thông tin."));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-3 py-8">
        <section className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-2xl md:grid-cols-[0.95fr_1.05fr]">
          <div className="hidden bg-gradient-to-br from-[#4169e1] via-[#315de3] to-[#ff9418] p-8 text-white md:flex md:flex-col md:justify-between">
            <div>
              <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-white/18 shadow-lg">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h1 className="text-3xl font-black leading-tight">Tài khoản khách hàng Huy Phát</h1>
              <p className="mt-3 text-sm font-semibold leading-6 text-white/88">
                Theo dõi đơn hàng, lưu thông tin giao hàng và nhận hỗ trợ nhanh khi mua linh kiện, phụ kiện kết nối.
              </p>
            </div>
            <div className="rounded-2xl bg-white/12 p-4 text-sm font-bold leading-6 backdrop-blur">
              Quản trị viên và nhân viên nội bộ sử dụng trang đăng nhập riêng tại <Link href="/admin/login" className="underline">/admin/login</Link>.
            </div>
          </div>

          <div className="p-5 md:p-8">
            <div className="mb-6">
              <p className="text-xs font-black uppercase tracking-wide text-[#4169e1]">Khách hàng mua hàng</p>
              <h2 className="mt-1 text-2xl font-black">{mode === "login" ? "Đăng nhập tài khoản" : "Tạo tài khoản mới"}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                {mode === "login" ? "Dùng cho khách hàng theo dõi đơn và thông tin mua hàng." : "Đăng ký nhanh để lưu địa chỉ và lịch sử đơn hàng."}
              </p>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button type="button" onClick={() => setMode("login")} className={`h-10 rounded-lg text-sm font-black transition ${mode === "login" ? "bg-white text-[#4169e1] shadow-sm" : "text-slate-500"}`}>
                Đăng nhập
              </button>
              <button type="button" onClick={() => setMode("register")} className={`h-10 rounded-lg text-sm font-black transition ${mode === "register" ? "bg-white text-[#4169e1] shadow-sm" : "text-slate-500"}`}>
                Đăng ký
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" ? (
                <>
                  <AuthField icon={<UserRound />} label="Họ tên" value={fullName} onChange={setFullName} autoComplete="name" required />
                  <AuthField icon={<Phone />} label="Số điện thoại" value={phone} onChange={setPhone} autoComplete="tel" />
                </>
              ) : null}
              <AuthField icon={<Mail />} label="Email" value={email} onChange={setEmail} type="email" autoComplete="email" required />
              <AuthField icon={<Lock />} label="Mật khẩu" value={password} onChange={setPassword} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required />

              {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</div> : null}

              <button type="submit" disabled={isLoading} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4169e1] text-sm font-black text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
                {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : null}
                {isLoading ? "Đang xử lý..." : mode === "login" ? "Đăng nhập mua hàng" : "Tạo tài khoản"}
              </button>
            </form>

            <Link href="/admin/login" className="mt-5 block text-center text-sm font-bold text-slate-500 transition hover:text-[#4169e1]">
              Bạn là nhân viên/quản trị viên?
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function AuthField({
  icon,
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  required = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      <span className="relative block">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        <input
          required={required}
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
