"use client";

import React from "react";
import {
  ArrowUpRight,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string;
  caption: string;
  trend: string;
  icon: React.ReactNode;
  tone: "blue" | "orange" | "green" | "dark";
}

const toneStyles = {
  blue: "bg-[#4169e1] text-white",
  orange: "bg-[#ff9418] text-white",
  green: "bg-emerald-600 text-white",
  dark: "bg-[#111116] text-white",
};

function MetricCard({ title, value, caption, trend, icon, tone }: MetricCardProps) {
  return (
    <article className="rounded-md border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black text-slate-500">{title}</p>
          <p className="mt-3 text-2xl font-black tracking-tight text-slate-950">
            {value}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-md ${toneStyles[tone]}`}>
          {icon}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-500">{caption}</p>
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-black text-emerald-700">
          <ArrowUpRight className="h-3.5 w-3.5" />
          {trend}
        </span>
      </div>
    </article>
  );
}

export function RevenueWidget() {
  return (
    <MetricCard
      title="Doanh thu"
      value={formatCurrency(125_450_000)}
      caption="So với tháng trước"
      trend="+12,5%"
      tone="dark"
      icon={<WalletCards className="h-5 w-5" />}
    />
  );
}

export function OrdersWidget() {
  return (
    <MetricCard
      title="Đơn hàng"
      value="1.234"
      caption="Đơn mới trong tháng"
      trend="+8,2%"
      tone="blue"
      icon={<ShoppingBag className="h-5 w-5" />}
    />
  );
}

export function CustomersWidget() {
  return (
    <MetricCard
      title="Khách hàng"
      value="8.456"
      caption="683 khách mới"
      trend="+5,3%"
      tone="green"
      icon={<Users className="h-5 w-5" />}
    />
  );
}

export function ProductsWidget() {
  return (
    <MetricCard
      title="Sản phẩm"
      value="3.421"
      caption="42 sản phẩm hết hàng"
      trend="+3,1%"
      tone="orange"
      icon={<Package className="h-5 w-5" />}
    />
  );
}

export function GrowthIcon() {
  return <TrendingUp className="h-5 w-5" />;
}
