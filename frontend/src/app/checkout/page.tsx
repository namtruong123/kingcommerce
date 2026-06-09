"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, CreditCard, Info, MapPin, PackageCheck, QrCode, ShieldCheck, Smartphone, Truck } from "lucide-react";
import { Footer, Navbar } from "@/components/layout";
import { useCart } from "@/hooks/useCart";
import { getCartItemKey, type CartItem } from "@/stores/cart.store";
import { checkoutService } from "@/services/checkout.service";
import { paymentService } from "@/services/payment.service";
import { clearCheckoutItems, getCheckoutContext, getCheckoutItemsFromStorage } from "@/lib/checkout-selection";
import {
  getCartItemCode,
  getCartItemImage,
  getCartItemOriginalPrice,
  getCartItemUnitPrice,
} from "@/lib/product-normalization";
import { getProvincesWithDetail } from "vn-provinces-wards";

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")} đ`;

const currencySuffix = "đ";
const PAYMENT_HOLD_MINUTES = 15;
const bankQrPayload = "BANK_TRANSFER HUY PHAT ELECTRONICS";
const momoQrPayload = "MOMO_TRANSFER HUY PHAT ELECTRONICS";
const bankQrSrc = process.env.NEXT_PUBLIC_BANK_QR_URL || `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(bankQrPayload)}`;
const momoQrSrc = process.env.NEXT_PUBLIC_MOMO_QR_URL || `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(momoQrPayload)}`;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const checkoutDraftKey = "checkoutDraft";

type AddressWard = {
  code: string;
  name: string;
  full_name?: string;
  province_code: string;
  province_name: string;
};

type AddressProvince = {
  code: string;
  name: string;
  wards: Record<string, AddressWard>;
};

const MUNICIPALITY_NAMES = new Set(["Hà Nội", "Hải Phòng", "Huế", "Đà Nẵng", "Hồ Chí Minh", "Cần Thơ"]);
const VIETNAM_ADDRESS_TREE = getProvincesWithDetail() as AddressProvince[];

const formatProvinceName = (province: AddressProvince) =>
  `${MUNICIPALITY_NAMES.has(province.name) ? "Thành phố" : "Tỉnh"} ${province.name}`;

type CheckoutForm = {
  lastName: string;
  firstName: string;
  company: string;
  phone: string;
  email: string;
  country: string;
  province: string;
  district: string;
  ward: string;
  address: string;
  addressNote: string;
  shippingMethod: "pickup" | "inner_city" | "nationwide";
  paymentMethod: "cod" | "bank" | "online";
  transferMethod: "bank" | "momo";
  needInvoice: boolean;
  invoiceCompanyName: string;
  taxCode: string;
  invoiceAddress: string;
  invoiceEmail: string;
  agreeInvoicePolicy: boolean;
  note: string;
};

const defaultForm: CheckoutForm = {
  lastName: "",
  firstName: "",
  company: "",
  phone: "",
  email: "",
  country: "Việt Nam",
  province: "",
  district: "",
  ward: "",
  address: "",
  addressNote: "",
  shippingMethod: "inner_city",
  paymentMethod: "cod",
  transferMethod: "bank",
  needInvoice: false,
  invoiceCompanyName: "",
  taxCode: "",
  invoiceAddress: "",
  invoiceEmail: "",
  agreeInvoicePolicy: false,
  note: "",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items: cartItems, removeItem } = useCart();
  const [form, setForm] = useState<CheckoutForm>(defaultForm);
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<string | null>(null);
  const [voucherDiscountAmount, setVoucherDiscountAmount] = useState(0);
  const [submittedOrderCode, setSubmittedOrderCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showMomoModal, setShowMomoModal] = useState(false);
  const [momoSeconds, setMomoSeconds] = useState(PAYMENT_HOLD_MINUTES * 60);

  const checkoutItems = useMemo<CartItem[]>(() => getCheckoutItemsFromStorage(cartItems), [cartItems]);
  const checkoutContext = useMemo(() => getCheckoutContext(), [checkoutItems]);
  const checkoutSourceLabel = getCheckoutSourceLabel(checkoutContext.source, checkoutContext.intent);

  const subtotal = checkoutItems.reduce((total, item) => total + getCartItemUnitPrice(item) * item.quantity, 0);
  const originalTotal = checkoutItems.reduce(
    (total, item) => total + getCartItemOriginalPrice(item) * item.quantity,
    0
  );
  const productSaving = Math.max(originalTotal - subtotal, 0);
  const voucherDiscount = voucherDiscountAmount;
  const shippingFee = form.shippingMethod === "pickup" ? 0 : form.shippingMethod === "inner_city" ? 35000 : 50000;
  const total = Math.max(subtotal + shippingFee - voucherDiscount, 0);
  const provinceOptions = useMemo(() => VIETNAM_ADDRESS_TREE.map(formatProvinceName), []);
  const selectedProvince = useMemo(
    () => VIETNAM_ADDRESS_TREE.find((province) => formatProvinceName(province) === form.province),
    [form.province]
  );
  const wardOptions = useMemo(() => {
    if (!selectedProvince) return [];
    return Object.values(selectedProvince.wards).map((ward) => ward.full_name ?? ward.name);
  }, [selectedProvince]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const draft = JSON.parse(localStorage.getItem(checkoutDraftKey) || "{}") as {
        form?: Partial<CheckoutForm>;
        voucherCode?: string;
        appliedVoucher?: string | null;
        voucherDiscountAmount?: number;
      };

      if (draft.form) setForm((current) => ({ ...current, ...draft.form }));
      if (typeof draft.voucherCode === "string") setVoucherCode(draft.voucherCode);
      if (typeof draft.appliedVoucher === "string") setAppliedVoucher(draft.appliedVoucher);
      if (typeof draft.voucherDiscountAmount === "number") setVoucherDiscountAmount(draft.voucherDiscountAmount);
    } catch {
      localStorage.removeItem(checkoutDraftKey);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || submittedOrderCode) return;

    localStorage.setItem(checkoutDraftKey, JSON.stringify({
      form,
      voucherCode,
      appliedVoucher,
      voucherDiscountAmount,
      updatedAt: Date.now(),
    }));
  }, [appliedVoucher, form, submittedOrderCode, voucherCode, voucherDiscountAmount]);

  useEffect(() => {
    if (!showMomoModal) {
      return;
    }

    setMomoSeconds(PAYMENT_HOLD_MINUTES * 60);
    const timer = window.setInterval(() => {
      setMomoSeconds((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [showMomoModal]);

  const applyVoucher = async () => {
    const code = voucherCode.trim().toUpperCase();
    if (!code) {
      setError("Vui lòng nhập mã giảm giá.");
      return;
    }

    try {
      const result = await checkoutService.validateVoucher(code, checkoutItems, subtotal);
      setAppliedVoucher(result.code);
      setVoucherDiscountAmount(result.discountAmount);
      setError(null);
    } catch (validationError: any) {
      setAppliedVoucher(null);
      setVoucherDiscountAmount(0);
      setError(validationError?.response?.data?.message ?? "Mã giảm giá chưa hợp lệ hoặc không áp dụng cho sản phẩm đã chọn.");
    }
  };

  const openMomoPayment = () => {
    setForm({ ...form, paymentMethod: "bank", transferMethod: "momo" });
    setShowMomoModal(true);
  };

  const selectProvince = (provinceName: string) => {
    const normalized = normalizeSearchTerm(provinceName);
    const shippingMethod = normalized.includes("ho chi minh") || normalized.includes("hcm")
      ? "inner_city"
      : form.shippingMethod === "pickup"
        ? "pickup"
        : "nationwide";

    setForm({ ...form, province: provinceName, district: "", ward: "", shippingMethod });
  };

  const buildCheckoutPayload = () => {
    const context = getCheckoutContext();
    return {
      customer: {
        firstName: form.firstName,
        lastName: form.lastName,
        companyName: form.company,
        phone: form.phone,
        email: form.email.trim(),
        country: form.country,
        province: form.province,
        district: form.district,
        ward: form.ward,
        address: form.address,
        addressNote: form.addressNote,
        shippingMethod: form.shippingMethod,
        paymentMethod: form.paymentMethod,
        needInvoice: form.needInvoice,
        invoiceCompanyName: form.invoiceCompanyName,
        taxCode: form.taxCode,
        invoiceAddress: form.invoiceAddress,
        invoiceEmail: form.invoiceEmail,
        note: form.paymentMethod === "bank"
          ? `[Thanh toán chuyển khoản: ${form.transferMethod === "momo" ? "MoMo" : "Ngân hàng"}] ${form.note}`.trim()
          : form.note,
      },
      items: checkoutItems.map((item) => ({
        productId: item.productId,
        productVariantId: item.variantId ?? null,
        quantity: item.quantity,
      })),
      shippingFee,
      voucherCode: appliedVoucher,
      source: context.source,
      intent: context.intent,
      checkoutSessionId: context.sessionId,
    };
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (checkoutItems.length === 0) {
      setError("Giỏ hàng đang trống.");
      return;
    }
    if (!form.lastName.trim() || !form.firstName.trim() || !form.phone.trim() || !form.email.trim() || !form.address.trim() || !form.province.trim() || !form.ward.trim()) {
      setError("Vui lòng nhập đầy đủ họ tên, số điện thoại, email và địa chỉ giao hàng.");
      return;
    }
    if (!emailPattern.test(form.email.trim())) {
      setError("Email nhận thông báo đơn hàng chưa đúng định dạng.");
      return;
    }
    if (form.needInvoice && (!form.invoiceCompanyName.trim() || !form.taxCode.trim() || !form.invoiceAddress.trim())) {
      setError("Vui lòng nhập đầy đủ tên công ty, mã số thuế và địa chỉ xuất hóa đơn.");
      return;
    }
    if (form.needInvoice && !form.agreeInvoicePolicy) {
      setError("Vui lòng tick chọn ô đồng ý điều khoản và chính sách xuất hóa đơn trước khi mua hàng.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildCheckoutPayload();
      const stockValidation = await checkoutService.validateOrder(payload);
      if (!stockValidation.isValid) {
        setError(stockValidation.message || "Một số sản phẩm không đủ tồn kho. Vui lòng kiểm tra lại đơn hàng.");
        return;
      }

      const order = await checkoutService.createOrder({
        customer: {
          firstName: form.firstName,
          lastName: form.lastName,
          companyName: form.company,
          phone: form.phone,
          email: form.email.trim(),
          country: form.country,
          province: form.province,
          district: form.district,
          ward: form.ward,
          address: form.address,
          addressNote: form.addressNote,
          shippingMethod: form.shippingMethod,
          paymentMethod: form.paymentMethod,
          needInvoice: form.needInvoice,
          invoiceCompanyName: form.invoiceCompanyName,
          taxCode: form.taxCode,
          invoiceAddress: form.invoiceAddress,
          invoiceEmail: form.invoiceEmail,
          note: form.paymentMethod === "bank"
            ? `[Thanh toán chuyển khoản: ${form.transferMethod === "momo" ? "MoMo" : "Ngân hàng"}] ${form.note}`.trim()
            : form.note,
        },
        items: checkoutItems.map((item) => ({
          productId: item.productId,
          productVariantId: item.variantId ?? null,
          quantity: item.quantity,
        })),
        shippingFee,
        voucherCode: appliedVoucher,
        source: payload.source,
        intent: payload.intent,
        checkoutSessionId: payload.checkoutSessionId,
      });

      if (form.paymentMethod === "online") {
        const payment = await paymentService.initiatePayment(order.id, "vnpay");

        clearCheckoutItems();
        localStorage.removeItem(checkoutDraftKey);
        checkoutItems.forEach((item) => removeItem(item.productId, item.variantId));

        if (payment.paymentUrl) {
          window.location.href = payment.paymentUrl;
          return;
        }

        router.push(`/payment/pending?transactionId=${payment.id}&orderCode=${encodeURIComponent(order.orderCode)}`);
        return;
      }

      if (form.paymentMethod === "cod" || form.paymentMethod === "bank") {
        await paymentService.initiatePayment(order.id, form.paymentMethod);
      }

      clearCheckoutItems();
      localStorage.removeItem(checkoutDraftKey);
      checkoutItems.forEach((item) => removeItem(item.productId, item.variantId));
      setSubmittedOrderCode(order.orderCode);
      setError(null);
    } catch (submitError: any) {
      setError(submitError?.response?.data?.message ?? "Không thể gửi đơn hàng. Vui lòng kiểm tra backend hoặc thử lại sau.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedOrderCode) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
        <Navbar />
        <main className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 px-3 py-10">
          <section className="w-full max-w-md rounded-3xl border border-emerald-200 bg-white p-7 text-center shadow-2xl">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h1 className="mt-4 text-xl font-semibold text-slate-950 md:text-2xl">Đặt hàng thành công</h1>
            <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
              Mã đơn hàng <span className="font-semibold text-[#4169e1]">{submittedOrderCode}</span>. Các sản phẩm đã đặt đã được xóa khỏi giỏ hàng.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <Link href={`/orders?code=${encodeURIComponent(submittedOrderCode)}`} className="inline-flex h-11 items-center justify-center rounded-xl bg-[#4169e1] px-5 text-sm font-semibold text-white">
                Tra cứu đơn
              </Link>
              <Link href="/san-pham" className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700">
                Tiếp tục mua hàng
              </Link>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 pb-14">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 md:px-6">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              aria-label="Quay lại"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold">Thông tin thanh toán</h1>
            <span className="h-10 w-10" />
          </div>
        </section>

        <section className="border-b border-slate-200 bg-[linear-gradient(135deg,#0f172a_0%,#1d4ed8_56%,#d70018_100%)] text-white">
          <div className="mx-auto grid max-w-7xl gap-5 px-4 py-8 md:px-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-white/72">Huy Phát Electronics Checkout</p>
              <h2 className="mt-2 max-w-2xl text-2xl font-semibold leading-tight md:text-3xl">Xác nhận thông tin và giữ hàng</h2>
              <p className="mt-1 max-w-2xl text-sm font-semibold text-white/85">
                Đơn hàng sẽ được gửi về admin để nhân viên Huy Phát xác nhận tồn kho, báo giá và phương án giao hàng.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold lg:justify-end">
              <span className="rounded-full border border-white/20 bg-white/14 px-3 py-1.5 text-white">{checkoutSourceLabel}</span>
              <span className="rounded-full border border-white/20 bg-white/14 px-3 py-1.5 text-white">Tự lưu nháp</span>
              <span className="rounded-full border border-white/20 bg-white/14 px-3 py-1.5 text-white">Kiểm tra tồn kho</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
              <span className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/20 bg-white/12 px-3 py-2 font-semibold text-white backdrop-blur-sm">Có VAT</span>
              <span className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/20 bg-white/12 px-3 py-2 font-semibold text-white backdrop-blur-sm">Báo giá nhanh</span>
              <span className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/20 bg-white/12 px-3 py-2 font-semibold text-white backdrop-blur-sm">Giữ hàng</span>
            </div>
          </div>
        </section>

        <form onSubmit={submit} className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:px-6 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_460px]">
          <div className="space-y-6">
            <CheckoutBlock title="Thông tin cá nhân">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Họ" required value={form.lastName} onChange={(value) => setForm({ ...form, lastName: value })} />
                <TextField label="Tên" required value={form.firstName} onChange={(value) => setForm({ ...form, firstName: value })} />
              </div>
              <TextField label="Tên công ty" value={form.company} onChange={(value) => setForm({ ...form, company: value })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Số điện thoại" required value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
                <TextField label="Email" required type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
              </div>
            </CheckoutBlock>

            <CheckoutBlock title="Địa chỉ giao hàng">
              <SelectField label="Quốc gia" required value={form.country} onChange={(value) => setForm({ ...form, country: value })} options={["Việt Nam"]} />
              <TextField label="Địa chỉ" required placeholder="Số nhà và tên đường" value={form.address} onChange={(value) => setForm({ ...form, address: value })} />
              <TextField label="" placeholder="Căn hộ, tòa nhà, lầu (tùy chọn)" value={form.addressNote} onChange={(value) => setForm({ ...form, addressNote: value })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Tỉnh/Thành phố"
                  required
                  value={form.province}
                  onChange={selectProvince}
                  options={provinceOptions}
                  placeholder="Chọn tỉnh/thành phố"
                />

                <TextField
                  label="Khu vực/Quận/Huyện cũ"
                  value={form.district}
                  onChange={(value) => setForm({ ...form, district: value, ward: "" })}
                  placeholder="VD: Ba Đình, Hoàn Kiếm..."
                />
              </div>

              <SelectField
                label="Phường/Xã"
                required
                value={form.ward}
                onChange={(value) => setForm({ ...form, ward: value })}
                options={wardOptions}
                placeholder={form.province ? "Chọn phường/xã" : "Chọn tỉnh/thành phố trước"}
                disabled={!form.province || wardOptions.length === 0}
              />
            </CheckoutBlock>

            <CheckoutBlock title="Vận chuyển và thanh toán">
              <div className="grid gap-3 md:grid-cols-3">
                <OptionCard
                  active={form.shippingMethod === "pickup"}
                  icon={<Truck className="h-5 w-5" />}
                  title="Nhận tại cửa hàng"
                  desc="Miễn phí"
                  onClick={() => setForm({ ...form, shippingMethod: "pickup" })}
                />
                <OptionCard
                  active={form.shippingMethod === "inner_city"}
                  icon={<PackageCheck className="h-5 w-5" />}
                  title="Giao hàng tiêu chuẩn"
                  desc="35.000 đ - 5 - 7 ngày"
                  onClick={() => setForm({ ...form, shippingMethod: "inner_city" })}
                />
                <OptionCard
                  active={form.shippingMethod === "nationwide"}
                  icon={<MapPin className="h-5 w-5" />}
                  title="GIAO NHANH"
                  desc="50.000 đ - 3 - 5 ngày"
                  onClick={() => setForm({ ...form, shippingMethod: "nationwide" })}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <OptionCard
                  active={form.paymentMethod === "cod"}
                  icon={<CreditCard className="h-5 w-5" />}
                  title="COD"
                  desc="Thanh toán khi nhận"
                  onClick={() => setForm({ ...form, paymentMethod: "cod" })}
                />
                <OptionCard
                  active={form.paymentMethod === "bank"}
                  icon={<ShieldCheck className="h-5 w-5" />}
                  title="Chuyển khoản"
                  desc="Giữ hàng sau xác nhận"
                  onClick={() => setForm({ ...form, paymentMethod: "bank", transferMethod: form.transferMethod || "bank" })}
                />
                <OptionCard
                  active={form.paymentMethod === "online"}
                  icon={<Info className="h-5 w-5" />}
                  title="Online payment"
                  desc="Sẽ hỗ trợ sau"
                  onClick={() => setForm({ ...form, paymentMethod: "online" })}
                />
              </div>

              {form.paymentMethod === "bank" ? (
                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TransferMethodCard
                      active={form.transferMethod === "bank"}
                      icon={<QrCode className="h-5 w-5" />}
                      title="Thẻ ngân hàng"
                      desc="Quét QR chuyển khoản ngân hàng"
                      onClick={() => setForm({ ...form, transferMethod: "bank" })}
                    />
                    <TransferMethodCard
                      active={form.transferMethod === "momo"}
                      icon={<Smartphone className="h-5 w-5" />}
                      title="MoMo"
                      desc="Quét QR ví MoMo"
                      onClick={openMomoPayment}
                    />
                  </div>
                  <PaymentQrPanel method={form.transferMethod} total={total} />
                </div>
              ) : null}

              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.needInvoice}
                  onChange={(event) => setForm({ ...form, needInvoice: event.target.checked, agreeInvoicePolicy: event.target.checked ? form.agreeInvoicePolicy : false })}
                  className="h-4 w-4 accent-[#4169e1]"
                />
                Tôi cần xuất hóa đơn VAT
              </label>
              {form.needInvoice ? (
                <TextField label="Mã số thuế" value={form.taxCode} onChange={(value) => setForm({ ...form, taxCode: value })} />
              ) : null}
              {form.needInvoice ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Tên công ty" required value={form.invoiceCompanyName} onChange={(value) => setForm({ ...form, invoiceCompanyName: value })} />
                  <TextField label="Địa chỉ xuất hóa đơn" required value={form.invoiceAddress} onChange={(value) => setForm({ ...form, invoiceAddress: value })} />
                  <TextField label="Email nhận hóa đơn" value={form.invoiceEmail} onChange={(value) => setForm({ ...form, invoiceEmail: value })} />
                </div>
              ) : null}
              {form.needInvoice ? (
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium leading-6 text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.agreeInvoicePolicy}
                    onChange={(event) => setForm({ ...form, agreeInvoicePolicy: event.target.checked })}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#4169e1]"
                  />
                  <span>
                    Tôi đồng ý điều khoản và chính sách xuất hóa đơn VAT. Thông tin công ty, mã số thuế và địa chỉ xuất hóa đơn đã nhập là chính xác.
                  </span>
                </label>
              ) : null}
              <label className="block">
                <span className="text-sm font-bold text-slate-900">Ghi chú đơn hàng</span>
                <textarea
                  value={form.note}
                  onChange={(event) => setForm({ ...form, note: event.target.value })}
                  placeholder="Ví dụ: cần báo giá theo số lượng, xuất VAT, giao giờ hành chính..."
                  className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
                />
              </label>
            </CheckoutBlock>
          </div>

          <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_55px_rgba(15,23,42,0.08)] lg:sticky lg:top-28">
            <div className="border-b border-slate-100 bg-slate-950 px-5 py-5 text-white">
              <h2 className="text-base font-semibold md:text-lg">Đơn hàng của bạn</h2>
              <p className="mt-1 text-xs font-semibold text-white/70">Giá được tách rõ trước khi xác nhận.</p>
            </div>
            <div className="p-5">
              <div className="mb-4 rounded-2xl border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold leading-5 text-slate-700">
                <p className="font-bold text-[#4169e1]">{checkoutSourceLabel}</p>
                <p>Thông tin checkout được tự lưu nháp và tồn kho sẽ được kiểm tra trước khi tạo đơn.</p>
              </div>

            {checkoutItems.length === 0 ? (
              <div className="py-8 text-center text-sm font-semibold text-slate-500">
                Chưa có sản phẩm trong đơn hàng.
                <Link href="/san-pham" className="mt-3 block font-semibold text-[#4169e1]">Chọn sản phẩm</Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {checkoutItems.map((item) => {
                  const product = item.product;
                  const unitPrice = getCartItemUnitPrice(item);
                  const originalPrice = getCartItemOriginalPrice(item);
                  const productCode = getCartItemCode(item);
                  return (
                    <div key={getCartItemKey(item.productId, item.variantId)} className="grid grid-cols-[72px_minmax(0,1fr)_92px] gap-3 py-4">
                      <div className="relative h-16 overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <Image
                          src={getCartItemImage(item)}
                          alt={product?.name || "Sản phẩm"}
                          fill
                          sizes="72px"
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-xs font-semibold leading-5 text-slate-950">{product?.name || "Sản phẩm Huy Phát"}</p>
                        {productCode ? <p className="mt-1 text-xs font-bold text-[#d70018]">{productCode}</p> : null}
                        {item.selectedOptions ? (
                          <p className="mt-1 line-clamp-1 text-[11px] font-semibold text-slate-500">
                            {Object.values(item.selectedOptions).join(" / ")}
                          </p>
                        ) : null}
                        <p className="mt-1 text-xs font-bold text-[#d70018]">x{item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-[#d70018]">{formatCurrency(unitPrice * item.quantity)}</p>
                        {originalPrice > unitPrice ? (
                          <del className="text-[11px] font-semibold text-slate-400">{formatCurrency(originalPrice * item.quantity)}</del>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#d70018]" />
                <div className="text-xs font-bold leading-5 text-slate-700">
                  <p className="text-[#d70018]">UNITEK chào mừng bạn mới</p>
                  <p>Mã FRIENDLY giảm 5% cho đơn hàng trực tuyến.</p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <input
                value={voucherCode}
                onChange={(event) => setVoucherCode(event.target.value)}
                placeholder="Nhập mã giảm giá ở đây..."
                className="min-w-0 flex-1 px-3 text-sm font-medium outline-none placeholder:text-slate-400"
              />
              <button type="button" onClick={applyVoucher} className="m-1 rounded-lg bg-[#d70018] px-4 py-2 text-sm font-semibold text-white">
                Áp Dụng Mã
              </button>
            </div>
            {appliedVoucher ? (
              <p className="mt-2 text-xs font-semibold text-emerald-600">Đã áp dụng mã {appliedVoucher}: -{formatCurrency(voucherDiscount)}</p>
            ) : null}
            {error ? <p className="mt-3 text-xs font-bold text-[#d70018]">{error}</p> : null}

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <SummaryLine label="Giá niêm yết:" value={formatCurrency(originalTotal)} muted />
              <SummaryLine label="Giá bán Huy Phát:" value={formatCurrency(subtotal)} strong />
              <SummaryLine label="Tiết kiệm sản phẩm:" value={`- ${formatCurrency(productSaving)}`} positive />
              <SummaryLine label="Mã giảm giá:" value={`- ${formatCurrency(voucherDiscount)}`} positive />
              <SummaryLine label="Phí vận chuyển:" value={formatCurrency(shippingFee)} strong />
            </div>

            <div className="mt-5 flex items-center justify-between rounded-2xl border border-red-100 bg-red-50 px-4 py-4">
              <p className="text-base font-semibold">Tổng cộng:</p>
              <p className="text-xl font-semibold text-[#d70018] md:text-2xl">{formatCurrency(total)}</p>
            </div>
            <button
              type="submit"
              disabled={checkoutItems.length === 0 || isSubmitting}
              className="mt-5 h-12 w-full rounded-xl bg-[#d70018] text-sm font-semibold text-white shadow-[0_16px_35px_rgba(215,0,24,0.2)] transition hover:bg-[#b80014] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              {isSubmitting ? "Đang gửi đơn..." : "Thanh Toán"}
            </button>
            </div>
          </aside>
        </form>
        {showMomoModal ? (
          <MomoPaymentModal
            amount={total}
            seconds={momoSeconds}
            onBack={() => setShowMomoModal(false)}
          />
        ) : null}
      </main>
      <Footer />
    </div>
  );
}

function CheckoutBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_14px_45px_rgba(15,23,42,0.06)] md:p-6">
      <h2 className="text-base font-semibold text-slate-950 md:text-lg">{title}</h2>
      <div className="mt-4 h-px bg-slate-100" />
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function TextField({
  label,
  required,
  type = "text",
  value,
  onChange,
  placeholder,
}: {
  label: string;
  required?: boolean;
  type?: React.HTMLInputTypeAttribute;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      {label ? (
        <span className="text-sm font-semibold text-slate-800">
          {label} {required ? <span className="text-[#d70018]">*</span> : null}
        </span>
      ) : null}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
      />
    </label>
  );
}

function SelectField({
  label,
  required,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-800">
        {label} {required ? <span className="text-[#d70018]">*</span> : null}
      </span>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
      >
        <option value="">{placeholder ?? `Chọn ${label.toLowerCase()}`}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

const normalizeSearchTerm = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

function SearchableSelectField({
  label,
  required,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const filteredOptions = useMemo(() => {
    const keyword = normalizeSearchTerm(query);
    if (!keyword) return options.slice(0, 80);
    return options.filter((option) => normalizeSearchTerm(option).includes(keyword)).slice(0, 80);
  }, [options, query]);

  const selectOption = (option: string) => {
    setQuery(option);
    onChange(option);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <span className="text-sm font-semibold text-slate-800">
        {label} {required ? <span className="text-[#d70018]">*</span> : null}
      </span>
      <input
        value={query}
        disabled={disabled}
        onFocus={() => setIsOpen(true)}
        onBlur={() =>
          window.setTimeout(() => {
            setIsOpen(false);
            setQuery(value);
          }, 120)
        }
        onChange={(event) => {
          const nextQuery = event.target.value;
          setQuery(nextQuery);
          if (!nextQuery) {
            onChange("");
          }
          setIsOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && filteredOptions.length > 0) {
            event.preventDefault();
            selectOption(filteredOptions[0]);
          }
        }}
        placeholder={placeholder ?? `Tìm ${label.toLowerCase()}`}
        className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
      />
      {isOpen && !disabled ? (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => (
              <button
                key={option}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(option)}
                className={`block w-full px-3 py-2 text-left text-sm font-medium transition ${
                  option === value ? "bg-blue-50 text-[#4169e1]" : "text-slate-800 hover:bg-slate-50"
                }`}
              >
                {option}
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-sm font-medium text-slate-500">Không tìm thấy kết quả phù hợp</div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function OptionCard({
  active,
  icon,
  title,
  desc,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left transition ${
        active ? "border-[#4169e1] bg-blue-50 shadow-sm ring-4 ring-blue-100" : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
      }`}
    >
      <span className={active ? "text-[#4169e1]" : "text-slate-500"}>{icon}</span>
      <span className="mt-3 block text-sm font-semibold text-slate-950">{title}</span>
      <span className="mt-1 block text-xs font-medium leading-5 text-slate-500">{desc}</span>
    </button>
  );
}

function TransferMethodCard({
  active,
  icon,
  title,
  desc,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border bg-white p-4 text-left transition ${
        active ? "border-[#d70018] bg-red-50 shadow-sm ring-4 ring-red-100" : "border-slate-200 hover:border-red-200 hover:bg-slate-50"
      }`}
    >
      <span className={active ? "text-[#d70018]" : "text-slate-500"}>{icon}</span>
      <span className="mt-3 block text-sm font-semibold text-slate-950">{title}</span>
      <span className="mt-1 block text-xs font-medium leading-5 text-slate-500">{desc}</span>
    </button>
  );
}

function PaymentQrPanel({ method, total }: { method: "bank" | "momo"; total: number }) {
  const isMomo = method === "momo";
  const qrSrc = isMomo ? momoQrSrc : bankQrSrc;
  const title = isMomo ? "QR MoMo" : "QR chuyển khoản ngân hàng";
  const accountName = isMomo ? "HUY PHAT ELECTRONICS - MoMo" : "HUY PHAT ELECTRONICS";

  return (
    <div className="mt-4 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[150px_minmax(0,1fr)]">
      <div className="flex h-[150px] items-center justify-center rounded-xl border border-slate-200 bg-white p-2">
        <img src={qrSrc} alt={title} className="h-full w-full object-contain" />
      </div>
      <div className="space-y-2 text-sm font-medium text-slate-700">
        <p className="text-base font-semibold text-slate-950">{title}</p>
        <p>Chủ tài khoản: <span className="font-semibold">{accountName}</span></p>
        <p>Số tiền: <span className="font-semibold text-[#d70018]">{formatCurrency(total)}</span></p>
        <p>Nội dung: <span className="font-semibold">SĐT + mã đơn sau khi đặt hàng</span></p>
        <p className="flex items-center gap-1 text-xs font-bold text-amber-700">
          <Clock3 className="h-4 w-4" />
          Vui lòng hoàn tất trong {PAYMENT_HOLD_MINUTES} phút để nhân viên giữ hàng và đối soát nhanh.
        </p>
      </div>
    </div>
  );
}

function MomoPaymentModal({ amount, seconds, onBack }: { amount: number; seconds: number; onBack: () => void }) {
  const orderCode = React.useMemo(() => `HP-${Date.now().toString().slice(-6)}`, []);
  const { minutes, seconds: remainSeconds } = splitCountdown(seconds);

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-[#fff8fc] text-slate-950">
      <header className="border-b border-slate-100 bg-white shadow-sm">
        <div className="mx-auto flex h-20 max-w-6xl items-center gap-4 px-4">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#b81778] text-lg font-semibold leading-4 text-white">
            <span>mo<br />mo</span>
          </div>
          <p className="text-xl font-semibold text-slate-800">Cổng thanh toán MoMo</p>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-6xl gap-8 px-4 py-9 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="rounded-md border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900 md:text-2xl">Thông tin đơn hàng</h2>

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-base font-semibold text-slate-500">Nhà cung cấp</p>
                <div className="mt-3 flex justify-center">
                  <div className="relative h-20 w-64 overflow-hidden bg-white">
                    <Image
                      src="/images/hp-electronics-logo.png"
                      alt="Huy Phát Electronics"
                      fill
                      sizes="256px"
                      className="object-contain"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <p className="text-base font-semibold text-slate-500">Mã đơn hàng</p>
                <p className="mt-2 text-lg font-semibold text-slate-900">{orderCode}</p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <p className="text-base font-semibold text-slate-500">Mô tả</p>
                <p className="mt-2 text-lg font-semibold leading-7 text-slate-900">Thanh toán đơn hàng Huy Phát</p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <p className="text-base font-semibold text-slate-500">Số tiền</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900 md:text-3xl">{formatCurrency(amount)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-md bg-[#fff0f7] p-5 text-center">
            <p className="text-base font-semibold text-[#db167f]">Đơn hàng sẽ hết hạn sau:</p>
            <div className="mt-4 flex justify-center gap-4">
              <div className="rounded-md bg-[#f5c8e2] px-4 py-3">
                <p className="text-2xl font-semibold text-[#db167f]">{minutes}</p>
                <p className="text-sm font-semibold text-[#db167f]">Phút</p>
              </div>
              <div className="rounded-md bg-[#f5c8e2] px-4 py-3">
                <p className="text-2xl font-semibold text-[#db167f]">{remainSeconds}</p>
                <p className="text-sm font-semibold text-[#db167f]">Giây</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="mx-auto flex items-center gap-2 text-base font-semibold text-[#db167f]"
          >
            <ArrowLeft className="h-5 w-5" />
            Quay về
          </button>
        </div>

        <div className="rounded-md bg-[#db167f] px-6 py-8 text-center text-white shadow-lg lg:min-h-[610px]">
          <p className="text-xl font-semibold md:text-2xl">Quét mã QR để thanh toán</p>
          <div className="mx-auto mt-7 grid h-[338px] w-[338px] place-items-center rounded-2xl bg-white p-7">
            <img src={momoQrSrc} alt="QR thanh toán MoMo" className="h-full w-full object-contain" />
          </div>
          <p className="mx-auto mt-7 max-w-md text-lg font-semibold leading-8">
            Sử dụng <span className="font-semibold">App MoMo</span> hoặc ứng dụng camera hỗ trợ QR code để quét mã
          </p>
          <p className="mt-6 text-sm font-semibold">
            Gặp khó khăn khi thanh toán? <span className="font-semibold text-yellow-300">Xem Hướng dẫn</span>
          </p>
        </div>
      </section>
    </div>
  );
}

function splitCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return { minutes, seconds };
}

function getCheckoutSourceLabel(source?: string, intent?: string) {
  if (intent === "buy_now") return "Mua ngay từ trang sản phẩm";
  if (intent === "chat_checkout" || source === "chat_ai") return "Đơn từ chat AI";
  if (source === "landing_page") return "Đơn từ landing page";
  if (source === "product_page") return "Đơn từ trang sản phẩm";
  if (source === "chat") return "Đơn từ chat nhân viên";
  return "Đơn từ website";
}

function SummaryLine({ label, value, positive, strong, muted }: { label: string; value: string; positive?: boolean; strong?: boolean; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-medium text-slate-700">{label}</span>
      <span className={`${positive ? "text-emerald-600" : muted ? "text-slate-400 line-through" : "text-slate-950"} ${strong ? "font-semibold" : "font-medium"}`}>{value}</span>
    </div>
  );
}
