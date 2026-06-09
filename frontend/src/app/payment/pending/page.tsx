"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Footer, Navbar } from "@/components/layout";
import { PaymentStatus } from "@/components/payments/PaymentStatus";
import { paymentService } from "@/services/payment.service";

export default function PaymentPendingPage() {
  return (
    <Suspense fallback={<PaymentPageShell />}>
      <PaymentPendingContent />
    </Suspense>
  );
}

function PaymentPendingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transactionId = searchParams.get("transactionId");
  const orderCode = searchParams.get("orderCode");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!transactionId) {
      setMessage("Khong tim thay ma giao dich. Neu ban da thanh toan, vui long tra cuu don hang hoac lien he ho tro.");
      return;
    }

    let stopped = false;
    let attempts = 0;

    const check = async () => {
      try {
        attempts += 1;
        const payment = await paymentService.checkPaymentStatus(transactionId);
        if (stopped) return;

        if (payment.status.toLowerCase() === "paid") {
          router.replace(`/payment/success?orderCode=${encodeURIComponent(payment.orderCode)}&transactionId=${payment.id}`);
          return;
        }

        if (payment.status.toLowerCase() === "failed") {
          router.replace(`/payment/failed?orderCode=${encodeURIComponent(payment.orderCode)}&transactionId=${payment.id}`);
          return;
        }

        setMessage("Dang doi ngan hang/cổng thanh toán xac nhan giao dich...");
        if (attempts < 12) {
          window.setTimeout(check, 3000);
        }
      } catch {
        if (!stopped) {
          setMessage("Chua the kiem tra giao dich. He thong se thu lai trong vai giay.");
          if (attempts < 12) window.setTimeout(check, 3000);
        }
      }
    };

    check();
    return () => {
      stopped = true;
    };
  }, [orderCode, router, transactionId]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 px-3 py-10">
        <PaymentStatus state="pending" orderCode={orderCode} message={message} />
      </main>
      <Footer />
    </div>
  );
}

function PaymentPageShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-3 py-10">
        <div className="rounded-md border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-600 shadow-sm">
          Dang tai thong tin thanh toan...
        </div>
      </main>
      <Footer />
    </div>
  );
}
