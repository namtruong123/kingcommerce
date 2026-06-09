"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Clock, FileText, Home, Phone, Printer, ShieldCheck } from "lucide-react";
import apiClient from "@/lib/api";
import { AdminQuotation } from "@/services/admin.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";
const money = (value: number) => `${Math.round(Number(value || 0)).toLocaleString("vi-VN")}đ`;

const statusLabel: Record<string, string> = {
  draft: "Bản nháp",
  sent: "Đã gửi",
  viewed: "Đã xem",
  approved: "Đã duyệt",
  expired: "Hết hạn",
};

export default function PublicQuotationPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const [quote, setQuote] = useState<AdminQuotation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [error, setError] = useState("");

  const printUrl = useMemo(() => (quote ? `${API_BASE_URL}/quotations/${quote.publicToken}/print` : "#"), [quote]);

  const loadQuote = async () => {
    if (!token) return;
    setIsLoading(true);
    setError("");
    try {
      const response = await apiClient.get<AdminQuotation>(`/quotations/${token}`);
      setQuote(response.data);
    } catch (err) {
      console.error(err);
      setError("Không tìm thấy báo giá hoặc báo giá đã bị khóa.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQuote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const approveQuote = async () => {
    if (!quote) return;
    setIsApproving(true);
    setError("");
    try {
      const response = await apiClient.post<AdminQuotation>(`/quotations/${quote.publicToken}/approve`);
      setQuote(response.data);
    } catch (err) {
      console.error(err);
      setError("Chưa thể duyệt báo giá này. Vui lòng liên hệ Huy Phát để được hỗ trợ.");
    } finally {
      setIsApproving(false);
    }
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-5xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-bold text-slate-500">Đang tải báo giá...</p>
        </div>
      </main>
    );
  }

  if (!quote) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-5xl rounded-3xl border border-red-100 bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-semibold text-red-600">{error || "Báo giá không tồn tại."}</p>
          <Link href="/" className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#4169e1] px-5 text-sm font-bold text-white">
            <Home className="h-4 w-4" /> Về trang chủ
          </Link>
        </div>
      </main>
    );
  }

  const taxable = Math.max(0, Number(quote.subTotal || 0) - Number(quote.discountAmount || 0));

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-3 py-5 text-slate-950 md:px-6 md:py-10">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.12)]">
        <section className="border-b border-slate-200 bg-gradient-to-r from-white via-blue-50 to-orange-50 p-5 md:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <img src="/images/hp-electronics-logo-transparent.png" alt="Huy Phat Electronics" className="h-14 w-auto object-contain" />
              <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-slate-600">
                Báo giá được phát hành bởi Huy Phát Electronics. Giá và tồn kho được xác nhận khi khách duyệt hoặc liên hệ sale.
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm md:min-w-72">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#4169e1]">Báo giá</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">{quote.quoteCode}</h1>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge icon={<Clock className="h-3.5 w-3.5" />}>Hiệu lực đến {new Date(quote.validUntil).toLocaleDateString("vi-VN")}</Badge>
                <Badge icon={<ShieldCheck className="h-3.5 w-3.5" />}>{statusLabel[quote.status] || quote.status}</Badge>
              </div>
            </div>
          </div>
        </section>

        {error ? <div className="mx-5 mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 md:mx-8">{error}</div> : null}

        <section className="grid gap-5 p-5 md:grid-cols-[1fr_330px] md:p-8">
          <div className="space-y-5">
            <div className="grid gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
              <Info label="Khách hàng" value={quote.customerName} />
              <Info label="Công ty" value={quote.companyName || "Khách lẻ"} />
              <Info label="Điện thoại" value={quote.customerPhone || "Chưa cung cấp"} />
              <Info label="Email" value={quote.customerEmail || "Chưa cung cấp"} />
              <Info label="Địa chỉ giao hàng" value={quote.shippingAddress || "Sẽ xác nhận khi đặt hàng"} className="md:col-span-2" />
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                <h2 className="text-base font-semibold text-slate-950">Sản phẩm báo giá</h2>
              </div>
              <div className="hidden md:block">
                <table className="w-full text-sm">
                  <thead className="bg-white text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr><th className="p-3">Sản phẩm</th><th>SL</th><th>Đơn giá</th><th>Chiết khấu</th><th>Thành tiền</th></tr>
                  </thead>
                  <tbody>
                    {quote.items.map((item) => (
                      <tr key={item.id || `${item.productCode}-${item.productName}`} className="border-t border-slate-100">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            {item.thumbnail ? <img src={item.thumbnail} alt={item.productName} className="h-14 w-14 rounded-xl border border-slate-200 object-contain" /> : <div className="grid h-14 w-14 place-items-center rounded-xl bg-slate-100"><FileText className="h-5 w-5 text-slate-400" /></div>}
                            <div><b>{item.productName}</b><span className="block text-xs font-medium text-slate-500">{item.productCode}</span></div>
                          </div>
                        </td>
                        <td>{item.quantity}</td>
                        <td>{money(item.unitPrice)}</td>
                        <td>{money(item.discountAmount)}</td>
                        <td className="font-bold text-red-600">{money(item.lineTotal || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-3 p-3 md:hidden">
                {quote.items.map((item) => (
                  <div key={item.id || `${item.productCode}-${item.productName}`} className="rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="flex gap-3">
                      {item.thumbnail ? <img src={item.thumbnail} alt={item.productName} className="h-16 w-16 rounded-xl border border-slate-200 object-contain" /> : null}
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-semibold text-slate-950">{item.productName}</h3>
                        <p className="mt-1 text-xs font-medium text-slate-500">{item.productCode}</p>
                        <p className="mt-2 text-sm font-bold text-red-600">{money(item.lineTotal || 0)}</p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold text-slate-600">
                      <span>SL: {item.quantity}</span>
                      <span>Giá: {money(item.unitPrice)}</span>
                      <span>CK: {money(item.discountAmount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-sm font-semibold text-[#4169e1]">Tổng thanh toán</p>
              <p className="mt-2 text-3xl font-semibold text-red-600">{money(quote.totalAmount)}</p>
              <div className="mt-4 space-y-2 text-sm font-semibold text-slate-700">
                <Row label="Tạm tính" value={money(quote.subTotal)} />
                <Row label="Chiết khấu" value={`-${money(quote.discountAmount)}`} />
                <Row label={`VAT ${quote.vatPercent}%`} value={money(quote.vatAmount)} />
                <Row label="Phí vận chuyển" value={money(quote.shippingFee)} />
                <Row label="Sau chiết khấu" value={money(taxable)} />
              </div>
            </div>

            <div className="grid gap-2">
              <button onClick={approveQuote} disabled={isApproving || quote.status === "approved" || quote.status === "expired"} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#4169e1] px-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 disabled:bg-slate-300">
                <CheckCircle2 className="h-4 w-4" /> {quote.status === "approved" ? "Đã duyệt báo giá" : isApproving ? "Đang duyệt..." : "Duyệt báo giá"}
              </button>
              <a href={printUrl} target="_blank" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800">
                <Printer className="h-4 w-4" /> In hoặc tải PDF
              </a>
              <a href="tel:0866616878" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-4 text-sm font-bold text-[#ff9418]">
                <Phone className="h-4 w-4" /> Gọi Huy Phát
              </a>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4 text-sm font-medium leading-6 text-slate-600">
              <b className="text-slate-950">Ghi chú</b>
              <p className="mt-2 whitespace-pre-line">{quote.note || "Báo giá có thể thay đổi theo tồn kho và thời điểm xác nhận."}</p>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

function Badge({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm">{icon}{children}</span>;
}

function Info({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return <div className={className}><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-900">{value}</p></div>;
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3 border-t border-blue-100 pt-2"><span>{label}</span><span className="text-right">{value}</span></div>;
}
