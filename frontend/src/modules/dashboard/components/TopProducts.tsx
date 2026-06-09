"use client";

import React from "react";
import { MoreHorizontal } from "lucide-react";

const topProducts = [
  { id: 1, name: "Cáp HDMI UNITEK 2M", sales: 1250, revenue: "198.750.000đ", stock: 118 },
  { id: 2, name: "Hub Type-C 6 in 1", sales: 950, revenue: "655.500.000đ", stock: 328 },
  { id: 3, name: "Chuột JEDEL W920", sales: 820, revenue: "72.980.000đ", stock: 84 },
  { id: 4, name: "KVM Switch MT-VIKI", sales: 680, revenue: "469.200.000đ", stock: 24 },
  { id: 5, name: "Bàn phím MOFII Sweet", sales: 520, revenue: "202.800.000đ", stock: 61 },
];

export function TopProducts() {
  return (
    <article className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-start justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-950">Sản phẩm bán chạy</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Xếp hạng theo doanh số tuần này.
          </p>
        </div>
        <button className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100">
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </div>

      <div className="overflow-hidden rounded-md border border-slate-100">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-black uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Sản phẩm</th>
              <th className="px-4 py-3">Tồn kho</th>
              <th className="px-4 py-3">Đã bán</th>
              <th className="px-4 py-3 text-right">Doanh thu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {topProducts.map((product, index) => (
              <tr key={product.id} className="transition hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#111116] text-xs font-black text-white">
                      {index + 1}
                    </span>
                    <span className="font-bold text-slate-900">{product.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 font-semibold text-slate-600">{product.stock}</td>
                <td className="px-4 py-3 font-semibold text-slate-600">{product.sales}</td>
                <td className="px-4 py-3 text-right font-black text-slate-950">
                  {product.revenue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
