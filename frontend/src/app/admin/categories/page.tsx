"use client";

import React, { useEffect, useState } from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminCategory, adminService } from "@/services/admin.service";
import { Edit, Plus, Save, Trash2 } from "lucide-react";

export default function CategoriesPage() {
  const [items, setItems] = useState<AdminCategory[]>([]);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    setError("");

    try {
      setItems(await adminService.getCategories());
    } catch (err) {
      console.error(err);
      setError("Không thể tải danh mục từ database. Vui lòng kiểm tra backend hoặc đăng nhập lại.");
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
        await adminService.updateCategory(editing.id, { name, slug });
      } else {
        await adminService.createCategory({ name, slug });
      }

      setEditing(null);
      setName("");
      setSlug("");
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Không thể lưu danh mục. Vui lòng kiểm tra quyền đăng nhập admin.");
    }
  };

  const edit = (category: AdminCategory) => {
    setEditing(category);
    setName(category.name.replace(/^--\s*/g, ""));
    setSlug(category.slug);
  };

  const remove = async (category: AdminCategory) => {
    if (!window.confirm(`Xóa danh mục "${category.name}"?`)) return;

    try {
      await adminService.deleteCategory(category.id);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Không thể xóa danh mục. Vui lòng kiểm tra quyền đăng nhập admin.");
    }
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="rounded-md border border-blue-100 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Quản lý dữ liệu</p>
          <h1 className="mt-2 text-3xl font-extrabold text-gray-900">Danh mục</h1>
          <p className="mt-2 text-gray-600">Load danh mục thật từ database, thêm, sửa và xóa mềm danh mục đang dùng trên website.</p>
        </div>

        <form onSubmit={submit} className="grid gap-3 rounded-md border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_1fr_auto]">
          <input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Tên danh mục" className="h-11 rounded-md border px-3 text-sm font-semibold outline-none focus:border-[#4169e1]" />
          <input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Slug, bỏ trống để tự sinh" className="h-11 rounded-md border px-3 text-sm font-semibold outline-none focus:border-[#4169e1]" />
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

        <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm">
          <table className="w-full">
            <thead className="bg-slate-50 text-sm text-slate-700">
              <tr>
                <th className="px-5 py-3 text-left font-bold">Tên danh mục</th>
                <th className="px-5 py-3 text-left font-bold">Slug</th>
                <th className="px-5 py-3 text-right font-bold">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="px-5 py-8 text-center text-sm font-semibold text-slate-500" colSpan={3}>
                    Đang tải danh mục từ database...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td className="px-5 py-8 text-center text-sm font-semibold text-slate-500" colSpan={3}>
                    Chưa có danh mục.
                  </td>
                </tr>
              ) : (
                items.map((category) => (
                  <tr key={category.id} className="border-t hover:bg-blue-50/40">
                    <td className="px-5 py-3 font-bold text-slate-900">{category.name}</td>
                    <td className="px-5 py-3 text-sm font-semibold text-slate-500">{category.slug}</td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => edit(category)} className="mr-2 rounded-md border px-3 py-2 text-sm font-bold text-[#4169e1]">
                        <Edit className="inline h-4 w-4" /> Sửa
                      </button>
                      <button onClick={() => remove(category)} className="rounded-md border border-red-100 px-3 py-2 text-sm font-bold text-red-600">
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
    </AdminLayoutComponent>
  );
}
