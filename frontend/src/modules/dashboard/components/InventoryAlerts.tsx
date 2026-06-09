"use client";

import React from "react";
import { AlertCircle, ArrowRight } from "lucide-react";

const alerts = [
  { id: 1, product: "KVM Switch MT-VIKI 4 port", quantity: 5, level: "critical" },
  { id: 2, product: "Cáp Type-C KINGMASTER 100W", quantity: 12, level: "warning" },
  { id: 3, product: "Hub USB 3.0 UNITEK 4 cổng", quantity: 8, level: "warning" },
];

export function InventoryAlerts() {
  return (
    <article className="h-full rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-[#ff9418]" />
            <h2 className="text-lg font-black text-slate-950">Cảnh báo tồn kho</h2>
          </div>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Các sản phẩm cần nhập thêm sớm.
          </p>
        </div>
        <button className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100">
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-3">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`rounded-md border p-4 ${
              alert.level === "critical"
                ? "border-red-100 bg-red-50"
                : "border-amber-100 bg-amber-50"
            }`}
          >
            <p className="font-black text-slate-950">{alert.product}</p>
            <p
              className={`mt-1 text-sm font-bold ${
                alert.level === "critical" ? "text-red-700" : "text-amber-700"
              }`}
            >
              Chỉ còn {alert.quantity} sản phẩm trong kho
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}
