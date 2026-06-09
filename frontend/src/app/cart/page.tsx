"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgePercent,
  CheckCircle2,
  CreditCard,
  Gift,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
} from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { useCart } from "@/hooks/useCart";
import { getCartItemKey } from "@/stores/cart.store";
import { getProductPageHref } from "@/lib/product-routes";

const FREE_SHIPPING_TARGET = 1_000_000;

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")}đ`;

export default function CartPage() {
  const router = useRouter();
  const { items, updateQuantity, removeItem, clearCart } = useCart();
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    items.map((item) => getCartItemKey(item.productId, item.variantId)),
  );

  React.useEffect(() => {
    setSelectedIds((current) => {
      const availableIds = items.map((item) => getCartItemKey(item.productId, item.variantId));
      const kept = current.filter((id) => availableIds.includes(id));
      const missing = availableIds.filter((id) => !kept.includes(id));
      return [...kept, ...missing];
    });
  }, [items]);

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.includes(getCartItemKey(item.productId, item.variantId))),
    [items, selectedIds],
  );

  const subtotal = selectedItems.reduce((total, item) => total + (item.product?.price ?? 0) * item.quantity, 0);
  const originalTotal = selectedItems.reduce(
    (total, item) => total + (item.product?.originalPrice ?? item.product?.price ?? 0) * item.quantity,
    0,
  );
  const saving = Math.max(originalTotal - subtotal, 0);
  const totalQuantity = selectedItems.reduce((total, item) => total + item.quantity, 0);
  const allSelected = items.length > 0 && selectedIds.length === items.length;
  const shippingProgress = Math.min((subtotal / FREE_SHIPPING_TARGET) * 100, 100);
  const shippingMissing = Math.max(FREE_SHIPPING_TARGET - subtotal, 0);

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : items.map((item) => getCartItemKey(item.productId, item.variantId)));
  };

  const removeSelected = () => {
    items
      .filter((item) => selectedIds.includes(getCartItemKey(item.productId, item.variantId)))
      .forEach((item) => removeItem(item.productId, item.variantId));
    setSelectedIds([]);
  };

  const goCheckout = () => {
    if (selectedItems.length === 0) return;
    localStorage.setItem("checkoutItems", JSON.stringify(selectedItems));
    router.push("/checkout");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 pb-28 lg:pb-14">
        <section className="border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
            <button
              type="button"
              onClick={() => router.back()}
              className="grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:-translate-x-0.5 hover:border-[#4169e1]/40 hover:text-[#4169e1]"
              aria-label="Quay lại"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#d70018]">Huy Phát Electronics</p>
              <h1 className="mt-1 text-xl font-bold tracking-normal text-slate-950 md:text-2xl">Giỏ hàng của bạn</h1>
            </div>

            <Link
              href="/san-pham"
              className="hidden h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-[#ff9418]/40 hover:text-[#ff9418] sm:inline-flex"
            >
              Mua thêm
            </Link>
            <span className="h-11 w-11 sm:hidden" />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-5 md:px-6 md:py-8">
          {items.length === 0 ? (
            <EmptyCart />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start">
              <div className="space-y-4">
                <div className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_18px_60px_rgba(15,23,42,0.07)]">
                  <div className="border-b border-slate-100 bg-[linear-gradient(135deg,#fff7f7,#ffffff_46%,#f7fbff)] p-4 md:p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                          <span className="grid h-9 w-9 place-items-center rounded-xl bg-red-50 text-[#d70018]">
                            <ShoppingCart className="h-4 w-4" />
                          </span>
                          {items.length} sản phẩm trong giỏ
                        </div>
                        <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
                          Chọn sản phẩm cần thanh toán. Huy Phát sẽ giữ hàng, kiểm tra tồn kho và xác nhận giá trước khi giao.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 shadow-sm">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={toggleAll}
                            className="h-4 w-4 accent-[#d70018]"
                          />
                          {allSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                        </label>
                        <button
                          type="button"
                          onClick={removeSelected}
                          disabled={selectedIds.length === 0}
                          className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 text-sm font-bold text-[#d70018] transition hover:bg-red-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300"
                        >
                          <Trash2 className="h-4 w-4" />
                          Xóa đã chọn
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {items.map((item) => {
                      const product = item.product;
                      const itemKey = getCartItemKey(item.productId, item.variantId);
                      const isSelected = selectedIds.includes(itemKey);
                      const price = product?.price ?? 0;
                      const originalPrice = product?.originalPrice;
                      const productHref = product ? getProductPageHref(product) : `/san-pham/${item.productId}`;

                      return (
                        <article key={itemKey} className="p-4 transition hover:bg-slate-50/70 md:p-5">
                          <div className="grid grid-cols-[22px_92px_minmax(0,1fr)] gap-3 md:grid-cols-[24px_128px_minmax(0,1fr)] md:gap-5">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() =>
                                setSelectedIds((current) =>
                                  current.includes(itemKey)
                                    ? current.filter((id) => id !== itemKey)
                                    : [...current, itemKey],
                                )
                              }
                              className="mt-10 h-4 w-4 accent-[#d70018]"
                            />

                            <Link
                              href={productHref}
                              className="relative h-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:h-32"
                            >
                              <Image
                                src={product?.image || product?.thumbnail || "/placeholder.png"}
                                alt={product?.name || "Sản phẩm"}
                                fill
                                sizes="(min-width:768px) 128px, 92px"
                                className="object-contain p-3 transition duration-300 hover:scale-105"
                              />
                            </Link>

                            <div className="min-w-0">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <Link
                                    href={productHref}
                                    className="line-clamp-2 text-sm font-bold leading-5 text-slate-950 transition hover:text-[#4169e1] md:text-base md:leading-6"
                                  >
                                    {product?.name || "Sản phẩm Huy Phát"}
                                  </Link>
                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {product?.brand ? (
                                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase text-[#4169e1]">
                                        {product.brand}
                                      </span>
                                    ) : null}
                                    {product?.productCode ? (
                                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-[#d70018]">
                                        {product.productCode}
                                      </span>
                                    ) : null}
                                    {item.variantId ? (
                                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                                        Phân loại
                                      </span>
                                    ) : null}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => removeItem(item.productId, item.variantId)}
                                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-[#d70018]"
                                  aria-label="Xóa sản phẩm"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                                <div>
                                  <p className="text-lg font-bold text-[#d70018] md:text-xl">{formatCurrency(price)}</p>
                                  {originalPrice && originalPrice > price ? (
                                    <div className="mt-1 flex flex-wrap items-center gap-2">
                                      <del className="text-sm font-semibold text-slate-400">{formatCurrency(originalPrice)}</del>
                                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                        Tiết kiệm {formatCurrency(originalPrice - price)}
                                      </span>
                                    </div>
                                  ) : null}
                                </div>

                                <div className="flex items-center justify-between gap-3 md:justify-end">
                                  <div className="flex h-10 overflow-hidden rounded-xl border border-slate-200 bg-white">
                                    <button
                                      type="button"
                                      onClick={() => updateQuantity(item.productId, item.quantity - 1, item.variantId)}
                                      className="grid w-10 place-items-center transition hover:bg-slate-50"
                                      aria-label="Giảm số lượng"
                                    >
                                      <Minus className="h-4 w-4" />
                                    </button>
                                    <span className="grid w-12 place-items-center border-x border-slate-200 text-sm font-bold">
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => updateQuantity(item.productId, item.quantity + 1, item.variantId)}
                                      className="grid w-10 place-items-center transition hover:bg-slate-50"
                                      aria-label="Tăng số lượng"
                                    >
                                      <Plus className="h-4 w-4" />
                                    </button>
                                  </div>
                                  <p className="text-right text-sm font-bold text-slate-900 md:min-w-28">
                                    {formatCurrency(price * item.quantity)}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                                {[
                                  [PackageCheck, "Có hàng"],
                                  [ShieldCheck, "Bảo hành rõ"],
                                  [Truck, "Giao nhanh"],
                                ].map(([Icon, label]) => {
                                  const BenefitIcon = Icon as typeof PackageCheck;
                                  return (
                                    <div key={label as string} className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">
                                      <BenefitIcon className="h-3.5 w-3.5 text-[#4169e1]" />
                                      {label as string}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-orange-100 bg-orange-50/80 p-4 md:p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#d70018]">
                    <Gift className="h-4 w-4" />
                    Quyền lợi đơn hàng
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-3">
                    {[
                      "Kiểm tra tương thích trước khi giao.",
                      "Báo giá nhanh cho đơn dự án.",
                      "Hỗ trợ VAT theo thông tin công ty.",
                    ].map((benefit) => (
                      <div key={benefit} className="flex gap-2 rounded-xl bg-white/80 p-3 text-xs font-bold leading-5 text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        {benefit}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={clearCart}
                  className="text-sm font-bold text-slate-500 transition hover:text-[#d70018]"
                >
                  Xóa toàn bộ giỏ hàng
                </button>
              </div>

              <aside className="lg:sticky lg:top-24">
                <div className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_18px_60px_rgba(15,23,42,0.09)]">
                  <div className="border-b border-slate-100 bg-slate-950 p-5 text-white">
                    <p className="text-lg font-bold">Tóm tắt đơn hàng</p>
                    <p className="mt-1 text-sm font-medium text-slate-300">
                      {selectedItems.length} sản phẩm đã chọn, tổng {totalQuantity} món.
                    </p>
                  </div>

                  <div className="space-y-4 p-5">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <Truck className="h-4 w-4 text-[#d70018]" />
                        {shippingMissing === 0 ? "Đã đạt ưu đãi giao hàng" : "Ưu đãi giao hàng"}
                      </div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div className="h-full rounded-full bg-[linear-gradient(90deg,#d70018,#ff9418)]" style={{ width: `${shippingProgress}%` }} />
                      </div>
                      <p className="mt-2 text-xs font-bold leading-5 text-slate-600">
                        {shippingMissing === 0
                          ? "Đơn hàng đủ điều kiện hỗ trợ giao hàng nhanh."
                          : `Mua thêm ${formatCurrency(shippingMissing)} để đạt mốc ưu đãi.`}
                      </p>
                    </div>

                    <div className="space-y-3 text-sm font-semibold text-slate-600">
                      <SummaryRow label="Tạm tính" value={formatCurrency(subtotal)} />
                      <SummaryRow label="Tiết kiệm" value={`-${formatCurrency(saving)}`} valueClass="text-emerald-600" />
                      <SummaryRow label="Vận chuyển" value="Tính khi thanh toán" />
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <div className="flex items-end justify-between gap-4">
                        <span className="text-sm font-bold text-slate-700">Tổng thanh toán</span>
                        <span className="text-2xl font-bold text-[#d70018]">{formatCurrency(subtotal)}</span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-500">Giá chưa bao gồm phí vận chuyển nếu có.</p>
                    </div>

                    <button
                      type="button"
                      onClick={goCheckout}
                      disabled={selectedItems.length === 0}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#d70018] text-sm font-bold text-white shadow-[0_18px_35px_rgba(215,0,24,0.25)] transition hover:bg-[#b80014] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CreditCard className="h-4 w-4" />
                      Thanh toán ({selectedItems.length})
                    </button>

                    <Link
                      href="/san-pham"
                      className="flex h-11 w-full items-center justify-center rounded-2xl border border-slate-200 text-sm font-bold text-slate-700 transition hover:border-[#4169e1]/30 hover:text-[#4169e1]"
                    >
                      Tiếp tục mua sắm
                    </Link>
                  </div>
                </div>

                <div className="mt-4 grid gap-3">
                  {[
                    [BadgePercent, "Ưu đãi tốt", "Giữ giá theo sản phẩm đã chọn trong giỏ."],
                    [RotateCcw, "Đổi trả rõ ràng", "Hỗ trợ kiểm tra và xử lý theo chính sách."],
                  ].map(([Icon, title, desc]) => {
                    const InfoIcon = Icon as typeof BadgePercent;
                    return (
                      <div key={title as string} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#4169e1]">
                          <InfoIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-950">{title as string}</p>
                          <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">{desc as string}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </aside>
            </div>
          )}
        </section>
      </main>

      {items.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-500">Tạm tính</p>
              <p className="truncate text-lg font-bold text-[#d70018]">{formatCurrency(subtotal)}</p>
            </div>
            <button
              type="button"
              onClick={goCheckout}
              disabled={selectedItems.length === 0}
              className="h-12 rounded-2xl bg-[#d70018] px-6 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Mua ngay ({selectedItems.length})
            </button>
          </div>
        </div>
      ) : null}
      <Footer />
    </div>
  );
}

function SummaryRow({ label, value, valueClass = "text-slate-950" }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span>{label}</span>
      <span className={`font-bold ${valueClass}`}>{value}</span>
    </div>
  );
}

function EmptyCart() {
  return (
    <div className="mx-auto max-w-5xl overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_22px_70px_rgba(15,23,42,0.08)]">
      <div className="h-1.5 bg-[linear-gradient(90deg,#d70018,#4169e1,#22c55e)]" />
      <div className="grid gap-8 px-6 py-10 md:grid-cols-[1fr_360px] md:items-center md:px-10 md:py-12">
        <div className="text-center md:text-left">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-[26px] bg-red-50 text-[#d70018] md:mx-0">
            <ShoppingBag className="h-10 w-10" />
          </div>
          <h2 className="mt-6 text-2xl font-bold tracking-normal text-slate-950 md:text-3xl">Giỏ hàng đang trống</h2>
          <p className="mt-3 max-w-xl text-sm font-medium leading-7 text-slate-500 md:text-base">
            Khám phá sản phẩm Huy Phát để giữ hàng, nhận báo giá nhanh và hoàn tất đơn mua dễ dàng hơn.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/san-pham"
              className="inline-flex h-12 items-center justify-center rounded-2xl bg-[#d70018] px-6 text-sm font-bold text-white shadow-[0_16px_35px_rgba(215,0,24,0.22)] transition hover:bg-[#b80014]"
            >
              Xem sản phẩm
            </Link>
            <Link
              href="/"
              className="inline-flex h-12 items-center justify-center rounded-2xl border border-slate-200 px-6 text-sm font-bold text-slate-700 transition hover:border-[#4169e1]/30 hover:text-[#4169e1]"
            >
              Về trang chủ
            </Link>
          </div>
        </div>

        <div className="grid gap-3">
          {[
            [PackageCheck, "Hàng có VAT", "Dễ báo giá cho đại lý, dự án và doanh nghiệp."],
            [Truck, "Giao nhanh", "Hỗ trợ kiểm tra tồn kho trước khi xác nhận."],
            [ShieldCheck, "Tư vấn đúng mã", "Chọn đúng cáp, hub, thiết bị mạng và phụ kiện."],
          ].map(([Icon, title, desc]) => {
            const EmptyIcon = Icon as typeof PackageCheck;
            return (
              <div key={title as string} className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#4169e1] shadow-sm">
                  <EmptyIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-950">{title as string}</p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">{desc as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
