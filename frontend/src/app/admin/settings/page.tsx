"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, ImagePlus, PhoneCall, RotateCcw, Save, Settings, Sparkles } from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { floatingContactStorageKey } from "@/components/common/FloatingHotlineCard";
import {
  PromoPopupSettings,
  defaultPromoPopupSettings,
} from "@/components/common/HomePromoPopup";
import { HomepageSection, adminService } from "@/services/admin.service";

const promoPopupSectionKey = "home-promo-popup";

const defaultSalesHotlines = [
  { name: "Ms.Trang", phone: "0963 620 629" },
  { name: "Ms.Thúy", phone: "0866 638 328" },
  { name: "Ms.Tú", phone: "0866 617 488" },
  { name: "Ms.Lan", phone: "0866 618 148" },
  { name: "Ms.Kiều", phone: "0866 616 878" },
  { name: "Ms.Nhi", phone: "0866 714 448" },
];

type ContactSettings = {
  overrideName?: string;
  overridePhone?: string;
};

function getWeekIndex(date: Date) {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOffset = Math.floor((date.getTime() - firstDayOfYear.getTime()) / 86400000);
  return Math.floor((dayOffset + firstDayOfYear.getDay()) / 7);
}

function parseContactSettings(value: string | null): ContactSettings {
  if (!value) return {};

  try {
    return JSON.parse(value) as ContactSettings;
  } catch {
    return {};
  }
}

function parsePopupSettings(value?: string) {
  if (!value) return defaultPromoPopupSettings;

  try {
    return {
      ...defaultPromoPopupSettings,
      ...(JSON.parse(value) as Partial<PromoPopupSettings>),
    };
  } catch {
    return defaultPromoPopupSettings;
  }
}

function serializePopupSettings(settings: PromoPopupSettings) {
  return JSON.stringify(
    {
      ...settings,
      benefits: settings.benefits.map((item) => item.trim()).filter(Boolean).slice(0, 3),
      delayMs: Math.min(Math.max(Number(settings.delayMs) || defaultPromoPopupSettings.delayMs, 0), 10000),
    },
    null,
    2
  );
}

function updateBenefit(settings: PromoPopupSettings, index: number, value: string) {
  const benefits = [...settings.benefits];
  benefits[index] = value;
  return { ...settings, benefits };
}

export default function SettingsPage() {
  const weeklyContact = useMemo(() => defaultSalesHotlines[getWeekIndex(new Date()) % defaultSalesHotlines.length], []);
  const [contactForm, setContactForm] = useState<ContactSettings>({ overrideName: "", overridePhone: "" });
  const [promoForm, setPromoForm] = useState<PromoPopupSettings>(defaultPromoPopupSettings);
  const [popupSection, setPopupSection] = useState<HomepageSection | null>(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [isSavingPopup, setIsSavingPopup] = useState(false);

  useEffect(() => {
    const settings = parseContactSettings(window.localStorage.getItem(floatingContactStorageKey));
    setContactForm({
      overrideName: settings.overrideName || "",
      overridePhone: settings.overridePhone || "",
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPopupSettings() {
      try {
        const sections = await adminService.getHomepageSections();
        const section = sections.find((item) => item.key === promoPopupSectionKey);
        if (cancelled) return;

        setPopupSection(section || null);
        setPromoForm(parsePopupSettings(section?.payloadJson));
      } catch (loadError) {
        console.error("Failed to load promo popup settings", loadError);
        if (!cancelled) {
          setError("Không tải được cấu hình popup. Vui lòng kiểm tra đăng nhập admin hoặc backend.");
        }
      }
    }

    loadPopupSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  const activeContact = contactForm.overridePhone?.trim()
    ? { name: contactForm.overrideName?.trim() || weeklyContact.name, phone: contactForm.overridePhone.trim() }
    : weeklyContact;

  const showSaved = (message: string) => {
    setSaved(message);
    window.setTimeout(() => setSaved(""), 1800);
  };

  const handleContactSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const settings: ContactSettings = {
      overrideName: contactForm.overrideName?.trim(),
      overridePhone: contactForm.overridePhone?.trim(),
    };

    if (!settings.overridePhone) {
      window.localStorage.removeItem(floatingContactStorageKey);
    } else {
      window.localStorage.setItem(floatingContactStorageKey, JSON.stringify(settings));
    }

    window.dispatchEvent(new Event("huyphat:floating-contact-settings"));
    showSaved("Đã cập nhật hotline nổi.");
  };

  const resetWeeklyRotation = () => {
    window.localStorage.removeItem(floatingContactStorageKey);
    setContactForm({ overrideName: "", overridePhone: "" });
    window.dispatchEvent(new Event("huyphat:floating-contact-settings"));
    showSaved("Đã dùng lại tua tuần.");
  };

  const uploadPopupImage = async (file: File) => {
    setError("");
    try {
      const imageUrl = await adminService.upload("banners", file);
      setPromoForm((current) => ({ ...current, imageUrl }));
      showSaved("Đã tải ảnh popup.");
    } catch (uploadError) {
      console.error("Failed to upload popup image", uploadError);
      setError("Không tải được ảnh popup. Vui lòng dùng JPG, PNG, WebP hoặc SVG.");
    }
  };

  const savePopupSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSavingPopup(true);

    const payload = {
      key: promoPopupSectionKey,
      title: "Popup khuyến mãi trang chủ",
      payloadJson: serializePopupSettings(promoForm),
      sortOrder: 0,
      isActive: true,
    };

    try {
      const savedSection = popupSection
        ? await adminService.updateHomepageSection(popupSection.id, payload)
        : await adminService.createHomepageSection(payload);

      setPopupSection(savedSection);
      showSaved("Đã lưu popup khuyến mãi.");
    } catch (saveError) {
      console.error("Failed to save popup settings", saveError);
      setError("Không lưu được popup khuyến mãi. Vui lòng thử lại.");
    } finally {
      setIsSavingPopup(false);
    }
  };

  const resetPopupDefaults = () => {
    setPromoForm(defaultPromoPopupSettings);
    showSaved("Đã khôi phục nội dung mặc định.");
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Cài đặt</h1>
          <p className="mt-2 text-sm font-medium text-slate-500">
            Cấu hình thông tin website, kênh liên hệ nổi và popup khuyến mãi hiển thị ngoài giao diện bán hàng.
          </p>
        </div>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div> : null}
        {saved ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{saved}</div> : null}

        <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
          <div className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-orange-50 px-6 py-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#4169e1] text-white shadow-lg shadow-blue-600/20">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-950">Popup khuyến mãi trang chủ</h2>
                <p className="text-sm font-medium text-slate-500">Chỉnh ảnh, nội dung, nút CTA và bật/tắt popup khi khách vừa vào trang chủ.</p>
              </div>
            </div>
          </div>

          <form onSubmit={savePopupSettings} className="grid gap-6 p-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={promoForm.enabled}
                    onChange={(event) => setPromoForm((current) => ({ ...current, enabled: event.target.checked }))}
                  />
                  Bật popup khuyến mãi
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                  Hiện sau
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    step={100}
                    value={promoForm.delayMs}
                    onChange={(event) => setPromoForm((current) => ({ ...current, delayMs: Number(event.target.value) }))}
                    className="h-10 w-28 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                  />
                  ms
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Nhãn nhỏ
                  <input
                    value={promoForm.eyebrow}
                    onChange={(event) => setPromoForm((current) => ({ ...current, eyebrow: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Alt ảnh
                  <input
                    value={promoForm.imageAlt}
                    onChange={(event) => setPromoForm((current) => ({ ...current, imageAlt: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
              </div>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Tiêu đề chính
                <textarea
                  value={promoForm.title}
                  onChange={(event) => setPromoForm((current) => ({ ...current, title: event.target.value }))}
                  rows={2}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Mô tả
                <textarea
                  value={promoForm.description}
                  onChange={(event) => setPromoForm((current) => ({ ...current, description: event.target.value }))}
                  rows={3}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Ảnh popup
                <div className="flex gap-2">
                  <input
                    value={promoForm.imageUrl}
                    onChange={(event) => setPromoForm((current) => ({ ...current, imageUrl: event.target.value }))}
                    placeholder="/uploads/banners/popup.webp"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                  <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-100 bg-white px-3 text-sm font-semibold text-[#4169e1] transition hover:bg-blue-50">
                    <ImagePlus className="h-4 w-4" />
                    Tải ảnh
                    <input type="file" accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] && uploadPopupImage(event.target.files[0])} />
                  </label>
                </div>
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Nút chính
                  <input
                    value={promoForm.primaryText}
                    onChange={(event) => setPromoForm((current) => ({ ...current, primaryText: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Link nút chính
                  <input
                    value={promoForm.primaryUrl}
                    onChange={(event) => setPromoForm((current) => ({ ...current, primaryUrl: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Nút phụ
                  <input
                    value={promoForm.secondaryText}
                    onChange={(event) => setPromoForm((current) => ({ ...current, secondaryText: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Link nút phụ
                  <input
                    value={promoForm.secondaryUrl}
                    onChange={(event) => setPromoForm((current) => ({ ...current, secondaryUrl: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Tiêu đề ghi chú trên ảnh
                  <input
                    value={promoForm.noteTitle}
                    onChange={(event) => setPromoForm((current) => ({ ...current, noteTitle: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Nội dung ghi chú
                  <input
                    value={promoForm.noteText}
                    onChange={(event) => setPromoForm((current) => ({ ...current, noteText: event.target.value }))}
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {[0, 1, 2].map((index) => (
                  <label key={index} className="grid gap-2 text-sm font-semibold text-slate-700">
                    Lợi ích {index + 1}
                    <input
                      value={promoForm.benefits[index] || ""}
                      onChange={(event) => setPromoForm((current) => updateBenefit(current, index, event.target.value))}
                      className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                    />
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={isSavingPopup}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {isSavingPopup ? "Đang lưu..." : "Lưu popup"}
                </button>
                <button
                  type="button"
                  onClick={resetPopupDefaults}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Mặc định
                </button>
              </div>
            </div>

            <aside className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Eye className="h-4 w-4 text-[#4169e1]" />
                Xem trước
              </p>
              <div className="mt-4 overflow-hidden rounded-3xl border border-white/70 bg-white shadow-sm">
                <div className="relative aspect-[4/3] bg-slate-100">
                  {promoForm.imageUrl ? <img src={promoForm.imageUrl} alt={promoForm.imageAlt} className="h-full w-full object-cover" /> : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-white/90 p-3 text-xs font-semibold text-slate-600">
                    <p className="font-semibold text-slate-950">{promoForm.noteTitle}</p>
                    <p className="mt-1 line-clamp-2">{promoForm.noteText}</p>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#d70018]">{promoForm.eyebrow}</p>
                  <h3 className="mt-2 line-clamp-3 text-xl font-semibold leading-tight text-slate-950">{promoForm.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm font-medium leading-6 text-slate-500">{promoForm.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {promoForm.benefits.filter(Boolean).map((item) => (
                      <span key={item} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#4169e1]">
                        {item}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-semibold">
                    <span className="rounded-xl bg-[#d70018] px-3 py-2 text-center text-white">{promoForm.primaryText}</span>
                    <span className="rounded-xl border border-slate-200 px-3 py-2 text-center text-slate-700">{promoForm.secondaryText}</span>
                  </div>
                </div>
              </div>
            </aside>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
          <div className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-orange-50 px-6 py-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#4169e1] text-white shadow-lg shadow-blue-600/20">
                <PhoneCall className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-950">Hotline & kênh chat nổi</h2>
                <p className="text-sm font-medium text-slate-500">Để trống số ưu tiên thì hệ thống tự xoay theo tua tuần.</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="grid gap-6 p-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Tên hiển thị
                  <input
                    value={contactForm.overrideName || ""}
                    onChange={(event) => setContactForm((current) => ({ ...current, overrideName: event.target.value }))}
                    placeholder="Ví dụ: Ms.Kiều"
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  SĐT ưu tiên
                  <input
                    value={contactForm.overridePhone || ""}
                    onChange={(event) => setContactForm((current) => ({ ...current, overridePhone: event.target.value }))}
                    placeholder="0866 616 878"
                    className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-950">Thời gian làm việc</p>
                <div className="mt-3 grid gap-2 text-sm font-medium text-slate-600 md:grid-cols-3">
                  <span className="rounded-xl bg-white px-3 py-2">T2 - T6: 8g30 - 18g</span>
                  <span className="rounded-xl bg-white px-3 py-2">T7: 8g30 - 13g</span>
                  <span className="rounded-xl bg-white px-3 py-2">CN nghỉ</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  Lưu hiển thị
                </button>
                <button
                  type="button"
                  onClick={resetWeeklyRotation}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Dùng tua tuần
                </button>
              </div>
            </div>

            <aside className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Settings className="h-4 w-4 text-[#4169e1]" />
                Đang hiển thị
              </p>
              <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#ff9418]">{contactForm.overridePhone?.trim() ? "Số ưu tiên" : "Tự xoay theo tuần"}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{activeContact.phone}</p>
                <p className="text-sm font-semibold text-[#4169e1]">{activeContact.name}</p>
                <div className="mt-3 space-y-1 text-xs font-medium text-slate-500">
                  <p>T2 - T6: 8g30 - 18g</p>
                  <p>T7: 8g30 - 13g</p>
                  <p>CN nghỉ</p>
                </div>
              </div>
            </aside>
          </form>
        </section>
      </div>
    </AdminLayoutComponent>
  );
}
