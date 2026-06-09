"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import {
  AdminBrand,
  AdminCategory,
  AdminMarketingCampaign,
  AdminPriceChangeHistory,
  AdminProduct,
  HomepageSection,
  MarketingCampaignPayload,
  MarketingCampaignEmailPayload,
  MarketingDiscountScope,
  adminService,
} from "@/services/admin.service";
import {
  Clock3,
  Edit,
  History,
  Layers3,
  Mail,
  Megaphone,
  Percent,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";

const emptySection = { key: "", title: "", payloadJson: "{}", sortOrder: 0, isActive: true };
const now = new Date();
const emptyCampaign: MarketingCampaignPayload = {
  name: "",
  description: "",
  landingPageUrl: "/landing-pages/redragon",
  voucherCode: "",
  scope: "category",
  discountPercent: 10,
  startDate: toInputDateTime(now),
  endDate: toInputDateTime(new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)),
  isFlashSale: true,
  isActive: true,
  minQuantity: 0,
  vipOnly: false,
  badge: "",
  productIds: [],
  categoryIds: [],
  brandIds: [],
  variantIds: [],
};

const scopeLabels: Record<MarketingDiscountScope, string> = {
  category: "Theo danh mục",
  brand: "Theo thương hiệu",
  product: "Theo sản phẩm",
  variant: "Theo phân loại",
};
const controlClass = "h-10 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100";
const iconButtonClass = "inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white transition hover:border-slate-300 hover:bg-slate-50";

const emptyEmailForm: MarketingCampaignEmailPayload = {
  emails: [],
  includeRecentCustomers: false,
  recentCustomerLimit: 100,
  subject: "",
  previewText: "",
};

export default function MarketingPage() {
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [campaigns, setCampaigns] = useState<AdminMarketingCampaign[]>([]);
  const [history, setHistory] = useState<AdminPriceChangeHistory[]>([]);
  const [editingSection, setEditingSection] = useState<HomepageSection | null>(null);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);
  const [sectionForm, setSectionForm] = useState(emptySection);
  const [campaignForm, setCampaignForm] = useState<MarketingCampaignPayload>(emptyCampaign);
  const [emailCampaign, setEmailCampaign] = useState<AdminMarketingCampaign | null>(null);
  const [emailForm, setEmailForm] = useState<MarketingCampaignEmailPayload>(emptyEmailForm);
  const [emailText, setEmailText] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(Date.now());

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedCount = getSelectedCount(campaignForm);
  const activeFlashSales = campaigns.filter((item) => item.isActive && item.isFlashSale && new Date(item.endDate).getTime() > tick);
  const nextFlashSale = activeFlashSales.sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())[0];

  const variantItems = useMemo(
    () =>
      products
        .flatMap((product) =>
          (product.variants || []).map((variant) => ({
            id: variant.id || "",
            label: variant.name || product.name,
            meta: [variant.sku || product.productCode, product.name, formatMoney(variant.price)].filter(Boolean).join(" | "),
          }))
        )
        .filter((item) => item.id),
    [products]
  );

  async function loadData() {
    setError(null);
    const results = await Promise.allSettled([
      adminService.getHomepageSections(),
      adminService.getCategories(),
      adminService.getBrands(),
      adminService.getProducts(),
      adminService.getMarketingCampaigns(),
      adminService.getPriceChangeHistory(),
    ]);

    if (results[0].status === "fulfilled") setSections(results[0].value);
    if (results[1].status === "fulfilled") setCategories(results[1].value);
    if (results[2].status === "fulfilled") setBrands(results[2].value);
    if (results[3].status === "fulfilled") setProducts(results[3].value);
    if (results[4].status === "fulfilled") setCampaigns(results[4].value);
    if (results[5].status === "fulfilled") setHistory(results[5].value);

    const failed = [
      results[0].status === "rejected" ? "section trang chủ" : "",
      results[1].status === "rejected" ? "danh mục" : "",
      results[2].status === "rejected" ? "thương hiệu" : "",
      results[3].status === "rejected" ? "sản phẩm" : "",
      results[4].status === "rejected" ? "chiến dịch" : "",
      results[5].status === "rejected" ? "lịch sử giá" : "",
    ].filter(Boolean);

    if (failed.length) {
      setError(`Chưa tải được ${failed.join(", ")}. Vui lòng kiểm tra API hoặc quyền tài khoản.`);
    }
  }

  async function saveCampaign(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    if (!campaignForm.name.trim()) {
      setError("Vui lòng nhập tên chiến dịch.");
      return;
    }

    try {
      if (editingCampaignId) {
        await adminService.updateMarketingCampaign(editingCampaignId, campaignForm);
        setMessage("Đã cập nhật chiến dịch marketing.");
      } else {
        await adminService.createMarketingCampaign(campaignForm);
        setMessage("Đã tạo chiến dịch marketing.");
      }
      setEditingCampaignId(null);
      setCampaignForm(emptyCampaign);
      await loadData();
    } catch (requestError) {
      setError(getRequestMessage(requestError, "Chưa lưu được chiến dịch. Vui lòng kiểm tra lại thông tin."));
    }
  }

  async function applyCampaignDiscount() {
    setMessage(null);
    setError(null);

    if (!campaignForm.name.trim()) {
      setError("Vui lòng nhập tên chiến dịch trước khi áp dụng giảm giá.");
      return;
    }

    if (selectedCount === 0) {
      setError("Vui lòng chọn ít nhất một danh mục, thương hiệu, sản phẩm hoặc phân loại.");
      return;
    }

    try {
      const result = await adminService.applyProductDiscount({
        scope: campaignForm.scope,
        percent: campaignForm.discountPercent,
        campaignId: editingCampaignId || undefined,
        campaignName: campaignForm.name,
        description: campaignForm.description,
        landingPageUrl: campaignForm.landingPageUrl,
        voucherCode: campaignForm.voucherCode,
        startDate: campaignForm.startDate,
        endDate: campaignForm.endDate,
        isFlashSale: campaignForm.isFlashSale,
        minQuantity: campaignForm.minQuantity,
        vipOnly: campaignForm.vipOnly,
        createCampaign: !editingCampaignId,
        reason: campaignForm.name,
        categoryIds: campaignForm.categoryIds,
        brandIds: campaignForm.brandIds,
        productIds: campaignForm.productIds,
        variantIds: campaignForm.variantIds,
        badge: campaignForm.badge || `Sale -${campaignForm.discountPercent}%`,
      });
      setMessage(`Đã áp dụng cho ${result.productCount} sản phẩm và ${result.variantCount} phân loại. Lịch sử giá đã được ghi lại.`);
      setEditingCampaignId(null);
      setCampaignForm(emptyCampaign);
      await loadData();
    } catch (requestError) {
      setError(getRequestMessage(requestError, "Chưa áp dụng được giảm giá. Vui lòng kiểm tra phạm vi và phần trăm giảm."));
    }
  }

  async function submitSection(event: React.FormEvent) {
    event.preventDefault();
    JSON.parse(sectionForm.payloadJson || "{}");

    if (editingSection) {
      await adminService.updateHomepageSection(editingSection.id, sectionForm);
      setMessage("Đã cập nhật section trang chủ.");
    } else {
      await adminService.createHomepageSection(sectionForm);
      setMessage("Đã thêm section trang chủ.");
    }

    setEditingSection(null);
    setSectionForm(emptySection);
    await loadData();
  }

  function editCampaign(campaign: AdminMarketingCampaign) {
    setEditingCampaignId(campaign.id);
    setCampaignForm({
      name: campaign.name,
      description: campaign.description,
      landingPageUrl: campaign.landingPageUrl,
      voucherCode: campaign.voucherCode,
      scope: campaign.scope,
      discountPercent: campaign.discountPercent,
      startDate: toInputDateTime(new Date(campaign.startDate)),
      endDate: toInputDateTime(new Date(campaign.endDate)),
      isFlashSale: campaign.isFlashSale,
      isActive: campaign.isActive,
      minQuantity: campaign.minQuantity,
      vipOnly: campaign.vipOnly,
      badge: campaign.badge,
      productIds: campaign.productIds || [],
      categoryIds: campaign.categoryIds || [],
      brandIds: campaign.brandIds || [],
      variantIds: campaign.variantIds || [],
    });
  }

  async function deleteCampaign(campaign: AdminMarketingCampaign) {
    if (!window.confirm(`Xóa chiến dịch "${campaign.name}"?`)) return;
    await adminService.deleteMarketingCampaign(campaign.id);
    setMessage("Đã xóa chiến dịch.");
    await loadData();
  }

  async function rollbackCampaign(campaign: AdminMarketingCampaign) {
    if (!window.confirm(`Rollback toàn bộ giá của chiến dịch "${campaign.name}"?`)) return;
    const result = await adminService.rollbackMarketingCampaign(campaign.id);
    setMessage(`Đã rollback ${result.rolledBackCount} thay đổi giá của chiến dịch.`);
    await loadData();
  }

  function openEmailCampaign(campaign: AdminMarketingCampaign) {
    setEmailCampaign(campaign);
    setEmailText("");
    setEmailForm({
      ...emptyEmailForm,
      subject: `${campaign.isFlashSale ? "Flash sale" : "Ưu đãi"} ${campaign.name} - giảm ${campaign.discountPercent}% tại Huy Phát Electronics`,
      previewText: campaign.description || "Ưu đãi mới từ Huy Phát Electronics đang chờ bạn khám phá.",
    });
    setError(null);
    setMessage(null);
  }

  async function sendCampaignEmail(event: React.FormEvent) {
    event.preventDefault();
    if (!emailCampaign || sendingEmail) return;

    const emails = emailText
      .split(/[\s,;]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (emails.length === 0 && !emailForm.includeRecentCustomers) {
      setError("Vui lòng nhập email nhận hoặc chọn gửi cho khách hàng đã từng đặt hàng.");
      return;
    }

    try {
      setSendingEmail(true);
      setError(null);
      setMessage(null);
      const result = await adminService.sendMarketingCampaignEmail(emailCampaign.id, {
        ...emailForm,
        emails,
        recentCustomerLimit: Number(emailForm.recentCustomerLimit || 100),
      });
      setMessage(result.message || `Đã gửi ${result.sentCount}/${result.recipientCount} email marketing.`);
      setEmailCampaign(null);
      setEmailForm(emptyEmailForm);
      setEmailText("");
    } catch (requestError) {
      setError(getRequestMessage(requestError, "Chưa gửi được email marketing. Vui lòng kiểm tra danh sách email và cấu hình SMTP."));
    } finally {
      setSendingEmail(false);
    }
  }

  async function rollbackHistory(item: AdminPriceChangeHistory) {
    if (!window.confirm(`Rollback giá của "${item.productName}"?`)) return;
    await adminService.rollbackPriceChange(item.id);
    setMessage("Đã rollback giá sản phẩm.");
    await loadData();
  }

  function editSection(section: HomepageSection) {
    setEditingSection(section);
    setSectionForm({
      key: section.key,
      title: section.title,
      payloadJson: section.payloadJson,
      sortOrder: section.sortOrder,
      isActive: section.isActive,
    });
  }

  async function removeSection(section: HomepageSection) {
    if (!window.confirm(`Xóa section "${section.title}"?`)) return;
    await adminService.deleteHomepageSection(section.id);
    setMessage("Đã xóa section trang chủ.");
    await loadData();
  }

  function updateScope(scope: MarketingDiscountScope) {
    setCampaignForm({
      ...campaignForm,
      scope,
      categoryIds: [],
      brandIds: [],
      productIds: [],
      variantIds: [],
    });
  }

  return (
    <AdminLayoutComponent>
      <div className="space-y-5">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#4169e1]">Marketing</p>
              <h1 className="mt-2 text-2xl font-semibold text-slate-950">Chiến dịch bán hàng</h1>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
                Quản lý landing page, voucher, flash sale, điều kiện giảm giá nâng cao và lịch sử thay đổi giá.
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#2f55c8]"
            >
              <RotateCcw className="h-4 w-4" />
              Tải lại
            </button>
          </div>
        </section>

        {message ? <Notice tone="success">{message}</Notice> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {emailCampaign ? (
          <section className="rounded-lg border border-emerald-200 bg-white p-4 shadow-sm">
            <form onSubmit={sendCampaignEmail} className="space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Email marketing</p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-950">Gửi chiến dịch: {emailCampaign.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">Gửi email khuyến mãi theo template Huy Phát, có logo, voucher, thời gian áp dụng và sản phẩm nổi bật.</p>
                </div>
                <button type="button" onClick={() => setEmailCampaign(null)} className={iconButtonClass} aria-label="Đóng">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <Field label="Tiêu đề email">
                  <input value={emailForm.subject} onChange={(event) => setEmailForm({ ...emailForm, subject: event.target.value })} className={controlClass} />
                </Field>
                <Field label="Nội dung mở đầu">
                  <input value={emailForm.previewText} onChange={(event) => setEmailForm({ ...emailForm, previewText: event.target.value })} className={controlClass} />
                </Field>
                <Field label="Email nhận, cách nhau bằng dấu phẩy hoặc xuống dòng" className="lg:col-span-2">
                  <textarea value={emailText} onChange={(event) => setEmailText(event.target.value)} rows={4} placeholder="khach1@email.com, khach2@email.com" className={`${controlClass} min-h-[112px] py-2`} />
                </Field>
                <label className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700">
                  <input type="checkbox" checked={emailForm.includeRecentCustomers} onChange={(event) => setEmailForm({ ...emailForm, includeRecentCustomers: event.target.checked })} />
                  Gửi thêm cho khách đã từng đặt hàng
                </label>
                <Field label="Số khách gần nhất">
                  <input type="number" min={1} max={500} value={emailForm.recentCustomerLimit} onChange={(event) => setEmailForm({ ...emailForm, recentCustomerLimit: Number(event.target.value) })} className={controlClass} />
                </Field>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setEmailCampaign(null)} className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Hủy
                </button>
                <button disabled={sendingEmail} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-emerald-300">
                  <Send className="h-4 w-4" />
                  {sendingEmail ? "Đang gửi..." : "Gửi email"}
                </button>
              </div>
            </form>
          </section>
        ) : null}

        <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard icon={Megaphone} label="Chiến dịch" value={campaigns.length.toString()} note={`${campaigns.filter((item) => item.isActive).length} đang bật`} />
          <MetricCard icon={Zap} label="Flash sale" value={activeFlashSales.length.toString()} note={nextFlashSale ? getCountdownLabel(nextFlashSale.endDate, tick) : "Chưa có flash sale"} />
          <MetricCard icon={Layers3} label="Sản phẩm áp dụng" value={selectedCount.toString()} note={scopeLabels[campaignForm.scope]} />
          <MetricCard icon={History} label="Lịch sử giá" value={history.length.toString()} note={`${history.filter((item) => item.rolledBackAt).length} đã rollback`} />
        </section>

        <form onSubmit={saveCampaign} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#d70018]">Thiết lập chiến dịch</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">{editingCampaignId ? "Cập nhật chiến dịch" : "Tạo chiến dịch marketing mới"}</h2>
              <p className="mt-1 text-sm text-slate-600">Có thể lưu chiến dịch trước hoặc áp dụng giảm giá ngay để ghi lịch sử giá.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:border-[#4169e1] hover:text-[#4169e1]">
                <Save className="h-4 w-4" />
                Lưu chiến dịch
              </button>
              <button type="button" onClick={applyCampaignDiscount} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#d70018] px-4 text-sm font-semibold text-white hover:bg-[#bd0015]">
                <Percent className="h-4 w-4" />
                Áp dụng giảm giá
              </button>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-4">
            <Field label="Tên chiến dịch" className="lg:col-span-2">
              <input value={campaignForm.name} onChange={(event) => setCampaignForm({ ...campaignForm, name: event.target.value })} placeholder="Ví dụ: Flash sale Redragon cuối tuần" className={controlClass} />
            </Field>
            <Field label="Landing page">
              <input value={campaignForm.landingPageUrl} onChange={(event) => setCampaignForm({ ...campaignForm, landingPageUrl: event.target.value })} placeholder="/landing-pages/redragon" className={controlClass} />
            </Field>
            <Field label="Voucher">
              <input value={campaignForm.voucherCode} onChange={(event) => setCampaignForm({ ...campaignForm, voucherCode: event.target.value.toUpperCase() })} placeholder="REDRAGON15" className={controlClass} />
            </Field>
            <Field label="Thời gian bắt đầu">
              <input type="datetime-local" value={campaignForm.startDate} onChange={(event) => setCampaignForm({ ...campaignForm, startDate: event.target.value })} className={controlClass} />
            </Field>
            <Field label="Thời gian kết thúc">
              <input type="datetime-local" value={campaignForm.endDate} onChange={(event) => setCampaignForm({ ...campaignForm, endDate: event.target.value })} className={controlClass} />
            </Field>
            <Field label="Giảm (%)">
              <input type="number" min={1} max={99} value={campaignForm.discountPercent} onChange={(event) => setCampaignForm({ ...campaignForm, discountPercent: Number(event.target.value) })} className={controlClass} />
            </Field>
            <Field label="Nhãn sale">
              <input value={campaignForm.badge} onChange={(event) => setCampaignForm({ ...campaignForm, badge: event.target.value })} placeholder="Sale độc quyền" className={controlClass} />
            </Field>
            <Field label="Mô tả" className="lg:col-span-2">
              <textarea value={campaignForm.description} onChange={(event) => setCampaignForm({ ...campaignForm, description: event.target.value })} rows={3} placeholder="Ghi chú nội bộ: nhóm sản phẩm, mục tiêu, ngân sách..." className={`${controlClass} min-h-[84px] py-2`} />
            </Field>
            <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 lg:col-span-2 md:grid-cols-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={campaignForm.isFlashSale} onChange={(event) => setCampaignForm({ ...campaignForm, isFlashSale: event.target.checked })} />
                Flash sale
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={campaignForm.vipOnly} onChange={(event) => setCampaignForm({ ...campaignForm, vipOnly: event.target.checked })} />
                Chỉ khách VIP
              </label>
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                Số lượng tối thiểu
                <input type="number" min={0} value={campaignForm.minQuantity} onChange={(event) => setCampaignForm({ ...campaignForm, minQuantity: Number(event.target.value) })} className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none" />
              </label>
              <div className="md:col-span-3 rounded-md bg-white px-3 py-2 text-sm font-semibold text-slate-700">
                <Clock3 className="mr-2 inline h-4 w-4 text-[#d70018]" />
                {campaignForm.isFlashSale ? getCountdownLabel(campaignForm.endDate, tick) : "Countdown sẽ hiện khi bật Flash sale"}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-950">Phạm vi áp dụng</p>
                <p className="text-xs text-slate-500">Chọn riêng danh mục, thương hiệu, sản phẩm hoặc từng phân loại.</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                {(["category", "brand", "product", "variant"] as MarketingDiscountScope[]).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => updateScope(scope)}
                    className={`h-9 rounded-md border px-3 text-xs font-semibold transition ${
                      campaignForm.scope === scope ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {scopeLabels[scope]}
                  </button>
                ))}
              </div>
            </div>

            {campaignForm.scope === "category" ? (
              <SelectionGrid
                items={categories.map((category) => ({ id: category.id, label: category.name }))}
                selected={campaignForm.categoryIds}
                onToggle={(id) => setCampaignForm({ ...campaignForm, categoryIds: toggleId(campaignForm.categoryIds, id) })}
                emptyText="Chưa có danh mục để chọn."
              />
            ) : null}
            {campaignForm.scope === "brand" ? (
              <SelectionGrid
                items={brands.map((brand) => ({ id: brand.id, label: brand.name, meta: brand.slug }))}
                selected={campaignForm.brandIds}
                onToggle={(id) => setCampaignForm({ ...campaignForm, brandIds: toggleId(campaignForm.brandIds, id) })}
                emptyText="Chưa có thương hiệu để chọn."
              />
            ) : null}
            {campaignForm.scope === "product" ? (
              <SelectionGrid
                items={products.map((product) => ({
                  id: product.id,
                  label: product.name,
                  meta: [product.productCode, product.category, product.brand, formatMoney(product.price)].filter(Boolean).join(" | "),
                }))}
                selected={campaignForm.productIds}
                onToggle={(id) => setCampaignForm({ ...campaignForm, productIds: toggleId(campaignForm.productIds, id) })}
                emptyText="Chưa có sản phẩm để chọn."
              />
            ) : null}
            {campaignForm.scope === "variant" ? (
              <SelectionGrid
                items={variantItems}
                selected={campaignForm.variantIds}
                onToggle={(id) => setCampaignForm({ ...campaignForm, variantIds: toggleId(campaignForm.variantIds, id) })}
                emptyText="Sản phẩm hiện chưa có dữ liệu phân loại."
              />
            ) : null}
          </div>
        </form>

        <section className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <SectionTitle icon={Megaphone} title="Danh sách chiến dịch" />
            <div className="mt-3 space-y-2">
              {campaigns.length ? (
                campaigns.map((campaign) => (
                  <article key={campaign.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-950">{campaign.name}</h3>
                          <StatusPill active={campaign.isActive} />
                          {campaign.isFlashSale ? <span className="rounded-full bg-red-50 px-2 py-1 text-xs font-semibold text-[#d70018]">Flash sale</span> : null}
                          {campaign.vipOnly ? <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">VIP</span> : null}
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{campaign.description || "Chưa có mô tả."}</p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-slate-500">
                          <span>{scopeLabels[campaign.scope]}</span>
                          <span>{campaign.discountPercent}%</span>
                          <span>{formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}</span>
                          {campaign.voucherCode ? <span>Voucher: {campaign.voucherCode}</span> : null}
                          {campaign.minQuantity > 0 ? <span>Từ {campaign.minQuantity} sản phẩm</span> : null}
                        </div>
                        {campaign.isFlashSale ? <p className="mt-2 text-sm font-semibold text-[#d70018]">{getCountdownLabel(campaign.endDate, tick)}</p> : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button type="button" onClick={() => openEmailCampaign(campaign)} className={`${iconButtonClass} text-emerald-700`} title="Gửi email marketing">
                          <Mail className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => editCampaign(campaign)} className={`${iconButtonClass} text-[#4169e1]`}>
                          <Edit className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => rollbackCampaign(campaign)} className={`${iconButtonClass} text-amber-700`}>
                          <RotateCcw className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => deleteCampaign(campaign)} className={`${iconButtonClass} text-[#d70018]`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <EmptyState text="Chưa có chiến dịch marketing." />
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <SectionTitle icon={History} title="Lịch sử giá và rollback" />
            <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {history.length ? (
                history.map((item) => (
                  <article key={item.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="line-clamp-2 text-sm font-semibold text-slate-950">{item.productName}</h3>
                        <p className="mt-1 line-clamp-1 text-xs text-slate-500">{item.variantName || item.sku || "Không có phân loại"}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${item.isRollback ? "bg-slate-100 text-slate-600" : "bg-red-50 text-[#d70018]"}`}>
                        {item.isRollback ? "Rollback" : `-${item.discountPercent}%`}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-md bg-slate-50 p-2 text-sm font-semibold">
                      <span className="text-slate-500">Giá cũ</span>
                      <span className="text-right text-slate-950">{formatMoney(item.oldPrice)}</span>
                      <span className="text-slate-500">Giá mới</span>
                      <span className="text-right text-[#d70018]">{formatMoney(item.newPrice)}</span>
                    </div>
                    <div className="mt-2 text-xs leading-5 text-slate-500">
                      <p>{item.campaignName || item.reason}</p>
                      <p>{formatDate(item.changedAt)} bởi {item.changedBy || "Admin"}</p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(item.rolledBackAt) || item.isRollback}
                      onClick={() => rollbackHistory(item)}
                      className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-slate-200 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {item.rolledBackAt ? "Đã rollback" : "Rollback giá"}
                    </button>
                  </article>
                ))
              ) : (
                <EmptyState text="Chưa có lịch sử thay đổi giá." />
              )}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <SectionTitle icon={Sparkles} title="Section trang chủ" />
          <form onSubmit={submitSection} className="mt-3 grid gap-3 lg:grid-cols-2">
            <input required value={sectionForm.title} onChange={(event) => setSectionForm({ ...sectionForm, title: event.target.value })} placeholder="Tiêu đề section" className={controlClass} />
            <input required value={sectionForm.key} onChange={(event) => setSectionForm({ ...sectionForm, key: event.target.value })} placeholder="Key section" className={controlClass} />
            <input type="number" value={sectionForm.sortOrder} onChange={(event) => setSectionForm({ ...sectionForm, sortOrder: Number(event.target.value) })} placeholder="Thứ tự" className={controlClass} />
            <label className="flex h-10 items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={sectionForm.isActive} onChange={(event) => setSectionForm({ ...sectionForm, isActive: event.target.checked })} />
              Đang bật
            </label>
            <textarea value={sectionForm.payloadJson} onChange={(event) => setSectionForm({ ...sectionForm, payloadJson: event.target.value })} rows={5} className={`${controlClass} min-h-[120px] py-2 font-mono lg:col-span-2`} />
            <div className="flex justify-end lg:col-span-2">
              <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-semibold text-white">
                <Save className="h-4 w-4" />
                {editingSection ? "Lưu section" : "Thêm section"}
              </button>
            </div>
          </form>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-[760px] w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-3 font-semibold">Key</th>
                  <th className="px-3 py-3 font-semibold">Tiêu đề</th>
                  <th className="px-3 py-3 font-semibold">Thứ tự</th>
                  <th className="px-3 py-3 font-semibold">Trạng thái</th>
                  <th className="px-3 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {sections.map((section) => (
                  <tr key={section.id} className="border-t border-slate-100">
                    <td className="px-3 py-3 font-mono font-semibold text-slate-700">{section.key}</td>
                    <td className="px-3 py-3 font-semibold text-slate-950">{section.title}</td>
                    <td className="px-3 py-3 text-slate-600">{section.sortOrder}</td>
                    <td className="px-3 py-3"><StatusPill active={section.isActive} /></td>
                    <td className="px-3 py-3 text-right">
                      <button onClick={() => editSection(section)} className="mr-2 rounded-md border border-slate-200 px-3 py-2 font-semibold text-[#4169e1]">Sửa</button>
                      <button onClick={() => removeSection(section)} className="rounded-md border border-red-100 px-3 py-2 font-semibold text-[#d70018]">Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayoutComponent>
  );
}

function SelectionGrid({
  items,
  selected,
  onToggle,
  emptyText,
}: {
  items: Array<{ id: string; label: string; meta?: string }>;
  selected: string[];
  onToggle: (id: string) => void;
  emptyText: string;
}) {
  const [query, setQuery] = useState("");
  const filteredItems = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => `${item.label} ${item.meta || ""}`.toLowerCase().includes(term));
  }, [items, query]);

  return (
    <div className="rounded-lg bg-white p-2">
      <div className="relative mb-2">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm nhanh..." className="h-9 w-full rounded-md border border-slate-200 pl-9 pr-3 text-sm font-medium outline-none focus:border-[#4169e1]" />
      </div>
      <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
        {filteredItems.length ? filteredItems.map((item) => {
          const checked = selected.includes(item.id);
          return (
            <label key={item.id} className={`flex min-h-16 cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-sm transition ${checked ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 text-slate-700 hover:border-slate-300"}`}>
              <input type="checkbox" checked={checked} onChange={() => onToggle(item.id)} className="mt-1" />
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold">{item.label}</span>
                {item.meta ? <span className="mt-1 line-clamp-1 block text-xs text-slate-500">{item.meta}</span> : null}
              </span>
            </label>
          );
        }) : (
          <p className="col-span-full rounded-md bg-slate-50 px-3 py-4 text-sm font-semibold text-slate-500">{items.length ? "Không tìm thấy dữ liệu phù hợp." : emptyText}</p>
        )}
      </div>
    </div>
  );
}

function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`grid gap-1 text-sm font-semibold text-slate-700 ${className}`}>
      {label}
      {children}
    </label>
  );
}

function MetricCard({ icon: Icon, label, value, note }: { icon: React.ElementType; label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <span className="rounded-md bg-blue-50 p-2 text-[#4169e1]">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 line-clamp-1 text-xs font-medium text-slate-500">{note}</p>
    </div>
  );
}

function SectionTitle({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="rounded-md bg-slate-100 p-2 text-slate-700">
        <Icon className="h-4 w-4" />
      </span>
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
    </div>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{active ? "Đang bật" : "Đang tắt"}</span>;
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm font-semibold text-slate-500">{text}</p>;
}

function Notice({ children, tone }: { children: React.ReactNode; tone: "success" | "danger" }) {
  return (
    <div className={`rounded-lg border px-4 py-3 text-sm font-semibold ${tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
      {children}
    </div>
  );
}

function getSelectedCount(form: MarketingCampaignPayload) {
  if (form.scope === "category") return form.categoryIds.length;
  if (form.scope === "brand") return form.brandIds.length;
  if (form.scope === "product") return form.productIds.length;
  return form.variantIds.length;
}

function toggleId(items: string[], id: string) {
  return items.includes(id) ? items.filter((item) => item !== id) : [...items, id];
}

function toInputDateTime(date: Date) {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const offset = safeDate.getTimezoneOffset() * 60000;
  return new Date(safeDate.getTime() - offset).toISOString().slice(0, 16);
}

function getCountdownLabel(dateValue: string, currentTick: number) {
  const end = new Date(dateValue).getTime();
  const diff = end - currentTick;
  if (Number.isNaN(end)) return "Thời gian chưa hợp lệ";
  if (diff <= 0) return "Đã kết thúc";

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return days > 0
    ? `Còn ${days} ngày ${hours} giờ ${minutes} phút`
    : `Còn ${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

function formatMoney(value: number) {
  return `${Number(value || 0).toLocaleString("vi-VN")} đ`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getRequestMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error && "response" in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    if (typeof response?.data === "string") return response.data;
  }
  return fallback;
}
