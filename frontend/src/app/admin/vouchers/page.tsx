"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  BadgePercent,
  CalendarClock,
  CheckCircle2,
  Copy,
  Edit,
  Eye,
  Package,
  PauseCircle,
  Percent,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  Sparkles,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { adminService, AdminBrand, AdminCategory, AdminProduct, AdminVoucher, VoucherPayload } from "@/services/admin.service";

type VoucherScope = "all" | "category" | "brand" | "product" | "variant";
type DirectDiscountScope = "category" | "brand" | "product" | "variant";
type PromotionMode = "discount" | "combo" | "buy_x_get_y" | "gift";
type VoucherStatus = "active" | "scheduled" | "expired" | "paused" | "exhausted";
type StatusFilter = "all" | VoucherStatus;

const today = new Date().toISOString().slice(0, 10);
const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const emptyForm: VoucherPayload = {
  code: "",
  discountValue: 5,
  type: 0,
  maxDiscountAmount: null,
  minOrderAmount: 0,
  usageLimit: 100,
  startDate: today,
  endDate: nextMonth,
  isActive: true,
  applicableCategoryIds: [],
  applicableProductIds: [],
  applicableBrandIds: [],
  applicableVariantIds: [],
  promotionMode: "discount",
  comboProductIds: [],
  comboPrice: null,
  buyQuantity: 2,
  getQuantity: 1,
  giftProductIds: [],
};

const quickCodes = ["FRIENDLY", "WELCOME5", "HPONLINE", "COMBO10", "REDRAGON", "VATFAST"];
const emptyDirectDiscount = {
  scope: "category" as DirectDiscountScope,
  percent: 10,
  badge: "",
  categoryIds: [] as string[],
  brandIds: [] as string[],
  productIds: [] as string[],
  variantIds: [] as string[],
};

export default function VouchersPage() {
  const [vouchers, setVouchers] = useState<AdminVoucher[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [form, setForm] = useState<VoucherPayload>(emptyForm);
  const [directDiscountForm, setDirectDiscountForm] = useState(emptyDirectDiscount);
  const [scope, setScope] = useState<VoucherScope>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [scopeFilter, setScopeFilter] = useState<"all" | "shop" | "category" | "brand" | "product" | "variant">("all");
  const [sampleOrderAmount, setSampleOrderAmount] = useState(2500000);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const categoryNameById = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories]);
  const productNameById = useMemo(() => new Map(products.map((product) => [product.id, product.name])), [products]);

  const filteredVouchers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return vouchers.filter((voucher) => {
      const status = getVoucherStatus(voucher);
      const voucherScope = getVoucherScope(voucher);
      const matchesQuery =
        !query ||
        voucher.code.toLowerCase().includes(query) ||
        scopeLabel(voucher).toLowerCase().includes(query);

      const matchesScope =
        scopeFilter === "all" ||
        (scopeFilter === "shop" && voucherScope === "all") ||
        (scopeFilter !== "shop" && voucherScope === scopeFilter);
      return matchesQuery && (statusFilter === "all" || status === statusFilter) && matchesScope;
    });
  }, [scopeFilter, searchTerm, statusFilter, vouchers]);

  const stats = useMemo(() => {
    const active = vouchers.filter((voucher) => getVoucherStatus(voucher) === "active").length;
    const scheduled = vouchers.filter((voucher) => getVoucherStatus(voucher) === "scheduled").length;
    const expired = vouchers.filter((voucher) => getVoucherStatus(voucher) === "expired").length;
    const used = vouchers.reduce((total, voucher) => total + voucher.usedCount, 0);
    return { active, scheduled, expired, used };
  }, [vouchers]);

  const previewDiscount = useMemo(() => calculatePreviewDiscount(form, sampleOrderAmount), [form, sampleOrderAmount]);
  const selectedDirectDiscountCount = getDirectDiscountCount(directDiscountForm);
  const variantOptions = useMemo(() => products.flatMap((product) =>
    (product.variants || []).map((variant) => ({
      id: variant.id || "",
      label: variant.name || product.name,
      meta: [variant.sku || product.productCode, product.name, formatCurrency(variant.price)].filter(Boolean).join(" • "),
    }))
  ).filter((item) => item.id), [products]);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    const [voucherResult, categoryResult, brandResult, productResult] = await Promise.allSettled([
      adminService.getVouchers(),
      adminService.getCategories(),
      adminService.getBrands(),
      adminService.getProducts(),
    ]);

    if (voucherResult.status === "fulfilled") setVouchers(voucherResult.value);
    else setVouchers([]);

    if (categoryResult.status === "fulfilled") setCategories(categoryResult.value);
    else setCategories([]);

    if (brandResult.status === "fulfilled") setBrands(brandResult.value);
    else setBrands([]);

    if (productResult.status === "fulfilled") setProducts(productResult.value);
    else setProducts([]);

    const failedParts = [
      voucherResult.status === "rejected" ? "mã giảm giá" : "",
      categoryResult.status === "rejected" ? "danh mục" : "",
      productResult.status === "rejected" ? "sản phẩm" : "",
    ].filter(Boolean);

    if (failedParts.length > 0) {
      setError(`Không thể tải ${failedParts.join(", ")}. Vui lòng kiểm tra API hoặc quyền tài khoản.`);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const validation = validateForm(form, scope);
    if (validation) {
      setError(validation);
      return;
    }

    setIsSaving(true);
    try {
      if (editingId) {
        await adminService.updateVoucher(editingId, normalizePayload(form, scope));
        setSuccess(`Đã cập nhật mã ${form.code.trim().toUpperCase()}.`);
      } else {
        await adminService.createVoucher(normalizePayload(form, scope));
        setSuccess(`Đã tạo mã ${form.code.trim().toUpperCase()}.`);
      }
      resetForm();
      await load();
    } catch (submitError: any) {
      setError(submitError?.response?.data?.message ?? "Không thể lưu mã giảm giá.");
    } finally {
      setIsSaving(false);
    }
  };

  const applyDirectDiscount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (directDiscountForm.percent <= 0 || directDiscountForm.percent >= 100) {
      setError("Phần trăm giảm trực tiếp phải lớn hơn 0 và nhỏ hơn 100%.");
      return;
    }

    if (selectedDirectDiscountCount === 0) {
      setError(directDiscountForm.scope === "category"
        ? "Vui lòng chọn ít nhất một danh mục cần giảm giá."
        : "Vui lòng chọn ít nhất một sản phẩm cần giảm giá.");
      return;
    }

    try {
      const result = await adminService.applyProductDiscount({
        scope: directDiscountForm.scope,
        percent: directDiscountForm.percent,
        badge: directDiscountForm.badge,
        categoryIds: directDiscountForm.scope === "category" ? directDiscountForm.categoryIds : [],
        brandIds: directDiscountForm.scope === "brand" ? directDiscountForm.brandIds : [],
        productIds: directDiscountForm.scope === "product" ? directDiscountForm.productIds : [],
        variantIds: directDiscountForm.scope === "variant" ? directDiscountForm.variantIds : [],
      });
      setSuccess(`Đã giảm ${directDiscountForm.percent}% cho ${result.productCount} sản phẩm và ${result.variantCount} phân loại. Giá bán trên website đã được cập nhật.`);
      setDirectDiscountForm(emptyDirectDiscount);
      await load();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? requestError?.response?.data ?? "Chưa áp dụng được giảm giá trực tiếp. Vui lòng kiểm tra phạm vi và phần trăm giảm.");
    }
  };

  const resetForm = () => {
    setForm(emptyForm);
    setScope("all");
    setEditingId(null);
  };

  const edit = (voucher: AdminVoucher) => {
    setEditingId(voucher.id);
    setForm({
      code: voucher.code,
      discountValue: voucher.discountValue,
      type: Number(voucher.type),
      maxDiscountAmount: voucher.maxDiscountAmount ?? null,
      minOrderAmount: voucher.minOrderAmount ?? 0,
      usageLimit: voucher.usageLimit,
      startDate: voucher.startDate.slice(0, 10),
      endDate: voucher.endDate.slice(0, 10),
      isActive: voucher.isActive,
      applicableCategoryIds: voucher.applicableCategoryIds ?? [],
      applicableProductIds: voucher.applicableProductIds ?? [],
      applicableBrandIds: voucher.applicableBrandIds ?? [],
      applicableVariantIds: voucher.applicableVariantIds ?? [],
      promotionMode: (voucher.promotionMode || "discount") as PromotionMode,
      comboProductIds: voucher.comboProductIds ?? [],
      comboPrice: voucher.comboPrice ?? null,
      buyQuantity: voucher.buyQuantity || 2,
      getQuantity: voucher.getQuantity || 1,
      giftProductIds: voucher.giftProductIds ?? [],
    });
    setScope(getVoucherScope(voucher));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const duplicate = (voucher: AdminVoucher) => {
    const nextCode = `${voucher.code}-COPY`;
    setEditingId(null);
    setForm({
      code: nextCode,
      discountValue: voucher.discountValue,
      type: Number(voucher.type),
      maxDiscountAmount: voucher.maxDiscountAmount ?? null,
      minOrderAmount: voucher.minOrderAmount ?? 0,
      usageLimit: voucher.usageLimit,
      startDate: today,
      endDate: nextMonth,
      isActive: false,
      applicableCategoryIds: voucher.applicableCategoryIds ?? [],
      applicableProductIds: voucher.applicableProductIds ?? [],
      applicableBrandIds: voucher.applicableBrandIds ?? [],
      applicableVariantIds: voucher.applicableVariantIds ?? [],
      promotionMode: (voucher.promotionMode || "discount") as PromotionMode,
      comboProductIds: voucher.comboProductIds ?? [],
      comboPrice: voucher.comboPrice ?? null,
      buyQuantity: voucher.buyQuantity || 2,
      getQuantity: voucher.getQuantity || 1,
      giftProductIds: voucher.giftProductIds ?? [],
    });
    setScope(getVoucherScope(voucher));
    setSuccess(`Đã nhân bản cấu hình từ ${voucher.code}. Kiểm tra lại mã và bật khi sẵn sàng.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleActive = async (voucher: AdminVoucher) => {
    setError(null);
    setSuccess(null);
    try {
      await adminService.updateVoucher(voucher.id, normalizePayload({
        code: voucher.code,
        discountValue: voucher.discountValue,
        type: Number(voucher.type),
        maxDiscountAmount: voucher.maxDiscountAmount ?? null,
        minOrderAmount: voucher.minOrderAmount ?? 0,
        usageLimit: voucher.usageLimit,
        startDate: voucher.startDate,
        endDate: voucher.endDate,
        isActive: !voucher.isActive,
        applicableCategoryIds: voucher.applicableCategoryIds ?? [],
        applicableProductIds: voucher.applicableProductIds ?? [],
        applicableBrandIds: voucher.applicableBrandIds ?? [],
        applicableVariantIds: voucher.applicableVariantIds ?? [],
        promotionMode: (voucher.promotionMode || "discount") as PromotionMode,
        comboProductIds: voucher.comboProductIds ?? [],
        comboPrice: voucher.comboPrice ?? null,
        buyQuantity: voucher.buyQuantity || 2,
        getQuantity: voucher.getQuantity || 1,
        giftProductIds: voucher.giftProductIds ?? [],
      }, getVoucherScope(voucher)));
      setSuccess(`${!voucher.isActive ? "Đã bật" : "Đã tạm tắt"} mã ${voucher.code}.`);
      await load();
    } catch (toggleError: any) {
      setError(toggleError?.response?.data?.message ?? "Không thể cập nhật trạng thái mã.");
    }
  };

  const remove = async (voucher: AdminVoucher) => {
    if (!window.confirm(`Xóa mã ${voucher.code}? Mã sẽ không còn áp dụng cho khách hàng.`)) return;
    setError(null);
    setSuccess(null);
    try {
      await adminService.deleteVoucher(voucher.id);
      setSuccess(`Đã xóa mã ${voucher.code}.`);
      await load();
    } catch (deleteError: any) {
      setError(deleteError?.response?.data?.message ?? "Không thể xóa mã giảm giá.");
    }
  };

  const changeScope = (nextScope: VoucherScope) => {
    setScope(nextScope);
    setForm({
      ...form,
      applicableCategoryIds: nextScope === "category" ? form.applicableCategoryIds : [],
      applicableProductIds: nextScope === "product" ? form.applicableProductIds : [],
      applicableBrandIds: nextScope === "brand" ? form.applicableBrandIds : [],
      applicableVariantIds: nextScope === "variant" ? form.applicableVariantIds : [],
    });
  };

  const applyQuickCode = (code: string) => setForm({ ...form, code });

  const generateCode = () => {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const prefix = form.type === 0 ? `SALE${form.discountValue}` : "HPDEAL";
    setForm({ ...form, code: `${prefix}${random}` });
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#4169e1]">Marketing CRM</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950 md:text-3xl">Quản lý mã giảm giá</h1>
              <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-slate-500">
                Tạo chiến dịch giảm theo phần trăm hoặc số tiền, giới hạn đơn tối thiểu, số lượt dùng và phạm vi áp dụng theo toàn shop, danh mục hoặc từng sản phẩm.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={resetForm} className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <Plus className="h-4 w-4" />
                Mã mới
              </button>
              <button onClick={load} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-semibold text-white hover:bg-[#3157c9]">
                <RefreshCw className="h-4 w-4" />
                Tải lại
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-4">
            <StatCard icon={<CheckCircle2 className="h-5 w-5" />} label="Đang chạy" value={stats.active} color="emerald" />
            <StatCard icon={<CalendarClock className="h-5 w-5" />} label="Sắp chạy" value={stats.scheduled} color="blue" />
            <StatCard icon={<PauseCircle className="h-5 w-5" />} label="Hết hạn" value={stats.expired} color="rose" />
            <StatCard icon={<ShoppingBag className="h-5 w-5" />} label="Lượt đã dùng" value={stats.used} color="amber" />
          </div>
        </section>

        {error ? <Alert tone="error" message={error} onClose={() => setError(null)} /> : null}
        {success ? <Alert tone="success" message={success} onClose={() => setSuccess(null)} /> : null}

        <form onSubmit={applyDirectDiscount} className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#ff9418]">Giảm giá trực tiếp</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950 md:text-xl">Giảm giá danh mục hoặc sản phẩm không cần mã</h2>
              <p className="mt-1 max-w-3xl text-sm font-medium leading-6 text-slate-500">
                Dùng cho chương trình sale toàn website: chọn danh mục A hoặc các sản phẩm bất kỳ, nhập % giảm và hệ thống cập nhật trực tiếp giá bán, giữ giá gốc vào OriginalPrice.
              </p>
            </div>
            <button className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d70018] px-4 text-sm font-semibold text-white hover:bg-[#b80014]">
              <BadgePercent className="h-4 w-4" />
              Áp dụng giảm giá
            </button>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[220px_180px_minmax(0,1fr)]">
            <FieldBase label="Phạm vi giảm">
              <select
                value={directDiscountForm.scope}
                onChange={(event) => setDirectDiscountForm({ ...emptyDirectDiscount, scope: event.target.value as DirectDiscountScope })}
                className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
              >
                <option value="category">Giảm theo danh mục</option>
                <option value="brand">Giảm theo thương hiệu</option>
                <option value="product">Chọn sản phẩm</option>
                <option value="variant">Chọn phân loại</option>
              </select>
            </FieldBase>
            <NumberField
              label="Giảm trực tiếp"
              value={directDiscountForm.percent}
              onChange={(value) => setDirectDiscountForm({ ...directDiscountForm, percent: value })}
              suffix="%"
            />
            <FieldBase label="Nhãn sale hiển thị">
              <input
                value={directDiscountForm.badge}
                onChange={(event) => setDirectDiscountForm({ ...directDiscountForm, badge: event.target.value })}
                placeholder="VD: Sale danh mục, Flash sale, Giảm 15%"
                className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
              />
            </FieldBase>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">
                Đã chọn {selectedDirectDiscountCount.toLocaleString("vi-VN")} {getScopeUnit(directDiscountForm.scope)}
              </p>
              <button
                type="button"
                onClick={() => setDirectDiscountForm({ ...directDiscountForm, categoryIds: [], brandIds: [], productIds: [], variantIds: [] })}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:text-[#d70018]"
              >
                Bỏ chọn tất cả
              </button>
            </div>

            {directDiscountForm.scope === "category" ? (
              <SmartMultiSelect
                label="Chọn danh mục cần giảm toàn bộ sản phẩm"
                options={categories.map((category) => ({ id: category.id, label: category.name, meta: category.slug }))}
                value={directDiscountForm.categoryIds}
                onChange={(value) => setDirectDiscountForm({ ...directDiscountForm, categoryIds: value, brandIds: [], productIds: [], variantIds: [] })}
                emptyText="Chưa có danh mục để chọn."
              />
            ) : null}
            {directDiscountForm.scope === "brand" ? (
              <SmartMultiSelect
                label="Chọn thương hiệu cần giảm"
                options={brands.map((brand) => ({ id: brand.id, label: brand.name, meta: brand.slug }))}
                value={directDiscountForm.brandIds}
                onChange={(value) => setDirectDiscountForm({ ...directDiscountForm, brandIds: value, categoryIds: [], productIds: [], variantIds: [] })}
                emptyText="Chưa có thương hiệu để chọn."
              />
            ) : null}
            {directDiscountForm.scope === "product" ? (
              <SmartMultiSelect
                label="Chọn sản phẩm cần giảm"
                options={products.map((product) => ({
                  id: product.id,
                  label: product.name,
                  meta: [product.productCode, product.brand, product.category, formatCurrency(product.price)].filter(Boolean).join(" • "),
                }))}
                value={directDiscountForm.productIds}
                onChange={(value) => setDirectDiscountForm({ ...directDiscountForm, productIds: value, categoryIds: [] })}
                emptyText="Chưa có sản phẩm để chọn."
              />
            ) : null}
            {directDiscountForm.scope === "variant" ? (
              <SmartMultiSelect
                label="Chọn phân loại cần giảm"
                options={variantOptions}
                value={directDiscountForm.variantIds}
                onChange={(value) => setDirectDiscountForm({ ...directDiscountForm, variantIds: value, categoryIds: [], brandIds: [], productIds: [] })}
                emptyText="Chưa có phân loại để chọn."
              />
            ) : null}
          </div>
        </form>

        <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#4169e1]">{editingId ? "Đang chỉnh sửa" : "Tạo chiến dịch"}</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950">Thông tin mã</h2>
              </div>
              {editingId ? (
                <button type="button" onClick={resetForm} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <X className="h-4 w-4" />
                  Hủy sửa
                </button>
              ) : null}
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <SelectField
                label="Kiểu khuyến mãi"
                value={form.promotionMode}
                onChange={(value) => setForm({ ...form, promotionMode: value as PromotionMode })}
                options={[
                  ["discount", "Giảm giá thường"],
                  ["combo", "Combo sản phẩm"],
                  ["buy_x_get_y", "Mua X tặng Y"],
                  ["gift", "Tặng sản phẩm khuyến mãi"],
                ]}
              />
              <div className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-3 text-sm font-semibold leading-6 text-[#3157c9]">
                {getPromotionHint(form.promotionMode as PromotionMode)}
              </div>
              <label className="block md:col-span-2">
                <span className="text-sm font-semibold text-slate-800">Mã giảm giá</span>
                <div className="mt-2 flex overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#4169e1] focus-within:ring-4 focus-within:ring-blue-100">
                  <input
                    value={form.code}
                    onChange={(event) => setForm({ ...form, code: cleanVoucherCode(event.target.value) })}
                    placeholder="VD: FRIENDLY, WELCOME5..."
                    className="min-w-0 flex-1 px-3 text-sm font-semibold uppercase text-slate-900 outline-none placeholder:text-slate-400"
                  />
                  <button type="button" onClick={generateCode} className="m-1 inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white">
                    <Sparkles className="h-3.5 w-3.5" />
                    Gợi ý
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {quickCodes.map((code) => (
                    <button key={code} type="button" onClick={() => applyQuickCode(code)} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]">
                      {code}
                    </button>
                  ))}
                </div>
              </label>

              <SelectField
                label="Loại giảm"
                value={String(form.type)}
                onChange={(value) => setForm({ ...form, type: Number(value), maxDiscountAmount: Number(value) === 0 ? form.maxDiscountAmount : null })}
                options={[
                  ["0", "Giảm theo phần trăm"],
                  ["1", "Giảm số tiền cố định"],
                ]}
              />
              <NumberField
                label={form.type === 0 ? "Phần trăm giảm" : "Số tiền giảm"}
                value={form.discountValue}
                onChange={(value) => setForm({ ...form, discountValue: value })}
                suffix={form.type === 0 ? "%" : "đ"}
              />
              <NumberField
                label="Giảm tối đa"
                value={form.maxDiscountAmount ?? 0}
                onChange={(value) => setForm({ ...form, maxDiscountAmount: value > 0 ? value : null })}
                suffix="đ"
                hint={form.type === 0 ? "Nên đặt trần để kiểm soát biên lợi nhuận." : "Có thể bỏ trống với giảm tiền cố định."}
              />
              <NumberField label="Đơn tối thiểu" value={form.minOrderAmount} onChange={(value) => setForm({ ...form, minOrderAmount: value })} suffix="đ" />
              <NumberField label="Số lượt dùng" value={form.usageLimit} onChange={(value) => setForm({ ...form, usageLimit: value })} hint="Nhập 0 nếu muốn không giới hạn." />
              <DateField label="Ngày bắt đầu" value={form.startDate} onChange={(value) => setForm({ ...form, startDate: value })} />
              <DateField label="Ngày kết thúc" value={form.endDate} onChange={(value) => setForm({ ...form, endDate: value })} />
            </div>

            <label className="mt-4 flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <span>
                <span className="block text-sm font-semibold text-slate-900">Kích hoạt mã</span>
                <span className="block text-xs font-medium text-slate-500">Tắt nếu muốn lưu nháp hoặc chuẩn bị chiến dịch trước.</span>
              </span>
              <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} className="h-5 w-5 accent-[#4169e1]" />
            </label>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#4169e1]">Phạm vi & mô phỏng</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-950">Điều kiện áp dụng</h2>

            <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-5">
              <ScopeButton active={scope === "all"} icon={<ShoppingBag className="h-4 w-4" />} label="Toàn shop" onClick={() => changeScope("all")} />
              <ScopeButton active={scope === "category"} icon={<Tags className="h-4 w-4" />} label="Danh mục" onClick={() => changeScope("category")} />
              <ScopeButton active={scope === "brand"} icon={<Tags className="h-4 w-4" />} label="Thương hiệu" onClick={() => changeScope("brand")} />
              <ScopeButton active={scope === "product"} icon={<Package className="h-4 w-4" />} label="Sản phẩm" onClick={() => changeScope("product")} />
              <ScopeButton active={scope === "variant"} icon={<Package className="h-4 w-4" />} label="Phân loại" onClick={() => changeScope("variant")} />
            </div>

            {scope === "all" ? (
              <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold leading-6 text-[#3157c9]">
                Mã áp dụng cho toàn bộ sản phẩm trong website. Khách chỉ cần đạt điều kiện đơn tối thiểu và thời gian hiệu lực.
              </div>
            ) : null}

            {scope === "category" ? (
              <SmartMultiSelect
                label="Danh mục được giảm"
                options={categories.map((category) => ({ id: category.id, label: category.name, meta: category.slug }))}
                value={form.applicableCategoryIds}
                onChange={(value) => setForm({ ...form, applicableCategoryIds: value, applicableBrandIds: [], applicableProductIds: [], applicableVariantIds: [] })}
                emptyText="Chưa có danh mục để chọn."
              />
            ) : null}

            {scope === "brand" ? (
              <SmartMultiSelect
                label="Thương hiệu được giảm"
                options={brands.map((brand) => ({ id: brand.id, label: brand.name, meta: brand.slug }))}
                value={form.applicableBrandIds}
                onChange={(value) => setForm({ ...form, applicableBrandIds: value, applicableCategoryIds: [], applicableProductIds: [], applicableVariantIds: [] })}
                emptyText="Chưa có thương hiệu để chọn."
              />
            ) : null}

            {scope === "product" ? (
              <SmartMultiSelect
                label="Sản phẩm được giảm"
                options={products.map((product) => ({
                  id: product.id,
                  label: product.name,
                  meta: [product.productCode, product.brand, product.category].filter(Boolean).join(" • "),
                }))}
                value={form.applicableProductIds}
                onChange={(value) => setForm({ ...form, applicableProductIds: value, applicableCategoryIds: [], applicableBrandIds: [], applicableVariantIds: [] })}
                emptyText="Chưa có sản phẩm để chọn."
              />
            ) : null}

            {scope === "variant" ? (
              <SmartMultiSelect
                label="Phân loại được giảm"
                options={variantOptions}
                value={form.applicableVariantIds}
                onChange={(value) => setForm({ ...form, applicableVariantIds: value, applicableCategoryIds: [], applicableBrandIds: [], applicableProductIds: [] })}
                emptyText="Chưa có phân loại để chọn."
              />
            ) : null}

            {form.promotionMode === "combo" ? (
              <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50 p-3">
                <SmartMultiSelect
                  label="Sản phẩm trong combo"
                  options={products.map((product) => ({
                    id: product.id,
                    label: product.name,
                    meta: [product.productCode, product.brand, product.category, formatCurrency(product.price)].filter(Boolean).join(" • "),
                  }))}
                  value={form.comboProductIds}
                  onChange={(value) => setForm({ ...form, comboProductIds: value })}
                  emptyText="Chưa có sản phẩm để tạo combo."
                />
                <NumberField label="Giá combo" value={form.comboPrice ?? 0} onChange={(value) => setForm({ ...form, comboPrice: value > 0 ? value : null })} suffix="đ" compact />
              </div>
            ) : null}

            {form.promotionMode === "buy_x_get_y" ? (
              <div className="mt-4 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 md:grid-cols-2">
                <NumberField label="Mua số lượng" value={form.buyQuantity} onChange={(value) => setForm({ ...form, buyQuantity: value })} compact />
                <NumberField label="Tặng số lượng" value={form.getQuantity} onChange={(value) => setForm({ ...form, getQuantity: value })} compact />
                <p className="md:col-span-2 text-xs font-semibold text-emerald-700">
                  Hệ thống áp dụng trên các sản phẩm thuộc phạm vi đã chọn. Sản phẩm tặng được tính theo món có giá thấp nhất trong nhóm đủ điều kiện.
                </p>
              </div>
            ) : null}

            {form.promotionMode === "gift" ? (
              <SmartMultiSelect
                label="Sản phẩm quà tặng/khuyến mãi"
                options={products.map((product) => ({
                  id: product.id,
                  label: product.name,
                  meta: [product.productCode, product.brand, product.category, formatCurrency(product.price)].filter(Boolean).join(" • "),
                }))}
                value={form.giftProductIds}
                onChange={(value) => setForm({ ...form, giftProductIds: value })}
                emptyText="Chưa có sản phẩm để chọn làm quà tặng."
              />
            ) : null}

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Eye className="h-4 w-4 text-[#4169e1]" />
                Xem trước giá trị giảm
              </div>
              <NumberField label="Giá trị đơn giả lập" value={sampleOrderAmount} onChange={setSampleOrderAmount} suffix="đ" compact />
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <PreviewLine label="Khách được giảm" value={formatCurrency(previewDiscount)} positive />
                <PreviewLine label="Thanh toán còn" value={formatCurrency(Math.max(sampleOrderAmount - previewDiscount, 0))} />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-semibold text-white shadow-[0_16px_35px_rgba(65,105,225,0.18)] hover:bg-[#3157c9] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {isSaving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Tạo mã giảm giá"}
            </button>
          </section>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 xl:grid-cols-[1fr_auto_auto] xl:items-center">
            <div className="flex h-11 overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#4169e1] focus-within:ring-4 focus-within:ring-blue-100">
              <span className="grid w-11 place-items-center text-slate-400">
                <Search className="h-4 w-4" />
              </span>
              <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Tìm mã, phạm vi, điều kiện..." className="min-w-0 flex-1 text-sm font-medium outline-none placeholder:text-slate-400" />
            </div>
            <SegmentedFilter
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                ["all", "Tất cả"],
                ["active", "Đang chạy"],
                ["scheduled", "Sắp chạy"],
                ["paused", "Tạm tắt"],
                ["expired", "Hết hạn"],
                ["exhausted", "Hết lượt"],
              ]}
            />
            <SegmentedFilter
              value={scopeFilter}
              onChange={setScopeFilter}
              options={[
                ["all", "Mọi phạm vi"],
                ["category", "Danh mục"],
                ["product", "Sản phẩm"],
                ["shop", "Toàn shop"],
              ]}
            />
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px]">
              <thead>
                <tr className="border-b bg-slate-50 text-sm text-slate-700">
                  <th className="px-4 py-3 text-left font-semibold">Mã</th>
                  <th className="px-4 py-3 text-left font-semibold">Giá trị</th>
                  <th className="px-4 py-3 text-left font-semibold">Phạm vi</th>
                  <th className="px-4 py-3 text-left font-semibold">Điều kiện</th>
                  <th className="px-4 py-3 text-left font-semibold">Hiệu lực</th>
                  <th className="px-4 py-3 text-left font-semibold">Lượt dùng</th>
                  <th className="px-4 py-3 text-left font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-sm font-semibold text-slate-500">Đang tải mã giảm giá...</td></tr>
                ) : filteredVouchers.length ? filteredVouchers.map((voucher) => (
                  <tr key={voucher.id} className="border-b align-top hover:bg-blue-50/35">
                    <td className="px-4 py-4">
                      <div className="font-black tracking-wide text-[#4169e1]">{voucher.code}</div>
                      <p className="mt-1 text-xs font-semibold text-slate-500">{getVoucherScope(voucher) === "all" ? "Chiến dịch toàn shop" : "Chiến dịch có điều kiện"}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="inline-flex items-center gap-2 font-black text-[#d70018]">
                        <Percent className="h-4 w-4" />
                        {Number(voucher.type) === 0 ? `${voucher.discountValue}%` : formatCurrency(voucher.discountValue)}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-500">Tối đa: {formatCurrency(voucher.maxDiscountAmount)}</p>
                    </td>
                    <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                      {scopeLabel(voucher)}
                      <ScopeDetail voucher={voucher} categoryNameById={categoryNameById} productNameById={productNameById} />
                    </td>
                    <td className="px-4 py-4 text-sm font-semibold text-slate-600">
                      Đơn từ {formatCurrency(voucher.minOrderAmount)}
                    </td>
                    <td className="px-4 py-4 text-xs font-semibold leading-5 text-slate-600">
                      <p>{formatDate(voucher.startDate)}</p>
                      <p>{formatDate(voucher.endDate)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <UsageBar used={voucher.usedCount} limit={voucher.usageLimit} />
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={getVoucherStatus(voucher)} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <IconButton title="Sửa" onClick={() => edit(voucher)} icon={<Edit className="h-4 w-4" />} />
                        <IconButton title="Nhân bản" onClick={() => duplicate(voucher)} icon={<Copy className="h-4 w-4" />} />
                        <IconButton title={voucher.isActive ? "Tạm tắt" : "Bật mã"} onClick={() => toggleActive(voucher)} icon={<PauseCircle className="h-4 w-4" />} />
                        <IconButton danger title="Xóa" onClick={() => remove(voucher)} icon={<Trash2 className="h-4 w-4" />} />
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-sm font-semibold text-slate-500">Không có mã phù hợp bộ lọc.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayoutComponent>
  );
}

function normalizePayload(payload: VoucherPayload, scope: VoucherScope): VoucherPayload {
  return {
    ...payload,
    code: payload.code.trim().toUpperCase(),
    startDate: new Date(payload.startDate).toISOString(),
    endDate: new Date(`${payload.endDate.slice(0, 10)}T23:59:59`).toISOString(),
    minOrderAmount: Number(payload.minOrderAmount) || 0,
    discountValue: Number(payload.discountValue) || 0,
    maxDiscountAmount: payload.maxDiscountAmount && payload.maxDiscountAmount > 0 ? Number(payload.maxDiscountAmount) : null,
    usageLimit: Number(payload.usageLimit) || 0,
    applicableCategoryIds: scope === "category" ? payload.applicableCategoryIds : [],
    applicableProductIds: scope === "product" ? payload.applicableProductIds : [],
    applicableBrandIds: scope === "brand" ? payload.applicableBrandIds : [],
    applicableVariantIds: scope === "variant" ? payload.applicableVariantIds : [],
    promotionMode: payload.promotionMode || "discount",
    comboProductIds: payload.promotionMode === "combo" ? payload.comboProductIds : [],
    comboPrice: payload.promotionMode === "combo" && payload.comboPrice && payload.comboPrice > 0 ? Number(payload.comboPrice) : null,
    buyQuantity: payload.promotionMode === "buy_x_get_y" ? Number(payload.buyQuantity) || 0 : 0,
    getQuantity: payload.promotionMode === "buy_x_get_y" ? Number(payload.getQuantity) || 0 : 0,
    giftProductIds: payload.promotionMode === "gift" ? payload.giftProductIds : [],
  };
}

function getDirectDiscountCount(form: typeof emptyDirectDiscount) {
  if (form.scope === "category") return form.categoryIds.length;
  if (form.scope === "brand") return form.brandIds.length;
  if (form.scope === "product") return form.productIds.length;
  return form.variantIds.length;
}

function getScopeUnit(scope: DirectDiscountScope) {
  if (scope === "category") return "danh mục";
  if (scope === "brand") return "thương hiệu";
  if (scope === "variant") return "phân loại";
  return "sản phẩm";
}

function validateForm(payload: VoucherPayload, scope: VoucherScope) {
  if (!payload.code.trim()) return "Vui lòng nhập mã giảm giá.";
  if (payload.code.trim().length < 3) return "Mã giảm giá cần tối thiểu 3 ký tự.";
  if (payload.discountValue <= 0) return "Giá trị giảm phải lớn hơn 0.";
  if (payload.type === 0 && payload.discountValue > 100) return "Phần trăm giảm không được vượt quá 100%.";
  if (payload.usageLimit < 0) return "Số lượt dùng không được âm.";
  if (new Date(payload.endDate) < new Date(payload.startDate)) return "Ngày kết thúc phải sau ngày bắt đầu.";
  if (scope === "category" && payload.applicableCategoryIds.length === 0) return "Vui lòng chọn ít nhất một danh mục.";
  if (scope === "brand" && payload.applicableBrandIds.length === 0) return "Vui lòng chọn ít nhất một thương hiệu.";
  if (scope === "product" && payload.applicableProductIds.length === 0) return "Vui lòng chọn ít nhất một sản phẩm.";
  if (scope === "variant" && payload.applicableVariantIds.length === 0) return "Vui lòng chọn ít nhất một phân loại.";
  if (payload.promotionMode === "combo" && payload.comboProductIds.length < 2) return "Combo cần ít nhất 2 sản phẩm.";
  if (payload.promotionMode === "combo" && (!payload.comboPrice || payload.comboPrice <= 0)) return "Vui lòng nhập giá combo hợp lệ.";
  if (payload.promotionMode === "buy_x_get_y" && (payload.buyQuantity <= 0 || payload.getQuantity <= 0)) return "Mua X tặng Y cần số lượng mua và tặng lớn hơn 0.";
  if (payload.promotionMode === "gift" && payload.giftProductIds.length === 0) return "Vui lòng chọn ít nhất một sản phẩm quà tặng.";
  return null;
}

function getPromotionHint(mode: PromotionMode | string) {
  if (mode === "combo") return "Khách phải có đủ các sản phẩm trong combo, hệ thống giảm phần chênh lệch so với giá combo.";
  if (mode === "buy_x_get_y") return "Ví dụ mua 2 tặng 1: khách mua đủ 3 sản phẩm hợp lệ, món rẻ nhất được giảm.";
  if (mode === "gift") return "Khách thêm sản phẩm quà vào giỏ, hệ thống giảm giá trị quà khi đơn đạt phạm vi áp dụng.";
  return "Giảm theo phần trăm hoặc số tiền trên phạm vi sản phẩm đã chọn.";
}

function cleanVoucherCode(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
}

function normalizeSearchText(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function getVoucherScope(voucher: AdminVoucher): VoucherScope {
  if ((voucher.applicableVariantIds ?? []).length > 0) return "variant";
  if ((voucher.applicableBrandIds ?? []).length > 0) return "brand";
  if ((voucher.applicableProductIds ?? []).length > 0) return "product";
  if ((voucher.applicableCategoryIds ?? []).length > 0) return "category";
  return "all";
}

function scopeLabel(voucher: AdminVoucher) {
  if ((voucher.applicableVariantIds ?? []).length > 0) return `${voucher.applicableVariantIds.length} phân loại`;
  if ((voucher.applicableBrandIds ?? []).length > 0) return `${voucher.applicableBrandIds.length} thương hiệu`;
  if ((voucher.applicableProductIds ?? []).length > 0) return `${voucher.applicableProductIds.length} sản phẩm`;
  if ((voucher.applicableCategoryIds ?? []).length > 0) return `${voucher.applicableCategoryIds.length} danh mục`;
  return "Toàn bộ sản phẩm";
}

function getVoucherStatus(voucher: AdminVoucher): VoucherStatus {
  const now = Date.now();
  const start = new Date(voucher.startDate).getTime();
  const end = new Date(voucher.endDate).getTime();
  if (!voucher.isActive) return "paused";
  if (voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit) return "exhausted";
  if (now < start) return "scheduled";
  if (now > end) return "expired";
  return "active";
}

function calculatePreviewDiscount(payload: VoucherPayload, amount: number) {
  if (amount < payload.minOrderAmount) return 0;
  const rawDiscount = payload.type === 0 ? amount * payload.discountValue / 100 : payload.discountValue;
  const capped = payload.maxDiscountAmount && payload.maxDiscountAmount > 0 ? Math.min(rawDiscount, payload.maxDiscountAmount) : rawDiscount;
  return Math.round(Math.max(capped, 0));
}

function formatCurrency(value?: number | null) {
  if (!value) return "Không giới hạn";
  return `${value.toLocaleString("vi-VN")} đ`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("vi-VN");
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: "emerald" | "blue" | "rose" | "amber" }) {
  const colorClass = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    blue: "bg-blue-50 text-[#4169e1] border-blue-100",
    rose: "bg-rose-50 text-rose-700 border-rose-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
  }[color];
  return (
    <div className={`rounded-2xl border p-4 ${colorClass}`}>
      <div className="flex items-center justify-between">
        <span>{icon}</span>
        <span className="text-2xl font-semibold">{value.toLocaleString("vi-VN")}</span>
      </div>
      <p className="mt-2 text-sm font-semibold">{label}</p>
    </div>
  );
}

function Alert({ tone, message, onClose }: { tone: "success" | "error"; message: string; onClose: () => void }) {
  return (
    <div className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold ${tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
      <span>{message}</span>
      <button type="button" onClick={onClose}><X className="h-4 w-4" /></button>
    </div>
  );
}

function ScopeButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${active ? "border-[#4169e1] bg-blue-50 text-[#4169e1] ring-4 ring-blue-100" : "border-slate-200 text-slate-700 hover:border-blue-200 hover:bg-blue-50/60"}`}
    >
      {icon}
      {label}
    </button>
  );
}

function FieldBase({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs font-medium text-slate-500">{hint}</span> : null}
    </label>
  );
}

function NumberField({ label, value, onChange, suffix, hint, compact }: { label: string; value: number; onChange: (value: number) => void; suffix?: string; hint?: string; compact?: boolean }) {
  return (
    <FieldBase label={label} hint={hint}>
      <div className={`mt-2 flex overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#4169e1] focus-within:ring-4 focus-within:ring-blue-100 ${compact ? "h-10" : "h-11"}`}>
        <input type="number" min={0} value={value} onChange={(event) => onChange(Number(event.target.value) || 0)} className="min-w-0 flex-1 px-3 text-sm font-semibold outline-none" />
        {suffix ? <span className="grid min-w-10 place-items-center bg-slate-50 px-3 text-xs font-bold text-slate-500">{suffix}</span> : null}
      </div>
    </FieldBase>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <FieldBase label={label}>
      <input type="date" value={value.slice(0, 10)} onChange={(event) => onChange(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100" />
    </FieldBase>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return (
    <FieldBase label={label}>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100">
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
    </FieldBase>
  );
}

function SmartMultiSelect({ label, options, value, onChange, emptyText }: { label: string; options: Array<{ id: string; label: string; meta?: string }>; value: string[]; onChange: (value: string[]) => void; emptyText: string }) {
  const [query, setQuery] = useState("");
  const normalizedQuery = normalizeSearchText(query);
  const filtered = options.filter((option) => normalizeSearchText(`${option.label} ${option.meta ?? ""}`).includes(normalizedQuery));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  const selectFiltered = () => onChange(Array.from(new Set([...value, ...filtered.map((option) => option.id)])));

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <div className="flex gap-2">
          <button type="button" onClick={selectFiltered} className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-[#4169e1] ring-1 ring-blue-100">Chọn trang này</button>
          <button type="button" onClick={() => onChange([])} className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">Bỏ chọn</button>
        </div>
      </div>
      <div className="mt-2 flex h-10 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <span className="grid w-10 place-items-center text-slate-400"><Search className="h-4 w-4" /></span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm nhanh theo tên, mã, thương hiệu..." className="min-w-0 flex-1 text-sm font-medium outline-none" />
      </div>
      <div className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2">
        {filtered.length ? filtered.map((option) => {
          const checked = value.includes(option.id);
          return (
            <label key={option.id} className={`mb-1 flex cursor-pointer items-start gap-2 rounded-xl border px-2 py-2 text-sm transition ${checked ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-100 text-slate-700 hover:bg-blue-50"}`}>
              <input type="checkbox" checked={checked} onChange={() => toggle(option.id)} className="mt-1 h-4 w-4 accent-[#4169e1]" />
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold">{option.label}</span>
                {option.meta ? <span className="mt-0.5 block truncate text-xs font-medium text-slate-500">{option.meta}</span> : null}
              </span>
            </label>
          );
        }) : <p className="px-2 py-8 text-center text-sm font-semibold text-slate-500">{options.length ? "Không tìm thấy mục phù hợp." : emptyText}</p>}
      </div>
      <p className="mt-2 text-xs font-semibold text-slate-500">Đã chọn {value.length.toLocaleString("vi-VN")} mục.</p>
    </div>
  );
}

function PreviewLine({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return (
    <div className="rounded-xl bg-white px-3 py-2">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 font-semibold ${positive ? "text-emerald-600" : "text-slate-950"}`}>{value}</p>
    </div>
  );
}

function SegmentedFilter<T extends string>({ value, onChange, options, normalizeValue }: { value: T; onChange: (value: any) => void; options: string[][]; normalizeValue?: (value: string) => string }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
      {options.map(([optionValue, label]) => {
        const normalized = normalizeValue ? normalizeValue(optionValue) : optionValue;
        const active = value === normalized;
        return (
          <button key={optionValue} type="button" onClick={() => onChange(normalized)} className={`h-9 rounded-lg px-3 text-xs font-semibold transition ${active ? "bg-white text-[#4169e1] shadow-sm" : "text-slate-600 hover:bg-white"}`}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }: { status: VoucherStatus }) {
  const map = {
    active: "bg-emerald-100 text-emerald-700|Đang chạy",
    scheduled: "bg-blue-100 text-[#4169e1]|Sắp chạy",
    expired: "bg-rose-100 text-rose-700|Hết hạn",
    paused: "bg-slate-100 text-slate-500|Tạm tắt",
    exhausted: "bg-amber-100 text-amber-700|Hết lượt",
  }[status].split("|");
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-black ${map[0]}`}>{map[1]}</span>;
}

function UsageBar({ used, limit }: { used: number; limit: number }) {
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="w-32">
      <p className="text-xs font-bold text-slate-700">{used.toLocaleString("vi-VN")}/{limit > 0 ? limit.toLocaleString("vi-VN") : "∞"}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-[#4169e1]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function ScopeDetail({ voucher, categoryNameById, productNameById }: { voucher: AdminVoucher; categoryNameById: Map<string, string>; productNameById: Map<string, string> }) {
  const ids = getVoucherScope(voucher) === "product" ? voucher.applicableProductIds : voucher.applicableCategoryIds;
  if (!ids?.length) return null;
  const map = getVoucherScope(voucher) === "product" ? productNameById : categoryNameById;
  return <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-500">{ids.slice(0, 3).map((id) => map.get(id) ?? id).join(", ")}{ids.length > 3 ? "..." : ""}</p>;
}

function IconButton({ icon, title, onClick, danger }: { icon: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" title={title} onClick={onClick} className={`grid h-9 w-9 place-items-center rounded-xl border text-sm transition ${danger ? "border-red-100 text-red-600 hover:bg-red-50" : "border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]"}`}>
      {icon}
    </button>
  );
}
