"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, PackageCheck, RefreshCw, Truck } from "lucide-react";
import { useRouter } from "next/navigation";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { adminService, AdminOrder } from "@/services/admin.service";

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")} đ`;
const formatDate = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));

const statusLabels: Record<string, string> = {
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

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const stats = useMemo(
    () => ({
      pending: orders.filter((order) => isStatus(order.status, "0", "Pending")).length,
      confirmed: orders.filter((order) => isStatus(order.status, "1", "Confirmed")).length,
      shipping: orders.filter((order) => isStatus(order.status, "4", "Shipping")).length,
      revenue: orders.reduce((total, order) => total + order.totalAmount, 0),
    }),
    [orders]
  );

  const loadOrders = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getOrders();
      setOrders(data);
    } catch {
      setError("Không thể tải đơn hàng. Vui lòng kiểm tra đăng nhập admin hoặc backend.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 rounded-md border border-blue-100 bg-white/90 p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Quản lý bán hàng</p>
            <h1 className="mt-1 text-3xl font-black text-slate-950">Đơn hàng</h1>
            <p className="mt-2 text-sm font-semibold text-slate-500">
              Nhận đơn checkout từ website, xác nhận tồn kho và cập nhật trạng thái xử lý.
            </p>
          </div>
          <button
            onClick={loadOrders}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            Tải lại
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <StatCard icon={<Clock />} label="Chờ xác nhận" value={stats.pending.toString()} />
          <StatCard icon={<CheckCircle2 />} label="Đã xác nhận" value={stats.confirmed.toString()} />
          <StatCard icon={<Truck />} label="Đang giao" value={stats.shipping.toString()} />
          <StatCard icon={<PackageCheck />} label="Tổng giá trị" value={formatCurrency(stats.revenue)} />
        </div>

        {error ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</div> : null}

        <div className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[920px]">
            <thead>
              <tr className="border-b bg-slate-50 text-sm text-slate-700">
                <th className="px-4 py-3 text-left font-extrabold">Mã đơn</th>
                <th className="px-4 py-3 text-left font-extrabold">Khách hàng</th>
                <th className="px-4 py-3 text-left font-extrabold">Giá trị</th>
                <th className="px-4 py-3 text-left font-extrabold">Thanh toán</th>
                <th className="px-4 py-3 text-left font-extrabold">Trạng thái</th>
                <th className="px-4 py-3 text-left font-extrabold">Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm font-bold text-slate-500" colSpan={6}>
                    Đang tải đơn hàng...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-sm font-bold text-slate-500" colSpan={6}>
                    Chưa có đơn hàng.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => router.push(`/admin/orders/${order.id}`)}
                    className="cursor-pointer border-b transition hover:bg-blue-50/50"
                  >
                    <td className="px-4 py-3 font-black text-[#4169e1]">{order.orderCode}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{order.customerName || "Khách lẻ"}</p>
                      <p className="text-xs font-semibold text-slate-500">{order.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3 font-black text-[#d70018]">{formatCurrency(order.totalAmount)}</td>
                    <td className="px-4 py-3 text-sm font-bold text-slate-600">{paymentLabel(order.paymentStatus)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-500">{formatDate(order.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayoutComponent>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[#4169e1]">
        {React.cloneElement(icon as React.ReactElement<{ className?: string }>, { className: "h-5 w-5" })}
        <span className="text-sm font-bold text-slate-500">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-black text-slate-950">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: number | string }) {
  const key = String(status);
  const label = statusLabels[key] ?? key;
  const tone =
    key === "6" || status === "Cancelled"
      ? "bg-red-100 text-red-700"
      : key === "5" || status === "Completed"
        ? "bg-emerald-100 text-emerald-700"
        : "bg-blue-100 text-[#4169e1]";

  return <span className={`rounded-full px-2.5 py-1 text-xs font-black ${tone}`}>{label}</span>;
}

function paymentLabel(status: number | string) {
  const key = String(status);
  if (key === "1" || status === "Paid") return "Đã thanh toán";
  if (key === "2" || status === "Failed") return "Thất bại";
  if (key === "3" || status === "Cancelled") return "Đã hủy";
  if (key === "4" || status === "Refunded") return "Đã hoàn tiền";
  return "Chờ thanh toán";
}

function isStatus(status: number | string, numeric: string, text: string) {
  return String(status) === numeric || status === text;
}
