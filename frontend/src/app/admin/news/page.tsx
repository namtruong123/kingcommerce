"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminNewsArticle, NewsArticlePayload, adminService } from "@/services/admin.service";
import {
  CalendarClock,
  Edit3,
  Eye,
  FileText,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";

const CkRichTextEditor = dynamic(() => import("@/components/admin/CkRichTextEditor"), {
  ssr: false,
  loading: () => <div className="h-[320px] rounded-md border border-slate-200 bg-slate-50" />,
});

const categoryOptions = [
  "Tin công nghệ",
  "Tư vấn chọn mua",
  "Hướng dẫn sử dụng",
  "Trên tay thiết bị",
  "Đánh giá sản phẩm",
  "Giải pháp doanh nghiệp",
  "Khuyến mãi",
  "Sự kiện",
];

const emptyForm: NewsArticlePayload = {
  title: "",
  slug: "",
  excerpt: "",
  contentHtml: "",
  category: categoryOptions[0],
  author: "Huy Phát Tech",
  thumbnailUrl: "",
  tags: [],
  isPublished: true,
  isFeatured: false,
  isHotTopic: false,
  sortOrder: 0,
  publishedAt: null,
};

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toLocalInputValue(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function fromLocalInputValue(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function formatDate(value?: string | null) {
  if (!value) return "Chưa đặt lịch";
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

export default function AdminNewsPage() {
  const [articles, setArticles] = useState<AdminNewsArticle[]>([]);
  const [form, setForm] = useState<NewsArticlePayload>(emptyForm);
  const [tagInput, setTagInput] = useState("");
  const [editing, setEditing] = useState<AdminNewsArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadArticles = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminService.getNewsArticles();
      setArticles(data);
    } catch (err) {
      console.error("Failed to load news articles", err);
      setError("Không thể tải bài viết. Vui lòng kiểm tra quyền admin hoặc backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesQuery =
        !normalizedQuery ||
        article.title.toLowerCase().includes(normalizedQuery) ||
        article.category.toLowerCase().includes(normalizedQuery) ||
        article.slug.toLowerCase().includes(normalizedQuery);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "published" && article.isPublished) ||
        (statusFilter === "draft" && !article.isPublished) ||
        (statusFilter === "featured" && article.isFeatured) ||
        (statusFilter === "hot" && article.isHotTopic);

      return matchesQuery && matchesStatus;
    });
  }, [articles, query, statusFilter]);

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm);
    setTagInput("");
    setError("");
  };

  const editArticle = (article: AdminNewsArticle) => {
    setEditing(article);
    setForm({
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt,
      contentHtml: article.contentHtml,
      category: article.category,
      author: article.author || "Huy Phát Tech",
      thumbnailUrl: article.thumbnailUrl,
      tags: article.tags ?? [],
      isPublished: article.isPublished,
      isFeatured: article.isFeatured,
      isHotTopic: article.isHotTopic,
      sortOrder: article.sortOrder,
      publishedAt: article.publishedAt ?? null,
    });
    setTagInput((article.tags ?? []).join(", "));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    const payload: NewsArticlePayload = {
      ...form,
      title: form.title.trim(),
      slug: form.slug?.trim() || slugify(form.title),
      excerpt: form.excerpt.trim(),
      category: form.category.trim(),
      author: form.author.trim() || "Huy Phát Tech",
      thumbnailUrl: form.thumbnailUrl.trim(),
      tags: tagInput
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      publishedAt: form.publishedAt,
    };

    try {
      if (editing) {
        await adminService.updateNewsArticle(editing.id, payload);
      } else {
        await adminService.createNewsArticle(payload);
      }
      resetForm();
      await loadArticles();
    } catch (err) {
      console.error("Failed to save news article", err);
      setError("Không thể lưu bài viết. Kiểm tra tiêu đề, slug, ảnh đại diện và quyền admin.");
    } finally {
      setSaving(false);
    }
  };

  const uploadThumbnail = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const url = await adminService.upload("news", file);
      setForm((current) => ({ ...current, thumbnailUrl: url }));
    } catch (err) {
      console.error("Failed to upload news image", err);
      setError("Không thể upload ảnh tin tức. Chỉ hỗ trợ jpg, png, webp, svg dưới 10MB.");
    } finally {
      setUploading(false);
    }
  };

  const remove = async (article: AdminNewsArticle) => {
    if (!window.confirm(`Xóa bài viết "${article.title}"?`)) return;
    await adminService.deleteNewsArticle(article.id);
    await loadArticles();
    if (editing?.id === article.id) resetForm();
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="rounded-md border border-blue-100 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Quản lý nội dung</p>
              <h1 className="mt-2 text-3xl font-extrabold text-gray-900">Tin tức</h1>
              <p className="mt-2 text-gray-600">
                Đăng bài cho trang tin tức Huy Phát: ảnh chủ đề, bài nổi bật, tin mới và nội dung SEO rõ ràng.
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/tin-tuc"
                target="_blank"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-200 px-4 text-sm font-extrabold text-slate-700 hover:border-[#4169e1] hover:text-[#4169e1]"
              >
                <Eye className="h-4 w-4" />
                Xem trang tin
              </Link>
              <button
                onClick={loadArticles}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white"
              >
                <RefreshCw className="h-4 w-4" />
                Tải lại
              </button>
            </div>
          </div>
        </div>

        {error ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</div> : null}

        <form onSubmit={submit} className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 shadow-sm xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block md:col-span-2">
                <span className="text-sm font-bold text-slate-700">Tiêu đề bài viết</span>
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                      slug: editing ? current.slug : slugify(event.target.value),
                    }))
                  }
                  className="mt-1 h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                  placeholder="VD: Chọn hub USB-C cho laptop văn phòng"
                />
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Slug</span>
                <input
                  value={form.slug}
                  onChange={(event) => setForm({ ...form, slug: slugify(event.target.value) })}
                  className="mt-1 h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                  placeholder="chon-hub-usb-c"
                />
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Chuyên mục</span>
                <select
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  className="mt-1 h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                >
                  {categoryOptions.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Tác giả</span>
                <input
                  value={form.author}
                  onChange={(event) => setForm({ ...form, author: event.target.value })}
                  className="mt-1 h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                />
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Thời gian đăng</span>
                <input
                  type="datetime-local"
                  value={toLocalInputValue(form.publishedAt)}
                  onChange={(event) => setForm({ ...form, publishedAt: fromLocalInputValue(event.target.value) })}
                  className="mt-1 h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                />
              </label>

              <label className="block md:col-span-2">
                <span className="text-sm font-bold text-slate-700">Mô tả ngắn</span>
                <textarea
                  required
                  value={form.excerpt}
                  onChange={(event) => setForm({ ...form, excerpt: event.target.value })}
                  rows={3}
                  maxLength={600}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold leading-6 outline-none focus:border-[#4169e1]"
                  placeholder="Tóm tắt ngắn xuất hiện ở card tin tức và SEO description."
                />
              </label>
            </div>

            <CkRichTextEditor
              label="Nội dung bài viết"
              value={form.contentHtml}
              minHeight={420}
              onChange={(value) => setForm({ ...form, contentHtml: value })}
            />
          </div>

          <aside className="space-y-4">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-800">
                <ImagePlus className="h-4 w-4 text-[#4169e1]" />
                Ảnh đại diện
              </p>
              <div className="relative aspect-video overflow-hidden rounded-md border border-slate-200 bg-white">
                {form.thumbnailUrl ? (
                  <img src={form.thumbnailUrl} alt={form.title || "Ảnh tin tức"} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm font-bold text-slate-400">Chưa có ảnh</div>
                )}
              </div>
              <input
                value={form.thumbnailUrl}
                onChange={(event) => setForm({ ...form, thumbnailUrl: event.target.value })}
                className="mt-3 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                placeholder="/uploads/news/..."
                required
              />
              <label className="mt-3 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#4169e1] bg-white text-sm font-extrabold text-[#4169e1] hover:bg-blue-50">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                Upload ảnh
                <input type="file" accept="image/*" className="hidden" onChange={(event) => uploadThumbnail(event.target.files?.[0])} />
              </label>
            </div>

            <div className="rounded-md border border-slate-200 bg-white p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-800">
                <Star className="h-4 w-4 text-[#ff9418]" />
                Hiển thị trên trang tin
              </p>
              <div className="space-y-3">
                {[
                  ["isPublished", "Xuất bản"],
                  ["isFeatured", "Đưa vào Nổi bật nhất"],
                  ["isHotTopic", "Đưa vào Chủ đề hot"],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700">
                    {label}
                    <input
                      type="checkbox"
                      checked={Boolean(form[key as keyof NewsArticlePayload])}
                      onChange={(event) => setForm({ ...form, [key]: event.target.checked })}
                    />
                  </label>
                ))}
                <label className="block">
                  <span className="text-sm font-bold text-slate-700">Thứ tự ưu tiên</span>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })}
                    className="mt-1 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold text-slate-700">Tags, cách nhau bằng dấu phẩy</span>
                  <input
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                    placeholder="USB-C, HDMI, KVM"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-white p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-800">
                <FileText className="h-4 w-4 text-[#4169e1]" />
                Preview card tin tức
              </p>
              <div className="overflow-hidden rounded-md border border-slate-200">
                <div className="relative aspect-video bg-slate-100">
                  {form.thumbnailUrl ? <img src={form.thumbnailUrl} alt="" className="h-full w-full object-cover" /> : null}
                  <span className="absolute left-2 top-2 rounded bg-[#4169e1] px-2 py-1 text-xs font-bold text-white">{form.category}</span>
                </div>
                <div className="p-3">
                  <h3 className="line-clamp-2 text-sm font-extrabold text-slate-900">{form.title || "Tiêu đề bài viết"}</h3>
                  <p className="mt-1 line-clamp-2 text-xs font-medium leading-5 text-slate-500">{form.excerpt || "Mô tả ngắn của bài viết sẽ hiển thị tại đây."}</p>
                  <div className="mt-2 flex items-center gap-2 text-xs font-bold text-slate-500">
                    <CalendarClock className="h-4 w-4" />
                    {formatDate(form.publishedAt)}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="h-11 flex-1 rounded-md border border-slate-200 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
              >
                Làm mới
              </button>
              <button
                disabled={saving}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#4169e1] text-sm font-extrabold text-white disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {editing ? "Lưu bài" : "Đăng bài"}
              </button>
            </div>
          </aside>
        </form>

        <div className="rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Danh sách bài viết</h2>
              <p className="text-sm font-medium text-slate-500">{filteredArticles.length} / {articles.length} bài viết</p>
            </div>
            <div className="flex gap-2">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Tìm bài viết..."
                  className="h-10 w-64 rounded-md border border-slate-200 pl-9 pr-3 text-sm font-semibold outline-none focus:border-[#4169e1]"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-10 rounded-md border border-slate-200 px-3 text-sm font-bold outline-none focus:border-[#4169e1]"
              >
                <option value="all">Tất cả</option>
                <option value="published">Đã xuất bản</option>
                <option value="draft">Bản nháp</option>
                <option value="featured">Nổi bật</option>
                <option value="hot">Chủ đề hot</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead className="bg-slate-50 text-sm text-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left font-extrabold">Bài viết</th>
                  <th className="px-4 py-3 text-left font-extrabold">Chuyên mục</th>
                  <th className="px-4 py-3 text-left font-extrabold">Trạng thái</th>
                  <th className="px-4 py-3 text-left font-extrabold">Ngày đăng</th>
                  <th className="px-4 py-3 text-right font-extrabold">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm font-bold text-slate-500">
                      Đang tải bài viết...
                    </td>
                  </tr>
                ) : filteredArticles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm font-bold text-slate-500">
                      Chưa có bài viết phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredArticles.map((article) => (
                    <tr key={article.id} className="border-t border-slate-100 hover:bg-blue-50/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img src={article.thumbnailUrl} alt="" className="h-14 w-24 rounded-md object-cover" />
                          <div className="min-w-0">
                            <p className="line-clamp-2 font-extrabold text-slate-900">{article.title}</p>
                            <p className="mt-1 text-xs font-semibold text-slate-500">/{article.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-slate-700">{article.category}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <span className={`rounded px-2 py-1 text-xs font-extrabold ${article.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                            {article.isPublished ? "Xuất bản" : "Nháp"}
                          </span>
                          {article.isFeatured ? <span className="rounded bg-blue-50 px-2 py-1 text-xs font-extrabold text-[#4169e1]">Nổi bật</span> : null}
                          {article.isHotTopic ? <span className="rounded bg-orange-50 px-2 py-1 text-xs font-extrabold text-orange-700">Hot</span> : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-600">{formatDate(article.publishedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => editArticle(article)} className="mr-2 rounded-md border border-blue-100 px-3 py-2 text-sm font-extrabold text-[#4169e1] hover:bg-blue-50">
                          <Edit3 className="inline h-4 w-4" /> Sửa
                        </button>
                        <button onClick={() => remove(article)} className="rounded-md border border-red-100 px-3 py-2 text-sm font-extrabold text-red-600 hover:bg-red-50">
                          <Trash2 className="inline h-4 w-4" /> Xóa
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayoutComponent>
  );
}
