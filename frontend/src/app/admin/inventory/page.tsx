"use client";

import React from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";

export default function InventoryPage() {
  const inventory = [
    { id: 1, product: "Cáp HDMI UNITEK 2M", sku: "UN-HDMI-2M", quantity: 145, location: "Kệ A-12-3" },
    { id: 2, product: "Hub Type-C UNITEK 6 in 1", sku: "UN-HUB-6IN1", quantity: 42, location: "Kệ B-5-1" },
  ];
  const totalStock = inventory.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Kho hàng</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">Theo dõi tồn kho, SKU và vị trí lưu kho.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">Tổng SKU</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{inventory.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">Tổng tồn kho</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{totalStock}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">Khu vực kho</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">2</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40">
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-200">Sản phẩm</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-200">SKU</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-200">Số lượng</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-200">Vị trí</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{item.product}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{item.sku}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {item.quantity}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{item.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayoutComponent>
  );
}
