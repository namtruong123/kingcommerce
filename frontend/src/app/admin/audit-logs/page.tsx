"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { AdminAuditLog, AdminAuditLogResponse, adminService } from "@/services/admin.service";
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Filter,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

const defaultPageSize = 25;

function formatDate(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value || 0);
}

function stringifyValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "Không có";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2);
}

function flattenObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [] as Array<[string, unknown]>;
  return Object.entries(value as Record<string, unknown>);
}

function exportCsv(logs: AdminAuditLog[]) {
  if (!logs.length) return;
  const headers = ["time", "user", "action", "entity", "entityId", "columns", "ip", "traceId"];
  const rows = logs.map((log) => ({
    time: formatDate(log.createdAt),
    user: log.userName || log.userEmail,
    action: log.actionLabel,
    entity: log.entityLabel,
    entityId: log.entityId,
    columns: log.changedColumns.join("|"),
    ip: log.ipAddress,
    traceId: log.traceId,
  }));
  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((header) => `"${String(row[header as keyof typeof row] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "audit-logs.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function badgeClass(log: AdminAuditLog) {
  if (log.severity === "high") return "bg-red-50 text-red-700 border-red-100";
  if (log.severity === "medium") return "bg-orange-50 text-orange-700 border-orange-100";
  return "bg-blue-50 text-[#4169e1] border-blue-100";
}

function actionClass(action: string) {
  if (action === "Delete") return "bg-red-50 text-red-700";
  if (action === "Create") return "bg-emerald-50 text-emerald-700";
  return "bg-blue-50 text-[#4169e1]";
}

function KpiCard({ title, value, note, icon }: { title: string; value: string; note: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-[#4169e1]">{icon}</span>
      </div>
      <p className="mt-3 text-sm font-medium text-slate-500">{note}</p>
    </div>
  );
}

export default function AuditLogsPage() {
  const [data, setData] = useState<AdminAuditLogResponse | null>(null);
  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [action, setAction] = useState("all");
  const [entityName, setEntityName] = useState("all");
  const [userId, setUserId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const params = useMemo(
    () => ({
      page,
      pageSize: defaultPageSize,
      q: q.trim() || undefined,
      action: action === "all" ? undefined : action,
      entityName: entityName === "all" ? undefined : entityName,
      userId: userId === "all" ? undefined : userId,
      from: from || undefined,
      to: to || undefined,
    }),
    [action, entityName, from, page, q, to, userId]
  );

  const loadLogs = async () => {
    setIsLoading(true);
    setError("");
    try {
      setData(await adminService.getAuditLogs(params));
    } catch (loadError) {
      console.error("Failed to load audit logs", loadError);
      setError("Không tải được nhật ký thao tác. Vui lòng kiểm tra quyền admin hoặc backend.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [params]);

  const resetFilters = () => {
    setPage(1);
    setQ("");
    setAction("all");
    setEntityName("all");
    setUserId("all");
    setFrom("");
    setTo("");
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-[#4169e1]">System audit trail</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950">Nhật ký thao tác</h1>
              <p className="mt-2 max-w-4xl text-sm font-medium leading-6 text-slate-600">
                Theo dõi ai đã tạo, sửa, xóa dữ liệu; xem cột thay đổi, giá trị trước/sau, IP, thiết bị và trace để truy vết sự cố.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => data && exportCsv(data.items)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={loadLogs}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                Tải lại
              </button>
            </div>
          </div>
        </section>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div> : null}

        {data ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard title="Tổng thao tác" value={formatNumber(data.summary.total)} note={`${formatNumber(data.summary.today)} thao tác hôm nay`} icon={<Activity className="h-5 w-5" />} />
            <KpiCard title="24 giờ gần nhất" value={formatNumber(data.summary.last24h)} note="Theo thời gian hệ thống UTC" icon={<Clock className="h-5 w-5" />} />
            <KpiCard title="Thao tác xóa" value={formatNumber(data.summary.deletes)} note={`${formatNumber(data.summary.creates)} tạo mới, ${formatNumber(data.summary.updates)} cập nhật`} icon={<AlertTriangle className="h-5 w-5" />} />
            <KpiCard title="Rủi ro cao" value={formatNumber(data.summary.highRisk)} note="Xóa, người dùng, vai trò hoặc quyền" icon={<ShieldCheck className="h-5 w-5" />} />
          </div>
        ) : null}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Filter className="h-5 w-5 text-[#4169e1]" />
            <h2 className="text-lg font-semibold text-slate-950">Bộ lọc nhật ký</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.35fr_.8fr_.9fr_.9fr_.75fr_.75fr_auto]">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                value={q}
                onChange={(event) => {
                  setPage(1);
                  setQ(event.target.value);
                }}
                placeholder="Tìm user, hành động, đối tượng, IP, trace..."
                className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm font-medium outline-none transition focus:border-[#4169e1]"
              />
            </label>
            <select value={action} onChange={(event) => { setPage(1); setAction(event.target.value); }} className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]">
              <option value="all">Tất cả hành động</option>
              {data?.filters.actions.map((item) => <option key={item.value} value={item.value}>{item.value} ({item.count})</option>)}
            </select>
            <select value={entityName} onChange={(event) => { setPage(1); setEntityName(event.target.value); }} className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]">
              <option value="all">Tất cả đối tượng</option>
              {data?.filters.entities.map((item) => <option key={item.value} value={item.value}>{item.value} ({item.count})</option>)}
            </select>
            <select value={userId} onChange={(event) => { setPage(1); setUserId(event.target.value); }} className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]">
              <option value="all">Tất cả người dùng</option>
              {data?.filters.users.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.count})</option>)}
            </select>
            <input type="date" value={from} onChange={(event) => { setPage(1); setFrom(event.target.value); }} className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]" />
            <input type="date" value={to} onChange={(event) => { setPage(1); setTo(event.target.value); }} className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]" />
            <button type="button" onClick={resetFilters} className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              Xóa lọc
            </button>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Danh sách thao tác</h2>
              <p className="mt-1 text-sm font-medium text-slate-500">
                {data ? `${formatNumber(data.totalItems)} kết quả, trang ${data.page}/${Math.max(1, data.totalPages)}` : "Đang tải dữ liệu..."}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Người thao tác</th>
                  <th className="px-4 py-3">Hành động</th>
                  <th className="px-4 py-3">Đối tượng</th>
                  <th className="px-4 py-3">Cột thay đổi</th>
                  <th className="px-4 py-3">IP / Trace</th>
                  <th className="px-4 py-3 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && !data ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center font-medium text-slate-500">Đang tải nhật ký...</td></tr>
                ) : data?.items.length ? (
                  data.items.map((log) => (
                    <tr key={log.id} className="border-t border-slate-100 align-top hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-4 font-medium text-slate-700">{formatDate(log.createdAt)}</td>
                      <td className="px-4 py-4">
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-full bg-blue-50 text-[#4169e1]"><UserRound className="h-4 w-4" /></span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-950">{log.userName || log.userEmail || "Không rõ"}</p>
                            <p className="truncate text-xs font-medium text-slate-500">{log.userEmail || log.userId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${actionClass(log.action)}`}>{log.actionLabel}</span>
                        <span className={`ml-2 inline-flex rounded-full border px-2 py-1 text-xs font-semibold ${badgeClass(log)}`}>{log.severity}</span>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-950">{log.entityLabel}</p>
                        <p className="mt-1 max-w-[180px] truncate text-xs font-medium text-slate-500">{log.entityId}</p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex max-w-[260px] flex-wrap gap-1">
                          {log.changedColumns.slice(0, 5).map((column) => (
                            <span key={column} className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{column}</span>
                          ))}
                          {log.changedColumns.length > 5 ? <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-500">+{log.changedColumns.length - 5}</span> : null}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-700">{log.ipAddress}</p>
                        <p className="mt-1 max-w-[200px] truncate text-xs font-medium text-slate-500">{log.traceId}</p>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <button onClick={() => setSelectedLog(log)} className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-blue-100 px-3 text-sm font-semibold text-[#4169e1] transition hover:bg-blue-50">
                          <Eye className="h-4 w-4" />
                          Xem
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={7} className="px-4 py-10 text-center font-medium text-slate-500">Chưa có nhật ký phù hợp bộ lọc.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-slate-500">
              Hiển thị {data?.items.length || 0}/{formatNumber(data?.totalItems || 0)} thao tác
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={!data?.hasPreviousPage}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" />
                Trước
              </button>
              <span className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">{data?.page || page}</span>
              <button
                disabled={!data?.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Sau
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {selectedLog ? <AuditLogDetail log={selectedLog} onClose={() => setSelectedLog(null)} /> : null}
      </div>
    </AdminLayoutComponent>
  );
}

function AuditLogDetail({ log, onClose }: { log: AdminAuditLog; onClose: () => void }) {
  const oldEntries = flattenObject(log.oldValues);
  const newEntries = flattenObject(log.newValues);
  const changedKeys = Array.from(new Set([...oldEntries.map(([key]) => key), ...newEntries.map(([key]) => key), ...log.changedColumns]));
  const oldMap = Object.fromEntries(oldEntries);
  const newMap = Object.fromEntries(newEntries);

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/45 backdrop-blur-sm">
      <div className="absolute right-0 top-0 flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#4169e1]">Audit detail</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-950">{log.actionLabel} · {log.entityLabel}</h2>
            <p className="mt-1 text-sm font-medium text-slate-500">{formatDate(log.createdAt)}</p>
          </div>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid gap-3 md:grid-cols-2">
            <Info label="Người thao tác" value={`${log.userName || "Không rõ"} ${log.userEmail ? `(${log.userEmail})` : ""}`} />
            <Info label="Entity ID" value={log.entityId} />
            <Info label="IP" value={log.ipAddress} />
            <Info label="Trace ID" value={log.traceId} />
            <Info label="Correlation ID" value={log.correlationId} />
            <Info label="User agent" value={log.userAgent} />
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold text-slate-950">Giá trị thay đổi</h3>
            <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-3">Cột</th>
                    <th className="px-3 py-3">Trước</th>
                    <th className="px-3 py-3">Sau</th>
                  </tr>
                </thead>
                <tbody>
                  {changedKeys.length ? changedKeys.map((key) => (
                    <tr key={key} className="border-t border-slate-100 align-top">
                      <td className="px-3 py-3 font-semibold text-slate-950">{key}</td>
                      <td className="max-w-[280px] whitespace-pre-wrap break-words px-3 py-3 font-medium text-slate-600">{stringifyValue(oldMap[key])}</td>
                      <td className="max-w-[280px] whitespace-pre-wrap break-words px-3 py-3 font-medium text-slate-800">{stringifyValue(newMap[key])}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={3} className="px-3 py-8 text-center font-medium text-slate-500">Không có dữ liệu thay đổi chi tiết.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 break-words text-sm font-semibold text-slate-900">{value || "Không có"}</p>
    </div>
  );
}
