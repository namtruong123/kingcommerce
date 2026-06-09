"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, Headphones, PackageSearch, RotateCcw } from "lucide-react";

type PaymentState = "success" | "failed" | "pending";

const stateConfig = {
  success: {
    icon: <CheckCircle2 className="h-16 w-16 text-emerald-600" />,
    title: "Thanh toán thành công",
    desc: "Đơn hàng đã được xác nhận tự động. Huy Phát sẽ liên hệ để hoàn tất giao hàng.",
    tone: "border-emerald-200 bg-emerald-50",
  },
  failed: {
    icon: <AlertTriangle className="h-16 w-16 text-[#d70018]" />,
    title: "Thanh toán chưa thành công",
    desc: "Giao dịch bị hủy hoặc chưa được xác nhận. Bạn có thể thử lại hoặc liên hệ hỗ trợ.",
    tone: "border-red-200 bg-red-50",
  },
  pending: {
    icon: <Clock3 className="h-16 w-16 text-[#4169e1]" />,
    title: "Đang chờ xác nhận thanh toán",
    desc: "Hệ thống đang kiểm tra trạng thái giao dịch. Vui lòng không đóng trang trong vài giây.",
    tone: "border-blue-200 bg-blue-50",
  },
};

export function PaymentStatus({
  state,
  orderCode,
  message,
  onRetry,
}: {
  state: PaymentState;
  orderCode?: string | null;
  message?: string | null;
  onRetry?: () => void;
}) {
  const config = stateConfig[state];

  return (
    <section className={`mx-auto w-full max-w-xl rounded-md border bg-white p-6 text-center shadow-lg ${config.tone}`}>
      <div className="flex justify-center">{config.icon}</div>
      <h1 className="mt-4 text-2xl font-black text-slate-950">{config.title}</h1>
      <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">{message || config.desc}</p>
      {orderCode ? (
        <p className="mt-4 rounded-md bg-white px-4 py-3 text-sm font-bold text-slate-700">
          Mã đơn hàng: <span className="font-black text-[#4169e1]">{orderCode}</span>
        </p>
      ) : null}

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {orderCode ? (
          <Link
            href={`/orders?code=${encodeURIComponent(orderCode)}`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white"
          >
            <PackageSearch className="h-4 w-4" />
            Theo dõi đơn
          </Link>
        ) : null}
        {state === "failed" && onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#d70018] px-4 text-sm font-extrabold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Thử lại
          </button>
        ) : null}
        <a
          href="tel:0989188768"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-extrabold text-slate-700"
        >
          <Headphones className="h-4 w-4" />
          Liên hệ hỗ trợ
        </a>
      </div>
    </section>
  );
}
