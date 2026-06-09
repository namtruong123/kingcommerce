"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Copy, Eye, FileText, Plus, Printer, RefreshCw, Send, ShoppingCart, Trash2 } from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminProduct, AdminQuotation, AdminQuotationItem, AdminQuotationPayload, adminService } from "@/services/admin.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";
const money = (value: number) => `${Math.round(Number(value || 0)).toLocaleString("vi-VN")}đ`;
const todayPlus = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const statusLabel: Record<string, string> = { draft: "Nháp", sent: "Đã gửi", viewed: "Khách đã xem", approved: "Đã duyệt", expired: "Hết hạn" };
const templateLabel: Record<string, string> = { retail: "Khách lẻ", dealer: "Đại lý", project: "Dự án" };

const emptyItem = (): AdminQuotationItem => ({
  productId: null,
  productVariantId: null,
  productName: "",
  productCode: "",
  thumbnail: "",
  quantity: 1,
  unitPrice: 0,
  discountPercent: 0,
  discountAmount: 0,
  note: "",
});

const emptyForm = (): AdminQuotationPayload => ({
  status: "draft",
  templateType: "retail",
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  companyName: "",
  taxCode: "",
  billingAddress: "",
  shippingAddress: "",
  note: "Giá và tồn kho được xác nhận tại thời điểm khách duyệt báo giá.",
  discountAmount: 0,
  vatPercent: 10,
  shippingFee: 0,
  validUntil: todayPlus(7),
  items: [emptyItem()],
});

export default function AdminQuotationsPage() {
  const [quotations, setQuotations] = useState<AdminQuotation[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [form, setForm] = useState<AdminQuotationPayload>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    const activeProducts = products.filter((item) => item.status === "active");
    if (!query) return activeProducts.slice(0, 80);
    return activeProducts
      .filter((item) => [item.productCode, item.name, item.brand, item.category].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)))
      .slice(0, 80);
  }, [productSearch, products]);

  const totals = useMemo(() => {
    const itemSubtotal = form.items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0);
    const itemDiscount = form.items.reduce((sum, item) => {
      const line = Number(item.quantity || 0) * Number(item.unitPrice || 0);
      return sum + Number(item.discountAmount || 0) + (line * Number(item.discountPercent || 0)) / 100;
    }, 0);
    const discount = itemDiscount + Number(form.discountAmount || 0);
    const taxable = Math.max(0, itemSubtotal - discount);
    const vat = Math.round((taxable * Number(form.vatPercent || 0)) / 100);
    return { subTotal: itemSubtotal, discount, vat, total: taxable + vat + Number(form.shippingFee || 0) };
  }, [form]);

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [nextQuotes, nextProducts] = await Promise.all([
        adminService.getQuotations(statusFilter ? { status: statusFilter } : undefined),
        adminService.getProducts(),
      ]);
      setQuotations(nextQuotes);
      setProducts(nextProducts);
    } catch (err) {
      console.error(err);
      setError("Không thể tải dữ liệu báo giá. Vui lòng kiểm tra backend hoặc đăng nhập admin lại.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const setItem = (index: number, patch: Partial<AdminQuotationItem>) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  };

  const chooseProduct = (index: number, productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    const variant = product.variants?.find((item) => item.isDefault) || product.variants?.[0];
    setItem(index, {
      productId: product.id,
      productVariantId: variant?.id || null,
      productName: product.name,
      productCode: variant?.sku || product.productCode,
      thumbnail: variant?.image || product.thumbnail || product.image,
      unitPrice: Number(variant?.price || product.price || 0),
    });
  };

  const saveQuotation = async () => {
    setError("");
    setMessage("");
    if (!form.customerName.trim()) {
      setError("Vui lòng nhập tên khách hàng trước khi lưu báo giá.");
      return;
    }
    if (!form.items.some((item) => item.productName.trim() && Number(item.quantity) > 0)) {
      setError("Vui lòng thêm ít nhất một sản phẩm hợp lệ.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = { ...form, validUntil: new Date(form.validUntil).toISOString(), items: form.items.filter((item) => item.productName.trim()) };
      const saved = editingId ? await adminService.updateQuotation(editingId, payload) : await adminService.createQuotation(payload);
      setEditingId(saved.id);
      setForm(toPayload(saved));
      setMessage(`Đã lưu báo giá ${saved.quoteCode}.`);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Không thể lưu báo giá. Vui lòng kiểm tra khách hàng, sản phẩm và giá.");
    } finally {
      setIsSaving(false);
    }
  };

  const editQuotation = (quote: AdminQuotation) => {
    setEditingId(quote.id);
    setForm(toPayload(quote));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (action: () => Promise<unknown>, done: string) => {
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(done);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Thao tác chưa thành công. Vui lòng kiểm tra trạng thái báo giá.");
    }
  };

  const publicLink = (quote: AdminQuotation) => `${window.location.origin}${quote.publicUrl}`;

  return (
    <AdminLayoutComponent>
      <div className="space-y-5">
        <section className="rounded-md border border-blue-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4169e1]">Professional quotation</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Báo giá chuyên nghiệp</h1>
              <p className="mt-1 text-sm font-medium text-slate-500">
                Tạo báo giá dự án, đại lý và khách lẻ trong một màn hình. Có link online, theo dõi lượt xem và chuyển thành đơn hàng.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700">
                <option value="">Tất cả trạng thái</option>
                {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button onClick={loadData} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-bold text-white">
                <RefreshCw className="h-4 w-4" /> Làm mới
              </button>
            </div>
          </div>
        </section>

        {error ? <Notice tone="error">{error}</Notice> : null}
        {message ? <Notice tone="success">{message}</Notice> : null}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="space-y-5 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">{editingId ? "Cập nhật báo giá" : "Tạo báo giá mới"}</h2>
                <p className="text-sm font-medium text-slate-500">Các trường chính được đặt sẵn để sale nhập nhanh.</p>
              </div>
              <button onClick={() => { setEditingId(null); setForm(emptyForm()); setMessage(""); setError(""); }} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700">
                <Plus className="h-4 w-4" /> Báo giá mới
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Tên khách hàng *" value={form.customerName} onChange={(value) => setForm({ ...form, customerName: value })} />
              <Field label="Điện thoại" value={form.customerPhone} onChange={(value) => setForm({ ...form, customerPhone: value })} />
              <Field label="Email" value={form.customerEmail} onChange={(value) => setForm({ ...form, customerEmail: value })} />
              <Field label="Công ty" value={form.companyName} onChange={(value) => setForm({ ...form, companyName: value })} />
              <Field label="Mã số thuế" value={form.taxCode} onChange={(value) => setForm({ ...form, taxCode: value })} />
              <label className="text-sm font-semibold text-slate-700">
                Mẫu báo giá
                <select value={form.templateType} onChange={(event) => setForm({ ...form, templateType: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                  {Object.entries(templateLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <Field label="Địa chỉ giao hàng" value={form.shippingAddress} onChange={(value) => setForm({ ...form, shippingAddress: value })} className="md:col-span-2" />
              <Field label="Hiệu lực đến" value={form.validUntil.slice(0, 10)} type="date" onChange={(value) => setForm({ ...form, validUntil: value })} />
            </div>

            <div className="space-y-3">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-950">Sản phẩm báo giá</h2>
                  <p className="text-xs font-medium text-slate-500">Chọn sản phẩm có sẵn hoặc nhập tay nếu là combo/dịch vụ.</p>
                </div>
                <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Tìm mã, tên, thương hiệu..." className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold md:w-72" />
              </div>

              {form.items.map((item, index) => (
                <div key={index} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 lg:grid-cols-[minmax(0,1.8fr)_90px_130px_100px_44px]">
                  <div>
                    <select value={item.productId || ""} onChange={(event) => chooseProduct(index, event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                      <option value="">Chọn sản phẩm hoặc nhập tay</option>
                      {filteredProducts.map((product) => <option key={product.id} value={product.id}>{product.productCode} - {product.name}</option>)}
                    </select>
                    <div className="mt-2 grid gap-2 md:grid-cols-[1fr_150px]">
                      <input value={item.productName} onChange={(event) => setItem(index, { productName: event.target.value })} placeholder="Tên sản phẩm" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold" />
                      <input value={item.productCode} onChange={(event) => setItem(index, { productCode: event.target.value })} placeholder="Mã hàng" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold" />
                    </div>
                  </div>
                  <NumberField label="Số lượng" value={item.quantity} onChange={(value) => setItem(index, { quantity: value })} />
                  <NumberField label="Đơn giá" value={item.unitPrice} onChange={(value) => setItem(index, { unitPrice: value })} />
                  <NumberField label="CK %" value={item.discountPercent} onChange={(value) => setItem(index, { discountPercent: value })} />
                  <button onClick={() => setForm({ ...form, items: form.items.length > 1 ? form.items.filter((_, itemIndex) => itemIndex !== index) : [emptyItem()] })} className="grid h-10 place-items-center rounded-xl bg-white text-red-600 shadow-sm" title="Xóa dòng">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              <button onClick={() => setForm({ ...form, items: [...form.items, emptyItem()] })} className="inline-flex h-10 items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-bold text-[#4169e1]">
                <Plus className="h-4 w-4" /> Thêm sản phẩm
              </button>
            </div>

            <textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} className="min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm font-medium" placeholder="Điều kiện báo giá, bảo hành, thanh toán, giao hàng..." />
          </section>

          <aside className="space-y-3 rounded-md border border-slate-200 bg-white p-5 shadow-sm xl:sticky xl:top-5 xl:self-start">
            <div className="flex items-center gap-2">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-50 text-[#4169e1]"><FileText className="h-5 w-5" /></div>
              <div><h2 className="text-base font-semibold text-slate-950">Tổng báo giá</h2><p className="text-xs font-medium text-slate-500">VAT, chiết khấu, vận chuyển</p></div>
            </div>
            <NumberField label="Chiết khấu chung" value={form.discountAmount} onChange={(value) => setForm({ ...form, discountAmount: value })} />
            <NumberField label="VAT %" value={form.vatPercent} onChange={(value) => setForm({ ...form, vatPercent: value })} />
            <NumberField label="Phí vận chuyển" value={form.shippingFee} onChange={(value) => setForm({ ...form, shippingFee: value })} />
            <Summary label="Tạm tính" value={money(totals.subTotal)} />
            <Summary label="Chiết khấu" value={`-${money(totals.discount)}`} />
            <Summary label="VAT" value={money(totals.vat)} />
            <Summary label="Tổng cộng" value={money(totals.total)} strong />
            <button onClick={saveQuotation} disabled={isSaving} className="h-11 w-full rounded-xl bg-[#4169e1] text-sm font-bold text-white shadow-lg shadow-blue-600/20 disabled:opacity-60">
              {isSaving ? "Đang lưu..." : editingId ? "Cập nhật báo giá" : "Tạo báo giá"}
            </button>
          </aside>
        </div>

        <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
            <div><h2 className="text-lg font-semibold text-slate-950">Danh sách báo giá</h2><p className="text-xs font-medium text-slate-500">Theo dõi trạng thái gửi, lượt xem và chuyển đơn.</p></div>
            <p className="text-sm font-bold text-slate-500">{quotations.length} báo giá</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr><th className="p-3">Mã</th><th>Khách hàng</th><th>Mẫu</th><th>Giá trị</th><th>Trạng thái</th><th>Đã xem</th><th>Hiệu lực</th><th>Thao tác</th></tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} className="p-8 text-center font-bold text-slate-500">Đang tải...</td></tr>
                ) : quotations.length === 0 ? (
                  <tr><td colSpan={8} className="p-8 text-center font-bold text-slate-500">Chưa có báo giá.</td></tr>
                ) : quotations.map((quote) => (
                  <tr key={quote.id} className="border-t border-slate-100 align-top">
                    <td className="p-3 font-bold text-[#4169e1]">{quote.quoteCode}</td>
                    <td><b className="text-slate-950">{quote.customerName}</b><span className="mt-0.5 block text-xs font-medium text-slate-500">{quote.companyName || quote.customerPhone || quote.customerEmail || "Chưa có liên hệ"}</span></td>
                    <td>{templateLabel[quote.templateType] || quote.templateType}</td>
                    <td className="font-bold text-red-600">{money(quote.totalAmount)}</td>
                    <td><StatusBadge status={quote.status} /></td>
                    <td><b>{quote.viewCount}</b> lần{quote.viewedAt ? <span className="block text-xs font-semibold text-emerald-600">{new Date(quote.viewedAt).toLocaleString("vi-VN")}</span> : null}</td>
                    <td>{new Date(quote.validUntil).toLocaleDateString("vi-VN")}</td>
                    <td>
                      <div className="flex flex-wrap gap-2 py-2">
                        <button onClick={() => editQuotation(quote)} className={actionClass}>Sửa</button>
                        <button onClick={() => navigator.clipboard.writeText(publicLink(quote))} className={actionClass}><Copy className="h-3.5 w-3.5" /> Link</button>
                        <a href={quote.publicUrl} target="_blank" className={actionClass}><Eye className="h-3.5 w-3.5" /> Xem</a>
                        <a href={`${API_BASE_URL}/quotations/${quote.publicToken}/print`} target="_blank" className={actionClass}><Printer className="h-3.5 w-3.5" /> PDF</a>
                        <button onClick={() => runAction(() => adminService.sendQuotation(quote.id), "Đã chuyển trạng thái đã gửi.")} className={actionClass}><Send className="h-3.5 w-3.5" /> Gửi</button>
                        <button onClick={() => runAction(() => adminService.approveQuotation(quote.id), "Đã duyệt báo giá.")} className={actionClass}><CheckCircle2 className="h-3.5 w-3.5" /> Duyệt</button>
                        <button onClick={() => runAction(() => adminService.convertQuotationToOrder(quote.id), "Đã chuyển báo giá thành đơn hàng.")} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#ff9418] px-2.5 text-xs font-bold text-white"><ShoppingCart className="h-3.5 w-3.5" /> Chuyển đơn</button>
                      </div>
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

function toPayload(quote: AdminQuotation): AdminQuotationPayload {
  return {
    status: quote.status,
    templateType: quote.templateType,
    customerName: quote.customerName || "",
    customerPhone: quote.customerPhone || "",
    customerEmail: quote.customerEmail || "",
    companyName: quote.companyName || "",
    taxCode: quote.taxCode || "",
    billingAddress: quote.billingAddress || "",
    shippingAddress: quote.shippingAddress || "",
    note: quote.note || "",
    discountAmount: Math.max(0, Number(quote.discountAmount || 0) - (quote.items || []).reduce((sum, item) => sum + Number(item.discountAmount || 0), 0)),
    vatPercent: Number(quote.vatPercent || 0),
    shippingFee: Number(quote.shippingFee || 0),
    validUntil: quote.validUntil.slice(0, 10),
    items: quote.items?.length ? quote.items : [emptyItem()],
  };
}

function Field({ label, value, onChange, type = "text", className = "" }: { label: string; value: string; onChange: (value: string) => void; type?: string; className?: string }) {
  return <label className={`text-sm font-semibold text-slate-700 ${className}`}>{label}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100" /></label>;
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="text-xs font-semibold text-slate-600">{label}<input type="number" value={value} onChange={(event) => onChange(Number(event.target.value || 0))} className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-sm font-bold text-slate-900 outline-none transition focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100" /></label>;
}

function Summary({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className={`flex justify-between border-t border-slate-100 pt-2 ${strong ? "text-lg font-bold text-red-600" : "text-sm font-semibold text-slate-700"}`}><span>{label}</span><span>{value}</span></div>;
}

function StatusBadge({ status }: { status: string }) {
  const tone: Record<string, string> = { draft: "bg-slate-100 text-slate-700", sent: "bg-blue-50 text-[#4169e1]", viewed: "bg-amber-50 text-amber-700", approved: "bg-emerald-50 text-emerald-700", expired: "bg-red-50 text-red-700" };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${tone[status] || tone.draft}`}><CheckCircle2 className="h-3.5 w-3.5" />{statusLabel[status] || status}</span>;
}

function Notice({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return <div className={`rounded-md border px-4 py-3 text-sm font-bold ${tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{children}</div>;
}

const actionClass = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition hover:border-[#4169e1] hover:text-[#4169e1]";
