"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, PackageSearch, ShoppingBag } from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { PaymentStatus } from "@/components/payments/PaymentStatus";

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentPageShell />}>
      <PaymentSuccessContent />
    </Suspense>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("orderCode");

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 px-3 py-10">
        <PaymentStatus state="success" orderCode={orderCode} />

        <section className="mx-auto mt-5 w-full max-w-xl rounded-md border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-slate-950">Hoan tat don hang</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
            Giao dich da duoc xac nhan. Don hang se duoc chuyen sang trang thai da xac nhan de nhan vien Huy Phat xu ly ton kho va giao hang.
          </p>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {orderCode ? (
              <Link
                href={`/orders?code=${encodeURIComponent(orderCode)}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white"
              >
                <PackageSearch className="h-4 w-4" />
                Theo doi
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-extrabold text-slate-700"
            >
              <Download className="h-4 w-4" />
              In hoa don
            </button>
            <Link
              href="/san-pham"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-extrabold text-slate-700"
            >
              <ShoppingBag className="h-4 w-4" />
              Mua tiep
            </Link>
          </div>
        </section>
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
