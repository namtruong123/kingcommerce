"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, Loader2, Mail, ShieldOff, SlidersHorizontal } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

const categories = [
  { value: "quote", label: "Báo giá nhanh", desc: "Bảng giá, VAT, tồn kho và hỗ trợ dự án." },
  { value: "promotion", label: "Khuyến mãi", desc: "Ưu đãi theo tuần và sản phẩm giá tốt." },
  { value: "newsletter", label: "Sản phẩm mới", desc: "Hub, cáp, phụ kiện và thiết bị mới về kho." },
];

export function NewsletterPreferenceCenter() {
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState(["quote", "promotion", "newsletter"]);
  const [frequency, setFrequency] = useState("weekly");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  function toggleCategory(value: string) {
    setSelected((current) => {
      if (current.includes(value)) {
        const next = current.filter((item) => item !== value);
        return next.length > 0 ? next : current;
      }
      return [...current, value];
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) {
      setStatus("error");
      setMessage("Vui lòng nhập email cần cập nhật.");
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
          source: "preference-center",
          preferences: [...selected, `frequency:${frequency}`].join(","),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Chưa cập nhật được tùy chọn.");
      setStatus("success");
      setMessage("Đã cập nhật tùy chọn nhận email.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Chưa cập nhật được tùy chọn.");
    }
  }

  return (
    <form onSubmit={save} className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.10)] md:p-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#4169e1]">Preference center</p>
          <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">Tùy chọn nhận email</h1>
          <p className="mt-3 max-w-2xl text-sm font-medium leading-7 text-slate-500">
            Chọn đúng nhóm thông tin anh/chị muốn nhận để email từ Huy Phát gọn, hữu ích và đúng nhu cầu hơn.
          </p>
        </div>
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-[#4169e1]">
          <SlidersHorizontal className="h-6 w-6" />
        </span>
      </div>

      <label className="relative mt-6 block">
        <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email cần quản lý"
          className="h-13 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-sm font-semibold outline-none transition focus:border-[#4169e1] focus:bg-white focus:ring-2 focus:ring-blue-100"
        />
      </label>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {categories.map((item) => {
          const active = selected.includes(item.value);
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => toggleCategory(item.value)}
              className={`rounded-2xl border p-4 text-left transition ${
                active ? "border-[#4169e1] bg-blue-50 shadow-lg shadow-blue-600/10" : "border-slate-200 bg-white hover:border-blue-200"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Bell className={`h-4 w-4 ${active ? "text-[#4169e1]" : "text-slate-400"}`} />
                {item.label}
              </div>
              <p className="mt-2 text-xs font-medium leading-5 text-slate-500">{item.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-6 rounded-2xl bg-slate-50 p-4">
        <p className="text-sm font-bold text-slate-950">Tần suất nhận</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[
            ["weekly", "Hàng tuần"],
            ["monthly", "Hàng tháng"],
            ["important", "Chỉ tin quan trọng"],
          ].map(([value, label]) => (
            <label key={value} className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700">
              <input type="radio" checked={frequency === value} onChange={() => setFrequency(value)} className="accent-[#4169e1]" />
              {label}
            </label>
          ))}
        </div>
      </div>

      {message ? (
        <p className={`mt-4 rounded-xl px-4 py-3 text-sm font-bold ${status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
          {message}
        </p>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button disabled={status === "loading"} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4169e1] text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-70">
          {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Lưu tùy chọn
        </button>
        <Link href="/newsletter/confirmation" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-5 text-sm font-bold text-slate-700 transition hover:border-red-200 hover:text-[#d70018]">
          <ShieldOff className="h-4 w-4" />
          Hủy đăng ký
        </Link>
      </div>
    </form>
  );
}
