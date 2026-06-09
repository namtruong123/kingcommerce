"use client";

import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminBanner, adminService } from "@/services/admin.service";
import { Edit, Eye, EyeOff, ImagePlus, Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";

type BannerForm = Omit<AdminBanner, "id" | "createdAt" | "updatedAt">;
type PreviewMode = "hero" | "promo" | "side" | "tall";
const EMPTY_BANNER_TEXT = "\u200B";
type BannerPositionOption = {
  value: string;
  label: string;
  description: string;
  preview: PreviewMode;
  recommendedSize: string;
  ratio: string;
};

const positionOptions: BannerPositionOption[] = [
  { value: "homepage-hero", label: "Trang chủ - Hero chính", description: "Slider lớn đầu trang chủ.", preview: "hero", recommendedSize: "1260 x 920 px", ratio: "63:46" },
  { value: "homepage-promo-1", label: "Trang chủ - Banner phụ 1", description: "Banner phụ thứ nhất cạnh hero.", preview: "promo", recommendedSize: "900 x 420 px", ratio: "15:7" },
  { value: "homepage-promo-2", label: "Trang chủ - Banner phụ 2", description: "Banner phụ thứ hai cạnh hero.", preview: "promo", recommendedSize: "900 x 420 px", ratio: "15:7" },
  { value: "homepage-keyboard-mouse-keyboard", label: "Trang chủ - Bàn phím", description: "Banner trong cụm Bàn phím / Chuột.", preview: "side", recommendedSize: "230 x 744 px", ratio: "115:372" },
  { value: "homepage-keyboard-mouse-mouse", label: "Trang chủ - Chuột", description: "Banner trong cụm Bàn phím / Chuột.", preview: "side", recommendedSize: "230 x 744 px", ratio: "115:372" },
  { value: "homepage-keyboard-mouse-combo", label: "Trang chủ - Bộ bàn phím chuột", description: "Banner tab bộ combo.", preview: "side", recommendedSize: "230 x 744 px", ratio: "115:372" },
  { value: "homepage-keyboard-mouse-mousepad", label: "Trang chủ - Lót chuột", description: "Banner tab lót chuột.", preview: "side", recommendedSize: "230 x 744 px", ratio: "115:372" },
  { value: "homepage-cable-converter-cable", label: "Trang chủ - Cáp kết nối", description: "Banner dọc cụm cáp và chuyển đổi.", preview: "tall", recommendedSize: "460 x 1040 px", ratio: "23:52" },
  { value: "homepage-cable-converter-converter", label: "Trang chủ - Bộ chuyển đổi", description: "Banner dọc cụm cáp và chuyển đổi.", preview: "tall", recommendedSize: "460 x 1040 px", ratio: "23:52" },
  { value: "homepage-speaker", label: "Trang chủ - Loa / âm thanh", description: "Banner dọc cụm loa.", preview: "tall", recommendedSize: "460 x 1040 px", ratio: "23:52" },
  { value: "category-top", label: "Danh mục - Đầu trang", description: "Banner đầu trang danh mục.", preview: "hero", recommendedSize: "1600 x 500 px", ratio: "16:5" },
  { value: "product-list", label: "Danh sách sản phẩm", description: "Banner trong trang sản phẩm.", preview: "hero", recommendedSize: "1600 x 420 px", ratio: "80:21" },
  { value: "news", label: "Tin tức", description: "Banner khu vực tin tức.", preview: "promo", recommendedSize: "1200 x 520 px", ratio: "30:13" },
];

const emptyBanner: BannerForm = {
  title: "",
  subtitle: "",
  position: "homepage-hero",
  imageUrl: "",
  linkUrl: "/san-pham",
  buttonText: "",
  sortOrder: 0,
  isActive: true,
  openInNewTab: false,
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (!axios.isAxiosError(error)) return fallback;
  const data = error.response?.data as { message?: string; title?: string; errors?: Record<string, string[]> } | undefined;
  if (data?.message) return data.message;
  if (data?.title) return data.title;
  const firstFieldError = data?.errors ? Object.values(data.errors).flat()[0] : undefined;
  return firstFieldError || fallback;
};

const cleanBannerText = (value?: string | null) => (value ?? "").replace(/\u200B/g, "").trim();
const toApiOptionalText = (value: string) => cleanBannerText(value) || EMPTY_BANNER_TEXT;

const getPositionLabel = (position: string) => {
  if (position === "homepage-promo") return "Trang chủ - Banner phụ cũ";
  return positionOptions.find((item) => item.value === position)?.label ?? position;
};

export default function BannersPage() {
  const [items, setItems] = useState<AdminBanner[]>([]);
  const [editing, setEditing] = useState<AdminBanner | null>(null);
  const [form, setForm] = useState<BannerForm>(emptyBanner);
  const [filterPosition, setFilterPosition] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedPosition = useMemo(
    () => positionOptions.find((item) => item.value === form.position) ?? positionOptions[0],
    [form.position]
  );

  const filteredItems = useMemo(() => {
    if (filterPosition === "all") return items;
    return items.filter((item) => item.position === filterPosition);
  }, [filterPosition, items]);

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      setItems(await adminService.getBanners());
    } catch (loadError) {
      console.error("Failed to load banners", loadError);
      setError(getApiErrorMessage(loadError, "Không thể tải danh sách banner. Vui lòng kiểm tra quyền admin hoặc backend."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateForm = <K extends keyof BannerForm>(key: K, value: BannerForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const uploadImage = async (file: File) => {
    setError("");
    try {
      const imageUrl = await adminService.upload("banners", file);
      updateForm("imageUrl", imageUrl);
      setSuccess("Tải ảnh banner thành công.");
    } catch (uploadError) {
      console.error("Failed to upload banner image", uploadError);
      setError(getApiErrorMessage(uploadError, "Không thể tải ảnh banner. Vui lòng kiểm tra định dạng ảnh hoặc backend."));
    }
  };

  const resetForm = () => {
    setEditing(null);
    setForm(emptyBanner);
    setError("");
    setSuccess("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.imageUrl.trim()) {
      setError("Vui lòng tải lên hoặc nhập URL ảnh banner.");
      return;
    }

    const payload: BannerForm = {
      ...form,
      title: toApiOptionalText(form.title),
      subtitle: form.subtitle.trim(),
      imageUrl: form.imageUrl.trim(),
      linkUrl: form.linkUrl.trim(),
      buttonText: form.buttonText.trim(),
    };

    setIsSaving(true);
    try {
      if (editing) {
        await adminService.updateBanner(editing.id, payload);
        setEditing(null);
        setForm(emptyBanner);
        await loadData();
        setSuccess("Đã cập nhật banner.");
      } else {
        await adminService.createBanner(payload);
        setForm(emptyBanner);
        await loadData();
        setSuccess("Đã thêm banner mới.");
      }
    } catch (saveError) {
      console.error("Failed to save banner", saveError);
      setError(getApiErrorMessage(saveError, "Không thể lưu banner. Vui lòng kiểm tra dữ liệu hoặc quyền admin."));
    } finally {
      setIsSaving(false);
    }
  };

  const edit = (banner: AdminBanner) => {
    setEditing(banner);
    setForm({
      title: cleanBannerText(banner.title),
      subtitle: cleanBannerText(banner.subtitle),
      position: banner.position,
      imageUrl: banner.imageUrl,
      linkUrl: banner.linkUrl,
      buttonText: banner.buttonText ?? "",
      sortOrder: banner.sortOrder,
      isActive: banner.isActive,
      openInNewTab: banner.openInNewTab ?? false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (banner: AdminBanner) => {
    if (!window.confirm(`Xóa banner "${cleanBannerText(banner.title) || "không có tiêu đề"}"?`)) return;
    setError("");
    setSuccess("");
    try {
      await adminService.deleteBanner(banner.id);
      if (editing?.id === banner.id) {
        setEditing(null);
        setForm(emptyBanner);
      }
      setItems((current) => current.filter((item) => item.id !== banner.id));
      await loadData();
      setSuccess("Đã xóa banner.");
    } catch (deleteError) {
      console.error("Failed to delete banner", deleteError);
      setError(getApiErrorMessage(deleteError, "Không thể xóa banner. Vui lòng thử lại."));
    }
  };

  const toggleActive = async (banner: AdminBanner) => {
    try {
      await adminService.updateBanner(banner.id, {
        title: toApiOptionalText(banner.title),
        subtitle: cleanBannerText(banner.subtitle),
        position: banner.position,
        imageUrl: banner.imageUrl,
        linkUrl: banner.linkUrl,
        buttonText: banner.buttonText ?? "",
        sortOrder: banner.sortOrder,
        isActive: !banner.isActive,
        openInNewTab: banner.openInNewTab ?? false,
      });
      await loadData();
    } catch (toggleError) {
      console.error("Failed to toggle banner", toggleError);
      setError(getApiErrorMessage(toggleError, "Không thể đổi trạng thái banner."));
    }
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <p className="text-sm font-black uppercase text-[#4169e1]">Quản lý giao diện website</p>
          <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-black text-slate-950 md:text-3xl">Banner website</h1>
              <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-500">
                Thêm, xóa, thay ảnh và điều khiển vị trí hiển thị banner trên trang chủ, danh mục, sản phẩm và tin tức.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Làm mới form
            </button>
          </div>
        </section>

        {error ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</div> : null}
        {success ? <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">{success}</div> : null}

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <form onSubmit={submit} className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-black text-slate-950">{editing ? "Cập nhật banner" : "Thêm banner mới"}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                Chọn vị trí hiển thị để xem kích thước chuẩn và tỉ lệ ảnh phù hợp. Nên dùng WebP/PNG/JPG dung lượng dưới 500KB.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-sm font-black text-slate-700">Tiêu đề <span className="font-semibold text-slate-400">(không bắt buộc)</span></span>
                <input
                  value={form.title}
                  onChange={(event) => updateForm("title", event.target.value)}
                  placeholder="Có thể để trống nếu banner chỉ dùng hình ảnh"
                  className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none transition focus:border-[#4169e1]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-sm font-black text-slate-700">Vị trí hiển thị</span>
                <select
                  value={form.position}
                  onChange={(event) => updateForm("position", event.target.value)}
                  className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none transition focus:border-[#4169e1]"
                >
                  {positionOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <span className="block text-xs font-semibold text-slate-500">{selectedPosition.description}</span>
                <span className="mt-1 inline-flex rounded-sm bg-blue-50 px-2 py-1 text-xs font-black text-[#4169e1]">
                  Kích thước chuẩn: {selectedPosition.recommendedSize} · Tỉ lệ {selectedPosition.ratio}
                </span>
              </label>

              <label className="space-y-1.5 lg:col-span-2">
                <span className="text-sm font-black text-slate-700">Mô tả <span className="font-semibold text-slate-400">(không bắt buộc)</span></span>
                <textarea
                  value={form.subtitle}
                  onChange={(event) => updateForm("subtitle", event.target.value)}
                  placeholder="Nội dung ngắn hiển thị trên banner..."
                  rows={3}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#4169e1]"
                />
              </label>

              <label className="space-y-1.5 lg:col-span-2">
                <span className="text-sm font-black text-slate-700">Ảnh banner *</span>
                <div className="flex gap-2">
                  <input
                    value={form.imageUrl}
                    onChange={(event) => updateForm("imageUrl", event.target.value)}
                    placeholder="/uploads/banners/banner.webp hoặc https://..."
                    className="h-11 min-w-0 flex-1 rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none transition focus:border-[#4169e1]"
                  />
                  <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-blue-100 px-3 text-sm font-black text-[#4169e1] transition hover:bg-blue-50">
                    <ImagePlus className="h-5 w-5" />
                    Tải ảnh
                    <input type="file" accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] && uploadImage(event.target.files[0])} />
                  </label>
                </div>
              </label>

              <label className="space-y-1.5">
                <span className="text-sm font-black text-slate-700">Link khi bấm</span>
                <input
                  value={form.linkUrl}
                  onChange={(event) => updateForm("linkUrl", event.target.value)}
                  placeholder="/san-pham hoặc https://..."
                  className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none transition focus:border-[#4169e1]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-sm font-black text-slate-700">Chữ nút CTA</span>
                <input
                  value={form.buttonText}
                  onChange={(event) => updateForm("buttonText", event.target.value)}
                  placeholder="Có thể để trống nếu ảnh đã có chữ"
                  className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none transition focus:border-[#4169e1]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-sm font-black text-slate-700">Thứ tự</span>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(event) => updateForm("sortOrder", Number(event.target.value))}
                  className="h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none transition focus:border-[#4169e1]"
                />
              </label>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm font-black text-slate-700">
                  <input type="checkbox" checked={form.isActive} onChange={(event) => updateForm("isActive", event.target.checked)} />
                  Đang hiển thị
                </label>
                <label className="flex items-center gap-2 text-sm font-black text-slate-700">
                  <input type="checkbox" checked={form.openInNewTab} onChange={(event) => updateForm("openInNewTab", event.target.checked)} />
                  Mở tab mới
                </label>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {editing ? (
                <button type="button" onClick={resetForm} className="h-11 rounded-md border border-slate-200 px-5 text-sm font-black text-slate-700 transition hover:bg-slate-50">
                  Hủy sửa
                </button>
              ) : null}
              <button disabled={isSaving} className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-5 text-sm font-black text-white transition hover:bg-[#3156c8] disabled:cursor-not-allowed disabled:opacity-70">
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {editing ? "Lưu banner" : "Thêm banner"}
              </button>
            </div>
          </form>

          <BannerPreview
            form={form}
            mode={selectedPosition.preview}
            label={selectedPosition.label}
            recommendedSize={selectedPosition.recommendedSize}
            ratio={selectedPosition.ratio}
          />
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-950">Danh sách banner</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">Có {filteredItems.length} banner trong bộ lọc hiện tại.</p>
            </div>
            <select value={filterPosition} onChange={(event) => setFilterPosition(event.target.value)} className="h-10 rounded-md border border-slate-200 px-3 text-sm font-bold outline-none focus:border-[#4169e1]">
              <option value="all">Tất cả vị trí</option>
              {positionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="flex h-40 items-center justify-center text-sm font-bold text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Đang tải banner...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-md border border-dashed border-slate-200 p-8 text-center text-sm font-bold text-slate-500">Chưa có banner nào.</div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredItems.map((banner) => (
                <article key={banner.id} className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
                  <div className="aspect-[16/6] bg-slate-100">{banner.imageUrl ? <img src={banner.imageUrl} alt={cleanBannerText(banner.title) || "Banner"} className="h-full w-full object-cover" /> : null}</div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-black text-slate-950">{cleanBannerText(banner.title) || "Banner không có tiêu đề"}</p>
                        <p className="mt-1 text-sm font-semibold text-slate-500">
                          {getPositionLabel(banner.position)} · Thứ tự {banner.sortOrder}
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#4169e1]">
                          {positionOptions.find((option) => option.value === banner.position)?.recommendedSize
                            ? `Chuẩn ảnh: ${positionOptions.find((option) => option.value === banner.position)?.recommendedSize}`
                            : "Kiểm tra đúng tỉ lệ theo khu vực hiển thị"}
                        </p>
                        {cleanBannerText(banner.subtitle) ? <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-600">{cleanBannerText(banner.subtitle)}</p> : null}
                      </div>
                      <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-black ${banner.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {banner.isActive ? "Hiển thị" : "Đang ẩn"}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => edit(banner)} className="inline-flex items-center gap-1 rounded-md border border-blue-100 px-3 py-2 text-sm font-black text-[#4169e1] transition hover:bg-blue-50">
                        <Edit className="h-4 w-4" /> Sửa
                      </button>
                      <button onClick={() => toggleActive(banner)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50">
                        {banner.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        {banner.isActive ? "Ẩn" : "Hiện"}
                      </button>
                      <button onClick={() => remove(banner)} className="inline-flex items-center gap-1 rounded-md border border-red-100 px-3 py-2 text-sm font-black text-red-600 transition hover:bg-red-50">
                        <Trash2 className="h-4 w-4" /> Xóa
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminLayoutComponent>
  );
}

function BannerPreview({
  form,
  mode,
  label,
  recommendedSize,
  ratio,
}: {
  form: BannerForm;
  mode: PreviewMode;
  label: string;
  recommendedSize: string;
  ratio: string;
}) {
  const previewTitle = form.title.trim();
  const previewSubtitle = form.subtitle.trim();
  const cta = form.buttonText.trim();
  const isSide = mode === "side";
  const isTall = isSide || mode === "tall";

  return (
    <aside className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-950">Xem trước</h2>
          <p className="mt-1 text-xs font-bold uppercase tracking-wide text-[#4169e1]">{label}</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Chuẩn ảnh: {recommendedSize} · Tỉ lệ {ratio}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
          {mode === "hero" ? "Hero" : mode === "promo" ? "Banner phụ" : "Banner dọc"}
        </span>
      </div>

      <div className="mt-4 flex justify-center rounded-md border border-slate-200 bg-slate-100 p-3">
        <div className={`relative overflow-hidden rounded-2xl bg-slate-900 shadow-sm ${isSide ? "aspect-[115/372] h-[420px]" : mode === "tall" ? "h-[420px] w-[190px]" : mode === "promo" ? "aspect-[15/7] w-full" : "aspect-[63/46] w-full"}`}>
          {form.imageUrl ? (
            <img src={form.imageUrl} alt={previewTitle || "Banner preview"} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center px-4 text-center text-sm font-bold text-slate-400">Chưa có ảnh banner</div>
          )}
          <div className={`absolute inset-0 ${isTall ? "bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" : "bg-gradient-to-r from-slate-950/80 via-slate-950/35 to-transparent"}`} />
          <div className={`absolute text-white ${isTall ? "inset-x-0 bottom-0 p-4" : "inset-y-0 left-0 flex max-w-[76%] flex-col justify-center p-5"}`}>
            {previewTitle ? <p className={`${isTall ? "text-lg" : "text-xl"} line-clamp-2 font-black`}>{previewTitle}</p> : null}
            {previewSubtitle ? <p className={`${isTall ? "text-xs" : "text-sm"} mt-2 line-clamp-3 font-semibold leading-5 text-white/85`}>{previewSubtitle}</p> : null}
            {cta ? <span className="mt-4 inline-flex w-fit items-center rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#4169e1]">{cta}</span> : null}
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-md bg-blue-50 px-3 py-2 text-xs font-semibold leading-5 text-[#173b91]">
        Chọn vị trí khác sẽ đổi khung preview theo đúng kiểu banner đang dùng ngoài website.
      </div>
    </aside>
  );
}
