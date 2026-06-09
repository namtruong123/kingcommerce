"use client";

import React, { useEffect, useState } from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminBrand, adminService } from "@/services/admin.service";
import { Edit, ImagePlus, Plus, Save, Trash2 } from "lucide-react";

export default function BrandsPage() {
  const [items, setItems] = useState<AdminBrand[]>([]);
  const [brandCategories, setBrandCategories] = useState<Record<string, string[]>>({});
  const [editing, setEditing] = useState<AdminBrand | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", logo: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    setError("");

    try {
      const [nextBrands, nextProducts] = await Promise.all([
        adminService.getBrands(),
        adminService.getProducts(),
      ]);
      const nextBrandCategories = nextProducts.reduce<Record<string, string[]>>((acc, product) => {
        if (!product.brandSlug || !product.category) return acc;
        acc[product.brandSlug] = Array.from(new Set([...(acc[product.brandSlug] ?? []), product.category]));
        return acc;
      }, {});

      setItems(nextBrands);
      setBrandCategories(nextBrandCategories);
    } catch (err) {
      console.error(err);
      setError("Không thể tải thương hiệu từ database. Vui lòng kiểm tra backend hoặc đăng nhập lại.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    try {
      if (editing) {
        await adminService.updateBrand(editing.id, form);
      } else {
        await adminService.createBrand(form);
      }

      setEditing(null);
      setForm({ name: "", slug: "", logo: "" });
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Không thể lưu thương hiệu. Vui lòng kiểm tra quyền đăng nhập admin.");
    }
  };

  const uploadLogo = async (file: File) => {
    try {
      const logo = await adminService.upload("brands", file);
      setForm((current) => ({ ...current, logo }));
    } catch (err) {
      console.error(err);
      setError("Không thể upload logo. Vui lòng kiểm tra quyền đăng nhập admin.");
    }
  };

  const edit = (brand: AdminBrand) => {
    setEditing(brand);
    setForm({ name: brand.name, slug: brand.slug, logo: brand.logo });
  };

  const remove = async (brand: AdminBrand) => {
    if (!window.confirm(`Xóa thương hiệu "${brand.name}"?`)) return;

    try {
      await adminService.deleteBrand(brand.id);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Không thể xóa thương hiệu. Vui lòng kiểm tra quyền đăng nhập admin.");
    }
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="rounded-md border border-blue-100 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Quản lý dữ liệu</p>
          <h1 className="mt-2 text-3xl font-extrabold text-gray-900">Thương hiệu</h1>
          <p className="mt-2 text-gray-600">Load thương hiệu thật từ database, quản lý thông tin và upload logo hiển thị trên website.</p>
        </div>

        <form onSubmit={submit} className="grid gap-3 rounded-md border border-gray-200 bg-white p-4 shadow-sm lg:grid-cols-[1fr_1fr_1fr_auto]">
          <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Tên thương hiệu" className="h-11 rounded-md border px-3 text-sm font-semibold outline-none focus:border-[#4169e1]" />
          <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Slug" className="h-11 rounded-md border px-3 text-sm font-semibold outline-none focus:border-[#4169e1]" />
          <div className="flex gap-2">
            <input value={form.logo} onChange={(event) => setForm({ ...form, logo: event.target.value })} placeholder="URL logo" className="h-11 min-w-0 flex-1 rounded-md border px-3 text-sm font-semibold outline-none focus:border-[#4169e1]" />
            <label className="flex h-11 cursor-pointer items-center justify-center rounded-md border px-3 text-[#4169e1]">
              <ImagePlus className="h-5 w-5" />
              <input type="file" accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] && uploadLogo(event.target.files[0])} />
            </label>
          </div>
          <button className="flex h-11 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-5 text-sm font-extrabold text-white">
            {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editing ? "Lưu" : "Thêm"}
          </button>
        </form>

        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        {isLoading ? (
          <div className="rounded-md border border-gray-200 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-sm">
            Đang tải thương hiệu từ database...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-md border border-gray-200 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-sm">
            Chưa có thương hiệu.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {items.map((brand) => (
              <div key={brand.id} className="rounded-md border border-gray-200 bg-white p-4 shadow-sm">
                <div className="mb-4 flex aspect-3/1 items-center justify-center rounded-md border bg-slate-50 p-3">
                  {brand.logo ? <img src={brand.logo} alt={brand.name} className="max-h-full max-w-full object-contain" /> : <span className="font-black text-slate-400">{brand.name}</span>}
                </div>
                <p className="font-extrabold text-slate-900">{brand.name}</p>
                <p className="text-sm font-semibold text-slate-500">{brand.slug}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(brandCategories[brand.slug] ?? []).slice(0, 4).map((category) => (
                    <span key={category} className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-bold text-[#4169e1]">
                      {category}
                    </span>
                  ))}
                  {(brandCategories[brand.slug] ?? []).length === 0 ? (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-400">Chưa gắn sản phẩm</span>
                  ) : null}
                </div>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => edit(brand)} className="flex-1 rounded-md border px-3 py-2 text-sm font-bold text-[#4169e1]">
                    <Edit className="inline h-4 w-4" /> Sửa
                  </button>
                  <button onClick={() => remove(brand)} className="rounded-md border border-red-100 px-3 py-2 text-sm font-bold text-red-600">
                    <Trash2 className="inline h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayoutComponent>
  );
}
