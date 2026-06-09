"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AnalyticsOverview, adminService } from "@/services/admin.service";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Download,
  FileSpreadsheet,
  Filter,
  Mail,
  PackageSearch,
  RefreshCw,
  ShoppingBag,
  Target,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

const ranges = [
  { label: "7 ngày", value: 7 },
  { label: "30 ngày", value: 30 },
  { label: "90 ngày", value: 90 },
  { label: "365 ngày", value: 365 },
];

const tabs = [
  { id: "overview", label: "Tổng quan" },
  { id: "sales", label: "Bán hàng" },
  { id: "inventory", label: "Tồn kho" },
  { id: "marketing", label: "Marketing" },
  { id: "reports", label: "Báo cáo tùy chỉnh" },
] as const;

type TabId = (typeof tabs)[number]["id"];

function formatNumber(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value || 0);
}

function formatCurrency(value: number) {
  return `${formatNumber(Math.round(value || 0))} đ`;
}

function exportCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((header) => {
          const value = String(row[header] ?? "");
          return `"${value.replace(/"/g, '""')}"`;
        })
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function KpiCard({
  title,
  value,
  note,
  icon,
  tone = "blue",
}: {
  title: string;
  value: string;
  note: string;
  icon: React.ReactNode;
  tone?: "blue" | "orange" | "green" | "red";
}) {
  const toneClass = {
    blue: "bg-blue-50 text-[#4169e1]",
    orange: "bg-orange-50 text-[#ff9418]",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-red-50 text-red-600",
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneClass}`}>{icon}</div>
      </div>
      <p className="mt-3 text-sm font-medium text-slate-500">{note}</p>
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm font-medium text-slate-500">{text}</div>;
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dimension, setDimension] = useState("Danh mục");
  const [metric, setMetric] = useState("Doanh thu");

  const loadAnalytics = async (range = days) => {
    setLoading(true);
    setError("");
    try {
      setData(await adminService.getAnalyticsOverview(range));
    } catch (err) {
      console.error("Failed to load analytics overview", err);
      setError("Không thể tải báo cáo. Vui lòng kiểm tra quyền admin hoặc backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(days);
  }, [days]);

  const kpis = data?.kpis;
  const stockRisk = useMemo(() => (kpis?.lowStockCount || 0) + (kpis?.outOfStockCount || 0), [kpis]);
  const reportRows = useMemo(() => buildReportRows(data, dimension, metric), [data, dimension, metric]);

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-[#4169e1]">Advanced analytics & reporting</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950">Trung tâm báo cáo Huy Phát</h1>
              <p className="mt-2 max-w-4xl text-sm font-medium leading-6 text-slate-600">
                Theo dõi doanh thu, khách hàng, tồn kho, marketing, email và tạo báo cáo tùy chỉnh từ dữ liệu thật trong hệ thống.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                {ranges.map((range) => (
                  <button
                    key={range.value}
                    type="button"
                    onClick={() => setDays(range.value)}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      days === range.value ? "bg-[#4169e1] text-white shadow-sm" : "text-slate-600 hover:bg-white"
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => loadAnalytics(days)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4169e1] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                Tải lại
              </button>
            </div>
          </div>
        </div>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div> : null}
        {loading && !data ? <EmptyState text="Đang tải dữ liệu báo cáo..." /> : null}

        {data && kpis ? (
          <>
            <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === tab.id ? "bg-[#4169e1] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "overview" ? (
              <>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <KpiCard title="Doanh thu" value={formatCurrency(kpis.totalRevenue)} note={`${kpis.revenueGrowthPercent >= 0 ? "+" : ""}${kpis.revenueGrowthPercent}% so với kỳ trước`} icon={<TrendingUp className="h-5 w-5" />} />
                  <KpiCard title="Đơn hàng" value={formatNumber(kpis.totalOrders)} note={`${kpis.orderGrowthPercent >= 0 ? "+" : ""}${kpis.orderGrowthPercent}% so với kỳ trước`} icon={<ShoppingBag className="h-5 w-5" />} tone="orange" />
                  <KpiCard title="AOV" value={formatCurrency(kpis.averageOrderValue)} note={`${formatNumber(kpis.activeCustomers)} khách có phát sinh đơn`} icon={<WalletCards className="h-5 w-5" />} tone="green" />
                  <KpiCard title="Tồn kho cần chú ý" value={formatNumber(stockRisk)} note={`${formatNumber(kpis.outOfStockCount)} hết hàng, ${formatNumber(kpis.lowStockCount)} sắp hết`} icon={<AlertTriangle className="h-5 w-5" />} tone="red" />
                </div>

                <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]">
                  <SalesTrend data={data} />
                  <CategoryRevenue data={data} />
                </div>
              </>
            ) : null}

            {activeTab === "sales" ? <SalesTab data={data} /> : null}
            {activeTab === "inventory" ? <InventoryTab data={data} /> : null}
            {activeTab === "marketing" ? <MarketingTab data={data} /> : null}
            {activeTab === "reports" ? (
              <ReportsTab
                data={data}
                dimension={dimension}
                metric={metric}
                setDimension={setDimension}
                setMetric={setMetric}
                reportRows={reportRows}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </AdminLayoutComponent>
  );
}

function SalesTrend({ data }: { data: AnalyticsOverview }) {
  return (
    <Section
      title="Xu hướng doanh thu"
      action={<button onClick={() => exportCsv("sales-trend.csv", data.salesTrend)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"><Download className="h-4 w-4" />CSV</button>}
    >
      <ResponsiveContainer width="100%" height={330}>
        <LineChart data={data.salesTrend}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
          <YAxis stroke="#64748b" fontSize={12} />
          <Tooltip formatter={(value, name) => (name === "revenue" || name === "aov" ? formatCurrency(Number(value)) : formatNumber(Number(value)))} />
          <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#4169e1" strokeWidth={3} dot={false} />
          <Line type="monotone" dataKey="orders" name="Đơn hàng" stroke="#ff9418" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Section>
  );
}

function CategoryRevenue({ data }: { data: AnalyticsOverview }) {
  return (
    <Section title="Doanh thu theo danh mục">
      <ResponsiveContainer width="100%" height={330}>
        <BarChart data={data.revenueByCategory}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="name" stroke="#64748b" fontSize={11} interval={0} angle={-15} textAnchor="end" height={76} />
          <YAxis stroke="#64748b" fontSize={12} />
          <Tooltip formatter={(value) => formatCurrency(Number(value))} />
          <Bar dataKey="revenue" name="Doanh thu" fill="#4169e1" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Section>
  );
}

function SalesTab({ data }: { data: AnalyticsOverview }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Tỉ lệ khách quay lại" value={`${data.kpis.repeatCustomerRate}%`} note={`${formatNumber(data.kpis.repeatCustomerCount)} khách mua lặp lại`} icon={<Users className="h-5 w-5" />} />
        <KpiCard title="Tỉ lệ chuyển đổi" value={`${data.kpis.conversionRate}%`} note="Từ giỏ có sản phẩm sang đơn có doanh thu" icon={<Target className="h-5 w-5" />} tone="green" />
        <KpiCard title="Dự báo/ngày" value={formatCurrency(data.salesForecast[0]?.forecastRevenue || 0)} note="Dựa trên trung bình doanh thu hiện tại" icon={<BarChart3 className="h-5 w-5" />} tone="orange" />
        <KpiCard title="Khách hoạt động" value={formatNumber(data.kpis.activeCustomers)} note={`${formatNumber(data.kpis.newCustomers)} tài khoản mới`} icon={<Users className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Dự báo doanh thu 14 ngày">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.salesForecast}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip formatter={(value, name) => (name === "forecastRevenue" ? formatCurrency(Number(value)) : `${value}%`)} />
              <Line type="monotone" dataKey="forecastRevenue" name="Dự báo doanh thu" stroke="#4169e1" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="confidence" name="Độ tin cậy" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Section>
        <DataTable
          title="Top khách hàng"
          rows={data.topCustomers}
          columns={[
            ["Khách hàng", (row) => row.name || row.email || row.phone],
            ["Đơn", (row) => formatNumber(row.orderCount)],
            ["Doanh thu", (row) => formatCurrency(row.revenue)],
          ]}
          filename="top-customers.csv"
        />
      </div>

      <DataTable
        title="Sản phẩm bán chạy"
        rows={data.topProducts}
        columns={[
          ["Sản phẩm", (row) => row.name],
          ["Số lượng", (row) => formatNumber(row.quantity)],
          ["Doanh thu", (row) => formatCurrency(row.revenue)],
        ]}
        filename="top-products.csv"
      />
    </div>
  );
}

function InventoryTab({ data }: { data: AnalyticsOverview }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Stock turnover" value={`${data.inventorySummary.stockTurnoverRate}x`} note={`${formatNumber(data.inventorySummary.soldQuantity)} sản phẩm đã bán`} icon={<Boxes className="h-5 w-5" />} />
        <KpiCard title="Giá trị tồn kho" value={formatCurrency(data.kpis.inventoryValue)} note={`${formatNumber(data.inventorySummary.availableStock)} sản phẩm còn tồn`} icon={<WalletCards className="h-5 w-5" />} tone="green" />
        <KpiCard title="Chi phí lưu kho ước tính" value={formatCurrency(data.inventorySummary.carryingCost)} note="Ước tính 2% giá trị tồn kho/kỳ" icon={<BarChart3 className="h-5 w-5" />} tone="orange" />
        <KpiCard title="Hết hàng" value={formatNumber(data.inventorySummary.stockoutCount)} note={`${formatNumber(data.inventorySummary.slowMovingCount)} mã tồn chậm`} icon={<AlertTriangle className="h-5 w-5" />} tone="red" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DataTable
          title="Tồn kho chậm"
          rows={data.slowMovingProducts}
          columns={[
            ["Sản phẩm", (row) => row.name],
            ["Tồn", (row) => formatNumber(row.stock)],
            ["Giá trị", (row) => formatCurrency(row.inventoryValue)],
          ]}
          filename="slow-moving-products.csv"
        />
        <DataTable
          title="Stockouts analysis"
          rows={data.stockoutsAnalysis}
          columns={[
            ["Sản phẩm", (row) => row.name],
            ["Đã bán", (row) => formatNumber(row.soldCount)],
            ["Doanh thu mất ước tính", (row) => formatCurrency(row.lostRevenueEstimate)],
          ]}
          filename="stockouts-analysis.csv"
        />
      </div>

      <DataTable
        title="Cảnh báo tồn kho"
        rows={data.inventoryAlerts}
        columns={[
          ["Sản phẩm", (row) => row.name],
          ["Tồn kho", (row) => formatNumber(row.stock)],
          ["Mức cảnh báo", (row) => row.level === "out" ? "Hết hàng" : row.level === "critical" ? "Rất thấp" : "Sắp hết"],
        ]}
        filename="inventory-alerts.csv"
      />
    </div>
  );
}

function MarketingTab({ data }: { data: AnalyticsOverview }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Abandoned cart" value={`${data.marketing.abandonedCart.rate}%`} note={`${formatNumber(data.marketing.abandonedCart.carts)} giỏ, ${formatCurrency(data.marketing.abandonedCart.value)}`} icon={<ShoppingBag className="h-5 w-5" />} tone="red" />
        <KpiCard title="Conversion funnel" value={`${data.kpis.conversionRate}%`} note="Tỉ lệ chuyển đổi từ giỏ sang đơn" icon={<Target className="h-5 w-5" />} />
        <KpiCard title="Email campaigns" value={formatNumber(data.marketing.emailPerformance.length)} note="Theo dõi open/click rate" icon={<Mail className="h-5 w-5" />} tone="green" />
        <KpiCard title="Campaign ROI" value={`${Math.round(data.marketing.campaignRoi[0]?.roi || 0)}%`} note="ROI chiến dịch tốt nhất hiện có" icon={<TrendingUp className="h-5 w-5" />} tone="orange" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Conversion funnel">
          <div className="space-y-4">
            {data.marketing.conversionFunnel.map((item) => (
              <div key={item.stage}>
                <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
                  <span>{item.stage}</span>
                  <span>{formatNumber(item.count)} · {item.rate}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100">
                  <div className="h-3 rounded-full bg-[#4169e1]" style={{ width: `${Math.max(4, item.rate)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Section>
        <DataTable
          title="Traffic sources"
          rows={data.marketing.trafficSources}
          columns={[
            ["Nguồn", (row) => row.source],
            ["Đơn", (row) => formatNumber(row.orders)],
            ["Doanh thu", (row) => formatCurrency(row.revenue)],
            ["Tỉ trọng", (row) => `${row.conversionShare}%`],
          ]}
          filename="traffic-sources.csv"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DataTable
          title="Campaign ROI"
          rows={data.marketing.campaignRoi}
          columns={[
            ["Chiến dịch", (row) => row.name],
            ["Doanh thu", (row) => formatCurrency(row.revenue)],
            ["Chi phí", (row) => formatCurrency(row.cost)],
            ["ROI", (row) => `${row.roi}%`],
          ]}
          filename="campaign-roi.csv"
        />
        <DataTable
          title="Email campaign performance"
          rows={data.marketing.emailPerformance}
          columns={[
            ["Campaign", (row) => row.name],
            ["Sent", (row) => formatNumber(row.sent)],
            ["Open", (row) => `${row.openRate}%`],
            ["Click", (row) => `${row.clickRate}%`],
          ]}
          filename="email-performance.csv"
        />
      </div>
    </div>
  );
}

function ReportsTab({
  data,
  dimension,
  metric,
  setDimension,
  setMetric,
  reportRows,
}: {
  data: AnalyticsOverview;
  dimension: string;
  metric: string;
  setDimension: (value: string) => void;
  setMetric: (value: string) => void;
  reportRows: Array<Record<string, unknown>>;
}) {
  return (
    <div className="space-y-6">
      <Section title="Report builder">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto]">
          <label className="grid gap-2 text-sm font-semibold text-slate-700">
            Dimension
            <select value={dimension} onChange={(event) => setDimension(event.target.value)} className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]">
              {data.customReports.availableDimensions.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-semibold text-slate-700">
            Metric
            <select value={metric} onChange={(event) => setMetric(event.target.value)} className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]">
              {data.customReports.availableMetrics.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <button onClick={() => exportCsv("custom-report.csv", reportRows)} className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-semibold text-white">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>{Object.keys(reportRows[0] || { dimension, metric }).map((key) => <th key={key} className="px-3 py-3">{key}</th>)}</tr>
            </thead>
            <tbody>
              {reportRows.map((row, index) => (
                <tr key={index} className="border-t border-slate-100">
                  {Object.values(row).map((value, cellIndex) => <td key={cellIndex} className="px-3 py-3 font-medium text-slate-700">{String(value)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Dashboard widgets">
          <div className="grid gap-3 sm:grid-cols-2">
            {data.customReports.widgets.map((widget) => (
              <div key={widget.key} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <FileSpreadsheet className="h-5 w-5 text-[#4169e1]" />
                <p className="mt-2 font-semibold text-slate-950">{widget.title}</p>
                <p className="text-sm font-medium text-slate-500">{widget.type}</p>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Scheduled reports">
          <div className="space-y-3">
            {data.customReports.schedules.map((schedule) => (
              <div key={schedule.name} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-semibold text-slate-950">{schedule.name}</p>
                  <p className="text-sm font-medium text-slate-500">{schedule.frequency} · {schedule.channel}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{schedule.status}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

function DataTable<T extends Record<string, any>>({
  title,
  rows,
  columns,
  filename,
}: {
  title: string;
  rows: T[];
  columns: Array<[string, (row: T) => React.ReactNode]>;
  filename: string;
}) {
  return (
    <Section
      title={title}
      action={<button onClick={() => exportCsv(filename, rows)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"><Download className="h-4 w-4" />CSV</button>}
    >
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>{columns.map(([label]) => <th key={label} className="px-3 py-3">{label}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-t border-slate-100">
                  {columns.map(([label, render]) => <td key={label} className="px-3 py-3 font-medium text-slate-700">{render(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState text="Chưa có dữ liệu cho báo cáo này." />
      )}
    </Section>
  );
}

function buildReportRows(data: AnalyticsOverview | null, dimension: string, metric: string): Array<Record<string, unknown>> {
  if (!data) return [];
  const valueLabel = metric;
  const formatMetric = (value: number) => (metric.includes("Doanh thu") || metric.includes("AOV") || metric.includes("ROI") ? value : value);

  if (dimension === "Thương hiệu") {
    return data.revenueByBrand.map((item) => ({ dimension: item.name, [valueLabel]: formatMetric(metric === "Số lượng bán" ? item.quantity : item.revenue) }));
  }
  if (dimension === "Sản phẩm") {
    return data.topProducts.map((item) => ({ dimension: item.name, [valueLabel]: formatMetric(metric === "Số lượng bán" ? item.quantity : item.revenue) }));
  }
  if (dimension === "Khách hàng") {
    return data.topCustomers.map((item) => ({ dimension: item.name || item.email || item.phone, [valueLabel]: metric === "Đơn hàng" ? item.orderCount : item.revenue }));
  }
  if (dimension === "Chiến dịch") {
    return data.marketing.campaignRoi.map((item) => ({ dimension: item.name, [valueLabel]: metric === "ROI" ? item.roi : item.revenue }));
  }
  if (dimension === "Trạng thái đơn") {
    return data.orderStatus.map((item) => ({ dimension: item.status, [valueLabel]: item.count }));
  }
  if (dimension === "Ngày") {
    return data.salesTrend.map((item) => ({ dimension: item.date, [valueLabel]: metric === "Đơn hàng" ? item.orders : item.revenue }));
  }
  return data.revenueByCategory.map((item) => ({ dimension: item.name, [valueLabel]: metric === "Số lượng bán" ? item.quantity : item.revenue }));
}
