"use client";

import React from "react";
import { CalendarDays, Download } from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import {
  CustomersWidget,
  InventoryAlerts,
  OrdersWidget,
  ProductsWidget,
  RecentOrders,
  RevenueWidget,
  SalesChart,
  TopProducts,
} from "@/modules/dashboard/components";

export default function DashboardPage() {
  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-black uppercase text-[#4169e1]">
                Tổng quan vận hành
              </p>
              <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 md:text-3xl">
                Bảng điều khiển Huy Phát Electronics
              </h1>
              <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-500">
                Theo dõi doanh thu, đơn hàng, khách hàng, tồn kho và các tín hiệu
                quan trọng trong hệ thống thương mại điện tử.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                <CalendarDays className="h-4 w-4" />
                Năm nay
              </button>
              <button className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111116] px-3 text-sm font-bold text-white transition hover:bg-slate-800">
                <Download className="h-4 w-4" />
                Xuất báo cáo
              </button>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <RevenueWidget />
          <OrdersWidget />
          <CustomersWidget />
          <ProductsWidget />
        </section>

        <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <SalesChart />
          </div>
          <InventoryAlerts />
        </section>

        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <TopProducts />
          <RecentOrders />
        </section>
      </div>
    </AdminLayoutComponent>
  );
}
