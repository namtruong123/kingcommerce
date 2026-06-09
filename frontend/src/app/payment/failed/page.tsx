"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Footer, Navbar } from "@/components/layout";
import { PaymentStatus } from "@/components/payments/PaymentStatus";

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<PaymentPageShell />}>
      <PaymentFailedContent />
    </Suspense>
  );
}

function PaymentFailedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("orderCode");

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 px-3 py-10">
        <PaymentStatus
          state="failed"
          orderCode={orderCode}
          onRetry={() => router.push(orderCode ? `/orders?code=${encodeURIComponent(orderCode)}` : "/checkout")}
        />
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
