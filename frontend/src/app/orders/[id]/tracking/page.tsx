"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { TrackingDetails } from "@/components/tracking/TrackingDetails";
import { TrackingTimeline } from "@/components/tracking/TrackingTimeline";
import { trackingService } from "@/services/tracking.service";
import type { OrderTracking } from "@/types/order";

export default function OrderTrackingPage() {
  const params = useParams<{ id: string }>();
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTracking = async () => {
      try {
        setLoading(true);
        setError("");
        setTracking(await trackingService.getOrderTracking(params.id));
      } catch (err) {
        console.error("Failed to load tracking", err);
        setError("Không thể tải thông tin vận chuyển.");
      } finally {
        setLoading(false);
      }
    };

    if (params.id) void loadTracking();
  }, [params.id]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 pb-16">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-5">
            <Link href="/account/orders" className="inline-flex items-center gap-2 text-sm font-extrabold text-[#4169e1]">
              <ArrowLeft className="h-4 w-4" />
              Đơn hàng của tôi
            </Link>
            <h1 className="mt-3 text-2xl font-black">Theo dõi đơn hàng</h1>
          </div>
        </section>

        <section className="mx-auto mt-6 grid max-w-5xl gap-5 px-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          {loading ? (
            <div className="lg:col-span-2 rounded-md border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">Đang tải thông tin vận chuyển...</div>
          ) : error ? (
            <div className="lg:col-span-2 rounded-md border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600">{error}</div>
          ) : tracking ? (
            <>
              <TrackingDetails tracking={tracking} />
              <TrackingTimeline events={tracking.events} />
            </>
          ) : null}
        </section>
      </main>
      <Footer />
    </div>
  );
}
