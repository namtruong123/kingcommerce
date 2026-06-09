"use client";

import React, { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCopy,
  CreditCard,
  MapPin,
  PackageCheck,
  PackageSearch,
  Phone,
  ReceiptText,
  Search,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { checkoutService, CheckoutOrderResponse } from "@/services/checkout.service";

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")} đ`;
const formatDate = (value?: string) =>
  value ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "";

const orderStatusLabels: Record<string, string> = {
  "0": "Chờ xác nhận",
  "1": "Đã xác nhận",
  "2": "Đã thanh toán",
  "3": "Đang xử lý",
  "4": "Đang giao",
  "5": "Hoàn tất",
  "6": "Đã hủy",
  "7": "Hoàn tiền",
  Pending: "Chờ xác nhận",
  Confirmed: "Đã xác nhận",
  Paid: "Đã thanh toán",
  Processing: "Đang xử lý",
  Shipping: "Đang giao",
  Completed: "Hoàn tất",
  Cancelled: "Đã hủy",
  Refunded: "Hoàn tiền",
};

const paymentStatusLabels: Record<string, string> = {
  "0": "Chờ thanh toán",
  "1": "Đã thanh toán",
  "2": "Thanh toán lỗi",
  "3": "Đã hủy",
  "4": "Đã hoàn tiền",
  Pending: "Chờ thanh toán",
  Paid: "Đã thanh toán",
  Failed: "Thanh toán lỗi",
  Cancelled: "Đã hủy",
  Refunded: "Đã hoàn tiền",
};

const statusSteps = [
  { keys: ["0", "Pending"], label: "Tiếp nhận" },
  { keys: ["1", "Confirmed"], label: "Xác nhận" },
  { keys: ["3", "Processing", "2", "Paid"], label: "Xử lý" },
  { keys: ["4", "Shipping"], label: "Đang giao" },
  { keys: ["5", "Completed"], label: "Hoàn tất" },
];

export default function OrdersLookupPage() {
  return (
    <Suspense fallback={<OrdersShell />}>
      <OrdersLookupContent />
    </Suspense>
  );
}

function OrdersLookupContent() {
  const searchParams = useSearchParams();
  const [orderCode, setOrderCode] = useState(searchParams.get("code") ?? "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<CheckoutOrderResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const code = searchParams.get("code");
    if (code) setOrderCode(code);
  }, [searchParams]);

  const lookupOrder = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!orderCode.trim()) {
      setError("Vui lòng nhập mã đơn hàng.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setOrder(null);
    try {
      const result = await checkoutService.getOrderByCode(orderCode);
      if (phone.trim() && result.customerPhone && normalizePhone(result.customerPhone) !== normalizePhone(phone)) {
        setError("Số điện thoại không khớp với mã đơn hàng.");
        return;
      }
      setOrder(result);
    } catch {
      setError("Không tìm thấy đơn hàng. Vui lòng kiểm tra lại mã đơn.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyOrderCode = async () => {
    if (!order?.orderCode) return;
    try {
      await navigator.clipboard.writeText(order.orderCode);
      setError("Đã sao chép mã đơn hàng.");
    } catch {
      setError("Chưa sao chép được mã đơn hàng.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 pb-14">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 md:px-6">
            <Link
              href="/"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              aria-label="Về trang chủ"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="text-center">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#d70018]">Huy Phát Electronics</p>
              <h1 className="mt-1 text-lg font-semibold text-slate-950 md:text-xl">Tra cứu đơn hàng</h1>
            </div>
            <span className="h-11 w-11" />
          </div>
        </section>

        <section className="border-b border-slate-200 bg-[linear-gradient(135deg,#0f172a_0%,#1d4ed8_58%,#d70018_100%)] text-white">
          <div className="mx-auto grid max-w-7xl gap-5 px-4 py-8 md:px-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-white/72">Order Lookup</p>
              <h2 className="mt-2 max-w-2xl text-2xl font-semibold leading-tight md:text-3xl">
                Theo dõi trạng thái đơn hàng nhanh chóng.
              </h2>
              <p className="mt-3 max-w-2xl text-sm font-medium leading-6 text-white/78 md:text-base">
                Nhập mã đơn để xem tiến trình xử lý, thông tin giao hàng, sản phẩm đã mua và tổng thanh toán.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
              <span className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/20 bg-white/12 px-3 py-2 backdrop-blur-sm">Tra nhanh</span>
              <span className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/20 bg-white/12 px-3 py-2 backdrop-blur-sm">Bảo mật SĐT</span>
              <span className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/20 bg-white/12 px-3 py-2 backdrop-blur-sm">Theo dõi giao</span>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:px-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <form onSubmit={lookupOrder} className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_14px_45px_rgba(15,23,42,0.06)] lg:sticky lg:top-24">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#4169e1]">
                <PackageSearch className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-950">Thông tin tra cứu</h2>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Mã đơn là bắt buộc, số điện thoại giúp đối chiếu.</p>
              </div>
            </div>

            <label className="mt-5 block">
              <span className="text-sm font-semibold text-slate-800">Mã đơn hàng</span>
              <input
                value={orderCode}
                onChange={(event) => setOrderCode(event.target.value)}
                placeholder="VD: ORD-202605..."
                className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
              />
            </label>
            <label className="mt-4 block">
              <span className="text-sm font-semibold text-slate-800">Số điện thoại</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Tùy chọn để đối chiếu đơn hàng"
                className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
              />
            </label>

            {error ? (
              <p className={`mt-3 rounded-xl border px-3 py-2 text-sm font-semibold ${error.startsWith("Đã") ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
                {error}
              </p>
            ) : null}

            <button
              disabled={isLoading}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4169e1] text-sm font-semibold text-white shadow-[0_14px_30px_rgba(65,105,225,0.22)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              <Search className="h-4 w-4" />
              {isLoading ? "Đang tra cứu..." : "Tra cứu đơn"}
            </button>

            <div className="mt-5 grid gap-3">
              {[
                [ReceiptText, "Mã đơn nằm trong thông báo sau khi đặt hàng."],
                [ShieldCheck, "Số điện thoại chỉ dùng để đối chiếu đơn."],
                [Truck, "Trạng thái giao hàng được cập nhật khi có vận đơn."],
              ].map(([Icon, text]) => {
                const TipIcon = Icon as typeof ReceiptText;
                return (
                  <div key={text as string} className="flex gap-2 rounded-xl bg-slate-50 p-3 text-xs font-medium leading-5 text-slate-600">
                    <TipIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#4169e1]" />
                    {text as string}
                  </div>
                );
              })}
            </div>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_14px_45px_rgba(15,23,42,0.06)] md:p-6">
            {order ? (
              <OrderResult order={order} onCopyCode={copyOrderCode} />
            ) : (
              <EmptyLookupState />
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function EmptyLookupState() {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
        <PackageSearch className="h-10 w-10" />
      </div>
      <p className="mt-5 text-lg font-semibold text-slate-950">Nhập mã đơn để xem trạng thái</p>
      <p className="mt-2 max-w-md text-sm font-medium leading-7 text-slate-500">
        Bạn có thể tìm mã đơn trong popup sau khi đặt hàng, email, tin nhắn xác nhận hoặc phần chat tư vấn.
      </p>
      <div className="mt-6 grid w-full max-w-xl gap-3 sm:grid-cols-3">
        {[
          [PackageCheck, "Tiến trình xử lý"],
          [Truck, "Thông tin giao hàng"],
          [CreditCard, "Tổng thanh toán"],
        ].map(([Icon, label]) => {
          const StateIcon = Icon as typeof PackageCheck;
          return (
            <div key={label as string} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <StateIcon className="mx-auto h-5 w-5 text-[#4169e1]" />
              <p className="mt-2 text-xs font-semibold text-slate-600">{label as string}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderResult({ order, onCopyCode }: { order: CheckoutOrderResponse; onCopyCode: () => void }) {
  const items = order.items ?? [];
  const statusKey = String(order.status);
  const statusLabel = orderStatusLabels[statusKey] ?? statusKey;
  const paymentLabel = paymentStatusLabels[String(order.paymentStatus)] ?? String(order.paymentStatus);
  const stepIndex = getOrderStepIndex(statusKey);

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-blue-100 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_55%,#fff1f2_100%)] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Mã đơn hàng</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold text-[#4169e1]">{order.orderCode}</h2>
              <button
                type="button"
                onClick={onCopyCode}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-blue-100 bg-white px-2 text-xs font-semibold text-[#4169e1] transition hover:bg-blue-50"
              >
                <ClipboardCopy className="h-3.5 w-3.5" />
                Sao chép
              </button>
            </div>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CalendarClock className="h-4 w-4" />
              {formatDate(order.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill label={statusLabel} />
            <StatusPill label={paymentLabel} muted />
          </div>
        </div>

        <OrderProgress activeIndex={stepIndex} />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <InfoCard icon={<User className="h-4 w-4" />} label="Khách hàng" value={order.customerName || "Khách lẻ"} />
        <InfoCard icon={<Phone className="h-4 w-4" />} label="Điện thoại" value={order.customerPhone || "Đang cập nhật"} />
        <InfoCard icon={<MapPin className="h-4 w-4" />} label="Giao hàng" value={order.shippingAddress || "Đang cập nhật"} />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-950">Sản phẩm đã mua</h3>
            <p className="text-xs font-medium text-slate-500">{items.length} sản phẩm trong đơn hàng</p>
          </div>
          <span className="w-fit rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
            Tổng {formatCurrency(order.totalAmount)}
          </span>
        </div>

        <div className="divide-y divide-slate-100 px-4">
          {items.map((item) => {
            const itemName = cleanRepeatedName(item.productName);
            const lineTotal = (item.totalPrice ?? item.price * item.quantity) || 0;

            return (
              <div key={item.id} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-4 sm:grid-cols-[72px_minmax(0,1fr)_130px]">
                <div className="relative h-[72px] overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <Image src={item.productThumbnail || "/placeholder.png"} alt={itemName} fill sizes="72px" className="object-contain p-1.5" />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold leading-5 text-slate-950">{itemName}</p>
                  {item.productCode ? <p className="mt-1 text-xs font-medium text-slate-500">Mã: {item.productCode}</p> : null}
                  {item.productVariantName ? (
                    <p className="mt-1 text-xs font-medium text-slate-500">Phân loại: {cleanRepeatedName(String(item.productVariantName))}</p>
                  ) : null}
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {item.quantity} x {formatCurrency(item.price)}
                  </p>
                </div>
                <p className="col-span-2 text-right text-sm font-semibold text-[#d70018] sm:col-span-1">{formatCurrency(lineTotal)}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium leading-6 text-slate-700">
          <div className="flex items-start gap-2">
            <Truck className="mt-1 h-4 w-4 shrink-0 text-[#4169e1]" />
            <p>Huy Phát sẽ cập nhật trạng thái sau khi nhân viên xác nhận tồn kho, giá và phương án giao hàng.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <CreditCard className="h-4 w-4 text-[#4169e1]" />
            <h3 className="text-sm font-semibold text-slate-950">Tổng thanh toán</h3>
          </div>
          <div className="mt-4 space-y-2">
            <SummaryRow label="Tạm tính" value={formatCurrency(order.subTotal ?? 0)} />
            <SummaryRow label="Giảm giá" value={`- ${formatCurrency(order.discountAmount ?? 0)}`} />
            <SummaryRow label="Vận chuyển" value={formatCurrency(order.shippingFee ?? 0)} />
            <SummaryRow label="Tổng cộng" value={formatCurrency(order.totalAmount)} strong />
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderProgress({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="mt-6 grid gap-2 sm:grid-cols-5">
      {statusSteps.map((step, index) => {
        const active = index <= activeIndex;
        return (
          <div key={step.label} className="flex items-center gap-2 sm:block">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${active ? "border-[#4169e1] bg-[#4169e1] text-white" : "border-slate-200 bg-white text-slate-400"}`}>
              {active ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
            </div>
            <p className={`text-xs font-semibold sm:mt-2 ${active ? "text-slate-950" : "text-slate-400"}`}>{step.label}</p>
          </div>
        );
      })}
    </div>
  );
}

function InfoCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[#4169e1]">
        {icon}
        <span className="text-xs font-semibold text-slate-500">{label}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-semibold leading-5 text-slate-950">{value}</p>
    </div>
  );
}

function cleanRepeatedName(value?: string | null) {
  const name = (value || "Sản phẩm Huy Phát").replace(/\s+/g, " ").trim();
  if (!name) return "Sản phẩm Huy Phát";

  for (const separator of [" - ", " | ", " / "]) {
    const parts = name.split(separator).map((part) => part.trim()).filter(Boolean);
    if (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) return parts[0];
  }

  if (name.length % 2 === 0) {
    const half = name.length / 2;
    const first = name.slice(0, half).trim();
    const second = name.slice(half).trim();
    if (first && first.toLowerCase() === second.toLowerCase()) return first;
  }

  return name;
}

function StatusPill({ label, muted }: { label: string; muted?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${muted ? "bg-slate-100 text-slate-700" : "bg-blue-100 text-[#4169e1]"}`}>
      <ReceiptText className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="font-medium text-slate-600">{label}</span>
      <span className={strong ? "text-lg font-semibold text-[#d70018]" : "font-medium text-slate-900"}>{value}</span>
    </div>
  );
}

function OrdersShell() {
  return <div className="min-h-screen bg-[#f5f7fb]" />;
}

function normalizePhone(value: string) {
  return value.replace(/\D/g, "");
}

function getOrderStepIndex(status: string) {
  const index = statusSteps.findIndex((step) => step.keys.includes(status));
  return index >= 0 ? index : 0;
}
