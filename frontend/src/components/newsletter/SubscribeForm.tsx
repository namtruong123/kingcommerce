"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Mail, Phone, ShieldCheck, Sparkles } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

const preferenceOptions = [
  { value: "quote", label: "Báo giá nhanh" },
  { value: "promotion", label: "Khuyến mãi" },
  { value: "newsletter", label: "Tin sản phẩm" },
];

export function NewsletterSubscribeForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [preferences, setPreferences] = useState(["quote", "promotion", "newsletter"]);
  const [consent, setConsent] = useState(true);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const selectedPreferences = useMemo(() => preferences.join(","), [preferences]);

  function togglePreference(value: string) {
    setPreferences((current) => {
      if (current.includes(value)) {
        const next = current.filter((item) => item !== value);
        return next.length > 0 ? next : current;
      }
      return [...current, value];
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) {
      setStatus("error");
      setMessage("Vui lòng nhập email để nhận báo giá.");
      return;
    }
    if (!consent) {
      setStatus("error");
      setMessage("Vui lòng xác nhận đồng ý nhận thông tin từ Huy Phát.");
      return;
    }

    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch(`${API_BASE_URL}/newsletter/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim(),
          source: compact ? "footer" : "newsletter-form",
          preferences: selectedPreferences,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Chưa đăng ký được thông tin.");

      setStatus("success");
      setMessage(data?.message || "Đã đăng ký nhận thông tin thành công.");
      setEmail("");
      setPhone("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Chưa đăng ký được thông tin.");
    }
  }

  return (
    <form
      onSubmit={submit}
      className={`overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-[0_18px_45px_rgba(65,105,225,0.10)] ${compact ? "p-3" : "p-5"}`}
    >
      <div className="rounded-2xl bg-[linear-gradient(135deg,#4169e1,#2442a8_58%,#ff9418)] p-4 text-white">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold uppercase tracking-wide">Nhận báo giá & ưu đãi</p>
            <p className="mt-1 text-xs font-medium leading-5 text-white/85">
              Cập nhật hàng mới, giá tốt, VAT và tư vấn đúng mã cho đại lý, dự án, doanh nghiệp.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-2">
        <label className="relative block">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email nhận báo giá"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm font-semibold outline-none transition focus:border-[#4169e1] focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <label className="relative block">
          <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Số điện thoại Zalo nếu cần"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm font-semibold outline-none transition focus:border-[#4169e1] focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {preferenceOptions.map((option) => {
          const active = preferences.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => togglePreference(option.value)}
              className={`h-8 rounded-full border px-3 text-xs font-bold transition ${
                active
                  ? "border-[#4169e1] bg-blue-50 text-[#4169e1]"
                  : "border-slate-200 bg-white text-slate-500 hover:border-blue-200"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <label className="mt-3 flex cursor-pointer gap-2 rounded-xl bg-slate-50 p-3 text-xs font-medium leading-5 text-slate-600">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4 accent-[#4169e1]" />
        <span>
          Tôi đồng ý nhận email/Zalo tư vấn từ Huy Phát Electronics và có thể hủy đăng ký bất cứ lúc nào.
          <Link href="/newsletter/preferences" className="ml-1 font-bold text-[#4169e1] hover:underline">
            Quản lý tùy chọn
          </Link>
        </span>
      </label>

      {message ? (
        <p className={`mt-3 rounded-xl px-3 py-2 text-xs font-bold ${status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
          {message}
        </p>
      ) : null}

      <button
        disabled={status === "loading"}
        className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4169e1] text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
        {status === "loading" ? "Đang gửi..." : "Đăng ký nhận thông tin"}
      </button>

      {status === "success" ? (
        <Link href="/newsletter/confirmation" className="mt-3 flex items-center justify-center gap-2 text-xs font-bold text-emerald-700 hover:underline">
          <CheckCircle2 className="h-4 w-4" />
          Xem trang xác nhận
        </Link>
      ) : null}
    </form>
  );
}
