"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, Building2, CalendarClock, CreditCard, FileText, Mail, MapPin, Package, Phone, RefreshCw, ShieldCheck, Trash2, User } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { adminService, AdminOrder } from "@/services/admin.service";

const orderStatusOptions = [
  { value: "Pending", label: "Chờ xác nhận" },
  { value: "Confirmed", label: "Đã xác nhận" },
  { value: "Paid", label: "Đã thanh toán" },
  { value: "Processing", label: "Đang xử lý" },
  { value: "Shipping", label: "Đang giao" },
  { value: "Completed", label: "Hoàn tất" },
  { value: "Cancelled", label: "Đã hủy" },
  { value: "Refunded", label: "Hoàn tiền" },
];

const paymentStatusOptions = [
  { value: "Pending", label: "Chờ thanh toán" },
  { value: "Paid", label: "Đã thanh toán" },
  { value: "Failed", label: "Thanh toán lỗi" },
  { value: "Cancelled", label: "Đã hủy" },
  { value: "Refunded", label: "Đã hoàn tiền" },
];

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

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = async () => {
    if (!params.id) return;

    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getOrder(params.id);
      setOrder(data);
    } catch {
      setError("Không thể tải chi tiết đơn hàng. Vui lòng kiểm tra đăng nhập admin hoặc backend.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [params.id]);

  const updateStatus = async (status: string) => {
    if (!order) return;

    setIsUpdating(true);
    setError(null);
    try {
      const updated = await adminService.updateOrderStatus(order.id, status);
      setOrder(updated);
    } catch (requestError: any) {
      const message = requestError?.response?.data?.message;
      setError(message ? `Lỗi: ${message}` : "Lỗi: Không thể cập nhật trạng thái. Hãy kiểm tra kết nối Backend.");
    } finally {
      setIsUpdating(false);
    }
  };

  const updatePaymentStatus = async (paymentStatus: string) => {
    if (!order) return;

    setIsUpdating(true);
    setError(null);
    try {
      const updated = await adminService.updateOrderPaymentStatus(order.id, paymentStatus);
      setOrder(updated);
    } catch (requestError: any) {
      const message = requestError?.response?.data?.message;
      setError(message ? `Lỗi: ${message}` : "Lỗi: Không thể cập nhật trạng thái thanh toán. Hãy kiểm tra kết nối Backend.");
    } finally {
      setIsUpdating(false);
    }
  };

  const deleteOrder = async () => {
    if (!order || !window.confirm(`Bạn chắc chắn muốn xóa đơn hàng ${order.orderCode}?`)) return;

    setIsUpdating(true);
    setError(null);
    try {
      await adminService.deleteOrder(order.id);
      router.push("/admin/orders");
    } catch {
      setError("Lỗi: Không thể xóa đơn hàng. Vui lòng kiểm tra backend hoặc quyền admin.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 rounded-md border border-blue-100 bg-white/90 p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <button
              onClick={() => router.push("/admin/orders")}
              className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Quay lại"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Chi tiết đơn hàng</p>
              <h1 className="mt-1 text-2xl font-black text-slate-950">{order?.orderCode ?? "Đang tải..."}</h1>
            </div>
          </div>
          <button
            onClick={loadOrder}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white disabled:opacity-60"
            disabled={isLoading || isUpdating}
          >
            <RefreshCw className="h-4 w-4" />
            Tải lại
          </button>
        </div>

        {error ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</div> : null}

        {isLoading ? (
          <div className="rounded-md border border-slate-200 bg-white p-10 text-center text-sm font-bold text-slate-500 shadow-sm">
            Đang tải chi tiết đơn hàng...
          </div>
        ) : order ? (
          <>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <AdminMetricCard icon={<Package />} label="Mã đơn" value={order.orderCode} />
              <AdminMetricCard icon={<CalendarClock />} label="Ngày đặt" value={formatDate(order.createdAt)} />
              <AdminMetricCard icon={<CreditCard />} label="Tổng tiền" value={formatCurrency(order.totalAmount)} highlight />
              <AdminMetricCard icon={<ShieldCheck />} label="Hóa đơn VAT" value={order.needInvoice ? "Khách yêu cầu xuất hóa đơn" : "Không yêu cầu"} warning={order.needInvoice} />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <section className="rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-black text-slate-950">THÔNG TIN CÁ NHÂN</h2>
                <div className="mt-4 space-y-3 text-sm font-semibold text-slate-800">
                  <InfoLine icon={<User />} label="Họ tên" value={order.customerName || "Khách lẻ"} danger />
                  <InfoLine icon={<Phone />} label="Số điện thoại" value={order.customerPhone || "Không có"} danger />
                  <InfoLine icon={<Mail />} label="Email" value={order.customerEmail || "Không có"} />
                  <InfoLine icon={<MapPin />} label="Địa chỉ" value={order.shippingAddress || "Không có"} danger />
                  <InfoLine icon={<Building2 />} label="Công ty" value={order.companyName || "Không có"} />
                  <InfoLine icon={<FileText />} label="Ghi chú" value={order.customerNote || "Không có ghi chú"} danger={!order.customerNote} />
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span>Xuất hóa đơn:</span>
                    <span className={`rounded-md px-3 py-2 text-sm font-black text-white ${order.needInvoice ? "bg-emerald-500" : "bg-slate-400"}`}>
                      {order.needInvoice ? "Có" : "Không"}
                    </span>
                    {order.needInvoice ? (
                      <span className="rounded-md bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-600">
                        {order.taxCode ? `MST: ${order.taxCode}` : "Đã yêu cầu xuất hóa đơn"}
                      </span>
                    ) : null}
                  </div>
                  {order.needInvoice ? (
                    <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm">
                      <p className="font-black text-amber-800">Thông tin xuất hóa đơn cần kiểm tra</p>
                      <div className="mt-3 grid gap-2 text-slate-800 sm:grid-cols-2">
                        <InfoLine label="Tên công ty" value={order.companyName || "Chưa có"} danger={!order.companyName} />
                        <InfoLine label="Mã số thuế" value={order.taxCode || "Chưa có"} danger={!order.taxCode} />
                        <InfoLine label="Địa chỉ hóa đơn" value={order.invoiceAddress || "Chưa có"} danger={!order.invoiceAddress} />
                        <InfoLine label="Email nhận hóa đơn" value={order.invoiceEmail || order.customerEmail || "Chưa có"} />
                      </div>
                      <p className="mt-3 text-xs font-bold text-amber-700">Khách đã chọn xuất hóa đơn ở bước thanh toán và phải đồng ý điều khoản/chính sách trước khi đặt hàng.</p>
                    </div>
                  ) : null}
                </div>
              </section>

              <section className="rounded-md border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-black text-slate-950">THÔNG TIN ĐƠN HÀNG</h2>
                <div className="mt-4 space-y-4 text-sm font-semibold text-slate-800">
                  <InfoLine icon={<Package />} label="Đơn hàng" value={order.orderCode} danger />
                  <InfoLine label="Ngày đặt" value={formatDate(order.createdAt)} danger />
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Tình trạng:</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Thanh toán:</span>
                    <PaymentBadge status={order.paymentStatus} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Vận chuyển:</span>
                    <span className="rounded-md bg-cyan-400 px-3 py-2 text-sm font-black text-white">
                      {deliveryLabel(order.paymentMethod, order.shippingMethod)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-black text-slate-900">Trạng thái đơn hàng</span>
                    <select
                      value={statusValue(order.status)}
                      disabled={isUpdating}
                      onChange={(event) => updateStatus(event.target.value)}
                      className="mt-2 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-extrabold outline-none focus:border-[#4169e1]"
                    >
                      {orderStatusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-sm font-black text-slate-900">Trạng thái thanh toán</span>
                    <select
                      value={paymentStatusValue(order.paymentStatus)}
                      disabled={isUpdating}
                      onChange={(event) => updatePaymentStatus(event.target.value)}
                      className="mt-2 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-extrabold outline-none focus:border-[#4169e1]"
                    >
                      {paymentStatusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>
            </div>

            <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px]">
                  <thead>
                    <tr className="border-b text-sm text-slate-900">
                      <th className="px-3 py-4 text-left font-extrabold">Tên sản phẩm</th>
                      <th className="px-3 py-4 text-center font-extrabold">Số lượng</th>
                      <th className="px-3 py-4 text-right font-extrabold">Đơn giá</th>
                      <th className="px-3 py-4 text-right font-extrabold">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100">
                        <td className="px-3 py-4">
                          <div className="flex items-center gap-4">
                            <img
                              src={productImageUrl(item.productThumbnail)}
                              alt={cleanRepeatedName(item.productName)}
                              className="h-16 w-16 rounded-md border border-slate-200 object-cover"
                            />
                            <div>
                              <p className="font-bold text-slate-950">{cleanRepeatedName(item.productName)}</p>
                              {item.productVariantName ? (
                                <p className="mt-1 text-xs font-semibold text-slate-500">Phân loại: {cleanRepeatedName(item.productVariantName)}</p>
                              ) : null}
                              <p className="mt-1 text-xs font-semibold text-red-600">Mã sản phẩm: {item.productCode || item.productId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-4 text-center font-bold text-slate-900">{item.quantity}</td>
                        <td className="px-3 py-4 text-right font-black text-slate-950">{formatCurrency(item.price)}</td>
                        <td className="px-3 py-4 text-right font-black text-[#d70018]">{formatCurrency(item.totalPrice || item.price * item.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 rounded-md border border-slate-200 p-6">
                <div className="ml-auto max-w-xl space-y-5 text-sm">
                  <SummaryRow label="Giá gốc" value={formatCurrency(order.subTotal + order.discountAmount)} danger />
                  <SummaryRow label="Tiết kiệm" value={formatCurrency(order.discountAmount)} success />
                  <SummaryRow label="Tạm tính" value={formatCurrency(order.subTotal)} success />
                  <SummaryRow label="Phí ship" value={formatCurrency(order.shippingFee)} />
                  <SummaryRow label="Voucher giảm giá:" value={`- ${formatCurrency(order.discountAmount)}`} danger />
                  <div className="border-t border-slate-200 pt-4">
                    <SummaryRow label="Tổng cộng:" value={formatCurrency(order.totalAmount)} danger strong />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  onClick={() => updateStatus("Cancelled")}
                  disabled={isUpdating}
                  className="rounded-md border border-red-200 px-4 py-2 text-sm font-extrabold text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  Hủy đơn
                </button>
                <button
                  onClick={deleteOrder}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-2 rounded-md border border-red-400 bg-red-50 px-4 py-2 text-sm font-extrabold text-red-700 hover:bg-red-100 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Xóa đơn hàng
                </button>
              </div>
            </section>
          </>
        ) : (
          <div className="rounded-md border border-slate-200 bg-white p-10 text-center text-sm font-bold text-slate-500 shadow-sm">
            Không tìm thấy đơn hàng.
          </div>
        )}
      </div>
    </AdminLayoutComponent>
  );
}

function InfoLine({
  icon,
  label,
  value,
  danger,
}: {
  icon?: ReactNode;
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <p className="flex flex-wrap items-center gap-1.5">
      {icon ? <span className="text-slate-500">{icon}</span> : null}
      <span>{label}:</span>
      <span className={danger ? "font-black text-red-600" : "font-bold text-slate-700"}>{value}</span>
    </p>
  );
}

function AdminMetricCard({
  icon,
  label,
  value,
  highlight,
  warning,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
  warning?: boolean;
}) {
  const tone = warning
    ? "border-amber-200 bg-amber-50 text-amber-700"
    : highlight
      ? "border-red-100 bg-red-50 text-[#d70018]"
      : "border-slate-200 bg-white text-slate-950";

  return (
    <div className={`rounded-md border p-4 shadow-sm ${tone}`}>
      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide opacity-80">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-base font-black leading-6">{value}</p>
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
        : "bg-pink-400 text-white";

  return <span className={`rounded-md px-3 py-2 text-sm font-black ${tone}`}>{label}</span>;
}

function PaymentBadge({ status }: { status: number | string }) {
  return <span className="rounded-md bg-cyan-400 px-3 py-2 text-sm font-black text-white">{paymentLabel(status)}</span>;
}

function SummaryRow({
  label,
  value,
  danger,
  success,
  strong,
}: {
  label: string;
  value: string;
  danger?: boolean;
  success?: boolean;
  strong?: boolean;
}) {
  const color = danger ? "text-red-600" : success ? "text-emerald-600" : "text-slate-950";

  return (
    <div className="flex items-center justify-between gap-6">
      <span className={strong ? "font-black text-slate-950" : "font-semibold text-slate-800"}>{label}</span>
      <span className={`${strong ? "text-lg" : ""} font-black ${color}`}>{value}</span>
    </div>
  );
}

function formatCurrency(value: number) {
  return `${value.toLocaleString("vi-VN")} đ`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function statusValue(status: number | string) {
  const values = ["Pending", "Confirmed", "Paid", "Processing", "Shipping", "Completed", "Cancelled", "Refunded"];
  const key = String(status);
  return values[Number(key)] ?? key;
}

function paymentStatusValue(status: number | string) {
  const values = ["Pending", "Paid", "Failed", "Cancelled", "Refunded"];
  const key = String(status);
  return values[Number(key)] ?? key;
}

function paymentLabel(status: number | string) {
  const key = String(status);
  if (key === "1" || status === "Paid") return "Đã thanh toán";
  if (key === "2" || status === "Failed") return "Thanh toán lỗi";
  if (key === "3" || status === "Cancelled") return "Đã hủy";
  if (key === "4" || status === "Refunded") return "Đã hoàn tiền";
  return "Chờ thanh toán";
}

function deliveryLabel(paymentMethod: string, shippingMethod: string) {
  const paymentLabels: Record<string, string> = {
    cod: "Thanh toán khi nhận hàng",
    bank: "Thanh toán Ngân hàng",
    online: "Thanh toán online",
  };
  const shippingLabels: Record<string, string> = {
    pickup: "Nhận tại cửa hàng",
    inner_city: "giao hàng tiêu chuẩn 5 - 7 ngày",
    nationwide: "GIAO NHANH 3 - 5 ngày",
  };

  const payment = paymentLabels[paymentMethod] ?? paymentMethod;
  const shipping = shippingLabels[shippingMethod] ?? shippingMethod;
  return [payment, shipping].filter(Boolean).join(" và ") || "Chưa có thông tin";
}

function productImageUrl(value: string) {
  if (!value) return "/brand-logo.png";
  if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("data:")) return value;
  return value.startsWith("/") ? value : `/${value}`;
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
