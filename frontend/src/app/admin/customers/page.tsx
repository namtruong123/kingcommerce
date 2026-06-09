"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Copy,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import {
  adminService,
  AdminChatConversationSummary,
  AdminCustomer,
  AdminCustomerCrmRecord,
  AdminOrder,
} from "@/services/admin.service";

type CrmStage = "lead" | "consulting" | "quoted" | "won" | "care" | "lost";
type CrmPriority = "hot" | "warm" | "normal";

type CrmRecord = {
  id?: string;
  customerKey?: string;
  stage: CrmStage;
  priority: CrmPriority;
  owner: string;
  nextActionAt: string | null;
  note: string;
  tags: string[];
  lastTouchAt?: string | null;
  expectedValue?: number | null;
  activities?: AdminCustomerCrmRecord["activities"];
};

type EnrichedCustomer = AdminCustomer & {
  key: string;
  orders: AdminOrder[];
  chats: AdminChatConversationSummary[];
  crm: CrmRecord;
  segment: string;
  lastContactAt: string;
  leadScore: number;
};

const stageOptions: Array<{ value: CrmStage; label: string }> = [
  { value: "lead", label: "Khách tiềm năng mới" },
  { value: "consulting", label: "Đang tư vấn" },
  { value: "quoted", label: "Đã báo giá" },
  { value: "won", label: "Đã mua" },
  { value: "care", label: "Chăm sóc lại" },
  { value: "lost", label: "Tạm mất" },
];

const priorityOptions: Array<{ value: CrmPriority; label: string }> = [
  { value: "hot", label: "Ưu tiên cao" },
  { value: "warm", label: "Đang quan tâm" },
  { value: "normal", label: "Thường" },
];

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")} đ`;
const normalize = (value: string) => value.trim().toLowerCase();

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [chats, setChats] = useState<AdminChatConversationSummary[]>([]);
  const [crmRecords, setCrmRecords] = useState<Record<string, CrmRecord>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<CrmStage | "all">("all");
  const [segmentFilter, setSegmentFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCustomers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [nextCustomers, nextOrders, nextChats] = await Promise.all([
        adminService.getCustomers(),
        adminService.getOrders().catch(() => []),
        adminService.getChatConversations().catch(() => []),
      ]);
      setCustomers(nextCustomers);
      setOrders(nextOrders);
      setChats(nextChats);
      const records = await adminService.getCustomerCrmRecords().catch(() => []);
      setCrmRecords(Object.fromEntries(records.map((record) => [record.customerKey, fromBackendCrmRecord(record)])));
      setSelectedId((current) => current ?? nextCustomers[0]?.id ?? null);
    } catch {
      setError("Không thể tải dữ liệu chăm sóc khách hàng. Vui lòng kiểm tra máy chủ hoặc quyền quản trị.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const enrichedCustomers = useMemo(
    () =>
      customers.map((customer) => {
        const key = getCustomerKey(customer);
        const customerOrders = orders.filter((order) => isSameCustomer(customer, order));
        const customerChats = chats.filter((chat) => isSameChatCustomer(customer, chat));
        const crm = crmRecords[key] ?? createDefaultCrmRecord(customer, customerOrders, customerChats);
        const lastContactAt = getLatestDate([
          customer.lastOrderAt,
          ...customerOrders.map((order) => order.createdAt),
          ...customerChats.map((chat) => chat.lastMessageAt),
          crm.lastTouchAt || "",
        ]);

        return {
          ...customer,
          key,
          orders: customerOrders,
          chats: customerChats,
          crm,
          segment: getCustomerSegment(customer, customerOrders, customerChats, lastContactAt),
          lastContactAt,
          leadScore: getLeadScore(customer, customerOrders, customerChats, crm),
        };
      }),
    [chats, crmRecords, customers, orders],
  );

  const filteredCustomers = useMemo(() => {
    const term = normalize(search);
    return enrichedCustomers
      .filter((customer) => stageFilter === "all" || customer.crm.stage === stageFilter)
      .filter((customer) => segmentFilter === "all" || customer.segment === segmentFilter)
      .filter((customer) =>
        !term
          ? true
          : [customer.name, customer.phone, customer.email, customer.companyName, customer.lastOrderCode, customer.crm.note, customer.crm.tags.join(" ")]
              .join(" ")
              .toLowerCase()
              .includes(term),
      )
      .sort((a, b) => b.leadScore - a.leadScore || new Date(b.lastContactAt).getTime() - new Date(a.lastContactAt).getTime());
  }, [enrichedCustomers, search, segmentFilter, stageFilter]);

  const selectedCustomer = useMemo(
    () => enrichedCustomers.find((customer) => customer.id === selectedId) ?? filteredCustomers[0] ?? null,
    [enrichedCustomers, filteredCustomers, selectedId],
  );

  const stats = useMemo(
    () => ({
      total: enrichedCustomers.length,
      revenue: enrichedCustomers.reduce((total, customer) => total + customer.totalSpent, 0),
      hot: enrichedCustomers.filter((customer) => customer.crm.priority === "hot").length,
      followUps: enrichedCustomers.filter((customer) => isDueFollowUp(customer.crm.nextActionAt)).length,
      vip: enrichedCustomers.filter((customer) => customer.segment === "Khách thân thiết").length,
      activeChats: chats.filter((chat) => chat.status !== "Closed").length,
    }),
    [chats, enrichedCustomers],
  );

  const updateCrm = async (customer: EnrichedCustomer, patch: Partial<CrmRecord>) => {
    const nextRecord = { ...customer.crm, ...patch };
    const nextRecords = { ...crmRecords, [customer.key]: nextRecord };
    setCrmRecords(nextRecords);

    try {
      const saved = await adminService.saveCustomerCrmRecord({
        customerKey: customer.key,
        stage: nextRecord.stage,
        priority: nextRecord.priority,
        owner: nextRecord.owner,
        nextActionAt: nextRecord.nextActionAt || null,
        note: nextRecord.note,
        tags: nextRecord.tags,
        lastTouchAt: nextRecord.lastTouchAt || new Date().toISOString(),
        expectedValue: nextRecord.expectedValue ?? null,
      });
      setCrmRecords((current) => ({ ...current, [customer.key]: fromBackendCrmRecord(saved) }));
    } catch {
      setError("Chưa lưu được hồ sơ chăm sóc. Vui lòng kiểm tra kết nối hoặc quyền tài khoản.");
    }
  };

  const copySummary = async (customer: EnrichedCustomer) => {
    const summary = [
      `Khách: ${customer.name || "Khách vãng lai"}`,
      `SĐT: ${customer.phone || "chưa có"}`,
      `Thư điện tử: ${customer.email || "chưa có"}`,
      `Nhóm: ${customer.segment}`,
      `Giai đoạn: ${stageLabel(customer.crm.stage)}`,
      `Tổng chi tiêu: ${formatCurrency(customer.totalSpent)}`,
      `Đơn hàng: ${customer.orderCount} đơn, ${customer.completedOrderCount} hoàn tất`,
      `Ghi chú: ${customer.crm.note || "chưa có"}`,
    ].join("\n");

    await navigator.clipboard.writeText(summary);
    updateCrm(customer, { lastTouchAt: new Date().toISOString() });
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-5">
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4169e1]">Chăm sóc khách hàng</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-950">Trung tâm khách hàng</h1>
            <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-slate-500">
              Quản lý khách tiềm năng, phân loại khách, ghi chú chăm sóc và theo dõi lịch sử mua hàng/hội thoại trong một màn hình.
            </p>
          </div>
          <button onClick={loadCustomers} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-semibold text-white transition hover:bg-[#3157c9]">
            <RefreshCw className="h-4 w-4" />
            Tải lại dữ liệu
          </button>
        </header>

        <section className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatCard icon={<Users />} label="Tổng khách" value={stats.total.toString()} />
          <StatCard icon={<Star />} label="Khách thân thiết" value={stats.vip.toString()} />
          <StatCard icon={<Sparkles />} label="Tiềm năng ưu tiên" value={stats.hot.toString()} />
          <StatCard icon={<CalendarClock />} label="Cần chăm sóc" value={stats.followUps.toString()} />
          <StatCard icon={<MessageSquareText />} label="Hội thoại đang mở" value={stats.activeChats.toString()} />
          <StatCard icon={<CheckCircle2 />} label="Doanh thu" value={formatCurrency(stats.revenue)} />
        </section>

        {error ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div> : null}

        <section className="grid min-h-[640px] overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm xl:h-[calc(100vh-18rem)] xl:overflow-hidden xl:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="flex min-h-0 flex-col border-b border-slate-200 xl:border-b-0 xl:border-r">
            <div className="space-y-2 border-b border-slate-200 bg-slate-50/70 p-3">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm tên, SĐT, email, ghi chú..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select value={stageFilter} onChange={(event) => setStageFilter(event.target.value as CrmStage | "all")} className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none">
                  <option value="all">Tất cả giai đoạn</option>
                  {stageOptions.map((stage) => <option key={stage.value} value={stage.value}>{stage.label}</option>)}
                </select>
                <select value={segmentFilter} onChange={(event) => setSegmentFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none">
                  <option value="all">Tất cả nhóm</option>
                  {["Khách thân thiết", "Khách mới", "Đang tư vấn", "Cần chăm sóc", "Thường"].map((segment) => (
                    <option key={segment} value={segment}>{segment}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="max-h-[420px] min-h-0 flex-1 overflow-y-auto xl:max-h-none">
              {isLoading ? (
                <p className="p-4 text-sm font-medium text-slate-500">Đang tải dữ liệu chăm sóc...</p>
              ) : filteredCustomers.length === 0 ? (
                <p className="p-4 text-sm font-medium text-slate-500">Chưa có khách phù hợp.</p>
              ) : (
                filteredCustomers.map((customer) => (
                  <button
                    key={customer.id}
                    type="button"
                    onClick={() => setSelectedId(customer.id)}
                    className={`block w-full border-b border-slate-100 p-3.5 text-left transition ${selectedCustomer?.id === customer.id ? "bg-blue-50/80 shadow-[inset_3px_0_0_#4169e1]" : "hover:bg-slate-50"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-950">{customer.name || "Khách vãng lai"}</p>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-500">{customer.companyName || customer.phone || customer.email || "Chưa có liên hệ"}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${priorityClass(customer.crm.priority)}`}>
                        {priorityLabel(customer.crm.priority)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge>{customer.segment}</Badge>
                      <Badge>{stageLabel(customer.crm.stage)}</Badge>
                      {isDueFollowUp(customer.crm.nextActionAt) ? <Badge tone="red">Đến lịch</Badge> : null}
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-1 text-xs font-medium text-slate-500">
                      <span>{customer.orderCount} đơn</span>
                      <span>{customer.chats.length} chat</span>
                      <span>{formatCurrency(customer.totalSpent)}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>

          {selectedCustomer ? (
            <CustomerWorkspace customer={selectedCustomer} updateCrm={updateCrm} copySummary={copySummary} />
          ) : (
            <div className="flex items-center justify-center p-8 text-center text-sm font-bold text-slate-500">
              Chọn một khách hàng để xem hồ sơ chăm sóc.
            </div>
          )}
        </section>
      </div>
    </AdminLayoutComponent>
  );
}

function CustomerWorkspace({
  customer,
  updateCrm,
  copySummary,
}: {
  customer: EnrichedCustomer;
  updateCrm: (customer: EnrichedCustomer, patch: Partial<CrmRecord>) => Promise<void>;
  copySummary: (customer: EnrichedCustomer) => void;
}) {
  const timeline = [
    ...(customer.crm.activities || []).map((activity) => ({
      id: `crm-${activity.id}`,
      date: activity.createdAt,
      title: activity.title,
      desc: activity.description || activity.type,
      type: "crm",
    })),
    ...customer.orders.map((order) => ({
      id: `order-${order.id}`,
      date: order.createdAt,
      title: `Đơn ${order.orderCode}`,
      desc: `${formatCurrency(order.totalAmount)} - ${order.items?.[0]?.productName || "Đơn hàng"}`,
      type: "order",
    })),
    ...customer.chats.map((chat) => ({
      id: `chat-${chat.id}`,
      date: chat.lastMessageAt,
      title: `Hội thoại ${chatStatusLabel(chat.status)}`,
      desc: chat.lastMessagePreview || "Hội thoại khách hàng",
      type: "chat",
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="grid min-h-0 xl:grid-cols-[minmax(0,1fr)_340px]">
      <main className="min-h-0 overflow-visible bg-slate-50/40 p-4 sm:p-5 xl:overflow-y-auto">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold text-slate-950 md:text-2xl">{customer.name || "Khách vãng lai"}</h2>
                <Badge>{customer.segment}</Badge>
                <Badge>{customer.type === "Member" ? "Thành viên" : "Khách vãng lai"}</Badge>
              </div>
              <p className="mt-2 text-sm font-medium text-slate-500">{customer.companyName || customer.lastAddress || "Chưa có công ty/địa chỉ"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {customer.phone ? <ActionLink href={`tel:${customer.phone}`} icon={<Phone className="h-4 w-4" />} label="Gọi" /> : null}
              {customer.email ? <ActionLink href={`mailto:${customer.email}`} icon={<Mail className="h-4 w-4" />} label="Gửi thư" /> : null}
              <button onClick={() => copySummary(customer)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]">
                <Copy className="h-4 w-4" />
                Sao chép hồ sơ
              </button>
            </div>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <MiniMetric label="Điểm tiềm năng" value={customer.leadScore.toString()} />
            <MiniMetric label="Tổng chi tiêu" value={formatCurrency(customer.totalSpent)} />
            <MiniMetric label="Đơn hàng" value={`${customer.orderCount} đơn`} />
            <MiniMetric label="Liên hệ gần nhất" value={formatDate(customer.lastContactAt)} />
          </div>
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Lịch sử đơn hàng">
            {customer.orders.length ? customer.orders.slice(0, 8).map((order) => (
              <div key={order.id} className="rounded-xl border border-slate-200 p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_104px] items-start gap-3">
                  <div className="min-w-0">
                    <p className="break-all font-semibold leading-6 text-slate-950">{order.orderCode}</p>
                    <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-500">{order.items?.[0]?.productName || "Đơn hàng"}</p>
                  </div>
                  <p className="whitespace-nowrap text-right text-sm font-semibold text-[#d70018]">{formatCurrency(order.totalAmount)}</p>
                </div>
                <p className="mt-2 text-xs font-medium text-slate-500">{formatDate(order.createdAt)}</p>
              </div>
            )) : <EmptyText>Chưa có đơn hàng.</EmptyText>}
          </Panel>

          <Panel title="Lịch sử chat">
            {customer.chats.length ? customer.chats.slice(0, 8).map((chat) => (
              <div key={chat.id} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-950">{chatStatusLabel(chat.status)}</p>
                  <p className="text-xs font-medium text-slate-500">{formatDate(chat.lastMessageAt)}</p>
                </div>
                <p className="mt-1 line-clamp-2 text-sm font-medium leading-5 text-slate-600">{chat.lastMessagePreview || "Không có nội dung xem trước"}</p>
              </div>
            )) : <EmptyText>Chưa có hội thoại chat.</EmptyText>}
          </Panel>
        </section>

        <Panel title="Dòng thời gian chăm sóc" className="mt-4">
          {timeline.length ? timeline.slice(0, 12).map((item) => (
            <div key={item.id} className="flex gap-3 border-b border-slate-100 py-3 last:border-b-0">
              <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.type === "order" ? "bg-[#d70018]" : "bg-[#4169e1]"}`} />
              <div className="min-w-0">
                <p className="font-semibold text-slate-950">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-sm font-medium text-slate-600">{item.desc}</p>
                <p className="mt-1 text-xs font-medium text-slate-400">{formatDate(item.date)}</p>
              </div>
            </div>
          )) : <EmptyText>Chưa có hoạt động.</EmptyText>}
        </Panel>
      </main>

      <aside className="min-h-0 overflow-visible border-t border-slate-200 bg-white p-4 xl:overflow-y-auto xl:border-l xl:border-t-0">
        <div className="space-y-4">
          <Panel title="Quy trình chăm sóc">
            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Giai đoạn
              <select value={customer.crm.stage} onChange={(event) => updateCrm(customer, { stage: event.target.value as CrmStage })} className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]">
                {stageOptions.map((stage) => <option key={stage.value} value={stage.value}>{stage.label}</option>)}
              </select>
            </label>
            <label className="mt-3 grid gap-1 text-sm font-semibold text-slate-700">
              Mức ưu tiên
              <select value={customer.crm.priority} onChange={(event) => updateCrm(customer, { priority: event.target.value as CrmPriority })} className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]">
                {priorityOptions.map((priority) => <option key={priority.value} value={priority.value}>{priority.label}</option>)}
              </select>
            </label>
            <label className="mt-3 grid gap-1 text-sm font-semibold text-slate-700">
              Nhân sự phụ trách
              <input value={customer.crm.owner} onChange={(event) => updateCrm(customer, { owner: event.target.value })} placeholder="Tên nhân viên sale" className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]" />
            </label>
            <label className="mt-3 grid gap-1 text-sm font-semibold text-slate-700">
              Giá trị cơ hội dự kiến
              <input type="number" value={customer.crm.expectedValue ?? 0} onChange={(event) => updateCrm(customer, { expectedValue: Number(event.target.value) || 0 })} className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]" />
            </label>
            <label className="mt-3 grid gap-1 text-sm font-semibold text-slate-700">
              Lịch chăm sóc tiếp theo
              <input type="datetime-local" value={toDateTimeLocal(customer.crm.nextActionAt)} onChange={(event) => updateCrm(customer, { nextActionAt: fromDateTimeLocal(event.target.value) })} className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-[#4169e1]" />
            </label>
          </Panel>

          <Panel title="Ghi chú chăm sóc">
            <textarea
              value={customer.crm.note}
              onChange={(event) => updateCrm(customer, { note: event.target.value, lastTouchAt: new Date().toISOString() })}
              rows={8}
              placeholder="Nhu cầu, sản phẩm quan tâm, báo giá, lịch gọi lại..."
              className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium leading-6 outline-none transition focus:border-[#4169e1] focus:ring-4 focus:ring-blue-100"
            />
            <div className="mt-2 flex flex-wrap gap-1">
              {["Dự án", "Cần VAT", "Mua số lượng", "Cần báo giá", "Cần gọi lại"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => updateCrm(customer, { tags: toggleTag(customer.crm.tags, tag) })}
                  className={`rounded-full px-2 py-1 text-[11px] font-semibold ${customer.crm.tags.includes(tag) ? "bg-blue-100 text-[#4169e1]" : "bg-slate-100 text-slate-600"}`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Gợi ý chăm sóc">
            <div className="space-y-2 text-sm font-medium leading-6 text-slate-600">
              {getCareSuggestions(customer).map((item) => (
                <p key={item} className="rounded-xl bg-slate-50 px-3 py-2">{item}</p>
              ))}
            </div>
          </Panel>
        </div>
      </aside>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[#4169e1]">
        {React.cloneElement(icon as React.ReactElement<{ className?: string }>, { className: "h-4 w-4" })}
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      </div>
      <p className="mt-2 text-xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</h3>
      {children}
    </section>
  );
}

function ActionLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <a href={href} className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#111116] px-3 text-xs font-semibold text-white transition hover:bg-slate-800">
      {icon}
      {label}
    </a>
  );
}

function Badge({ children, tone = "blue" }: { children: React.ReactNode; tone?: "blue" | "red" }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone === "red" ? "bg-red-100 text-red-700" : "bg-blue-100 text-[#4169e1]"}`}>
      {children}
    </span>
  );
}

function EmptyText({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-slate-50 px-3 py-3 text-sm font-medium text-slate-500">{children}</p>;
}

function createDefaultCrmRecord(customer: AdminCustomer, orders: AdminOrder[], chats: AdminChatConversationSummary[]): CrmRecord {
  const hasOpenChat = chats.some((chat) => chat.status !== "Closed");
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + (hasOpenChat ? 1 : 7));

  return {
    stage: hasOpenChat ? "consulting" : customer.orderCount > 0 ? "won" : "lead",
    priority: customer.totalSpent >= 20000000 || hasOpenChat ? "hot" : customer.orderCount > 1 ? "warm" : "normal",
    owner: "",
    nextActionAt: nextDate.toISOString(),
    note: "",
    tags: customer.companyName ? ["Công ty"] : orders.some((order) => order.needInvoice) ? ["Cần VAT"] : [],
    activities: [],
  };
}

function getCustomerKey(customer: AdminCustomer) {
  return customer.id;
}

function isSameCustomer(customer: AdminCustomer, order: AdminOrder) {
  const emailMatch = customer.email && normalize(customer.email) === normalize(order.customerEmail || "");
  const phoneMatch = customer.phone && normalizePhone(customer.phone) === normalizePhone(order.customerPhone || "");
  return Boolean(emailMatch || phoneMatch);
}

function isSameChatCustomer(customer: AdminCustomer, chat: AdminChatConversationSummary) {
  const emailMatch = customer.email && normalize(customer.email) === normalize(chat.customerEmail || "");
  const phoneMatch = customer.phone && normalizePhone(customer.phone) === normalizePhone(chat.customerPhone || "");
  return Boolean(emailMatch || phoneMatch);
}

function normalizePhone(value: string) {
  return value.replace(/\D/g, "");
}

function getLatestDate(values: string[]) {
  const dates = values.filter(Boolean).map((value) => new Date(value).getTime()).filter((value) => Number.isFinite(value));
  if (!dates.length) return new Date().toISOString();
  return new Date(Math.max(...dates)).toISOString();
}

function getCustomerSegment(customer: AdminCustomer, orders: AdminOrder[], chats: AdminChatConversationSummary[], lastContactAt: string) {
  const days = daysSince(lastContactAt);
  if (customer.totalSpent >= 20000000 || customer.completedOrderCount >= 5) return "Khách thân thiết";
  if (chats.some((chat) => chat.status !== "Closed")) return "Đang tư vấn";
  if (days > 30 && customer.orderCount > 0) return "Cần chăm sóc";
  if (customer.orderCount <= 1 && orders.length <= 1) return "Khách mới";
  return "Thường";
}

function getLeadScore(customer: AdminCustomer, orders: AdminOrder[], chats: AdminChatConversationSummary[], crm: CrmRecord) {
  const priorityScore = crm.priority === "hot" ? 40 : crm.priority === "warm" ? 20 : 8;
  const chatScore = chats.filter((chat) => chat.status !== "Closed").length * 18;
  const spendScore = Math.min(Math.floor(customer.totalSpent / 1000000), 30);
  const orderScore = Math.min(customer.orderCount * 4, 20);
  const dueScore = isDueFollowUp(crm.nextActionAt) ? 15 : 0;
  const invoiceScore = orders.some((order) => order.needInvoice) ? 8 : 0;
  return priorityScore + chatScore + spendScore + orderScore + dueScore + invoiceScore;
}

function daysSince(value: string) {
  return Math.floor((Date.now() - new Date(value).getTime()) / (24 * 60 * 60 * 1000));
}

function isDueFollowUp(value?: string | null) {
  if (!value) return false;
  return new Date(value).getTime() <= Date.now();
}

function stageLabel(stage: CrmStage) {
  return stageOptions.find((item) => item.value === stage)?.label ?? stage;
}

function priorityLabel(priority: CrmPriority) {
  return priorityOptions.find((item) => item.value === priority)?.label ?? priority;
}

function priorityClass(priority: CrmPriority) {
  if (priority === "hot") return "bg-red-100 text-red-700";
  if (priority === "warm") return "bg-amber-100 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

function chatStatusLabel(status: string) {
  const labels: Record<string, string> = {
    Open: "đang mở",
    Pending: "đang chờ",
    Assigned: "đã phân công",
    Closed: "đã đóng",
    Resolved: "đã xử lý",
  };
  return labels[status] ?? status;
}

function formatDate(value: string) {
  if (!value) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function toDateTimeLocal(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function fromDateTimeLocal(value: string) {
  return value ? new Date(value).toISOString() : "";
}

function toggleTag(tags: string[], tag: string) {
  return tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag];
}

function getCareSuggestions(customer: EnrichedCustomer) {
  const suggestions = [];
  if (customer.segment === "Khách thân thiết") suggestions.push("Ưu tiên gọi trực tiếp, báo giá nhanh và giữ hàng trước cho khách.");
  if (customer.orders.some((order) => order.needInvoice)) suggestions.push("Khách có nhu cầu VAT, nên chuẩn bị thông tin công ty và mã số thuế khi chốt đơn.");
  if (customer.chats.some((chat) => chat.status !== "Closed")) suggestions.push("Đang có hội thoại mở, nên phản hồi trong trang hội thoại quản trị trước khi gọi lại.");
  if (customer.segment === "Cần chăm sóc") suggestions.push("Đã lâu chưa phát sinh đơn, nên gửi gợi ý sản phẩm mới hoặc ưu đãi phù hợp.");
  if (customer.orderCount <= 1) suggestions.push("Khách mới, nên xác nhận nhu cầu sử dụng và đề xuất combo/phụ kiện đi kèm.");
  return suggestions.length ? suggestions : ["Theo dõi nhu cầu, cập nhật ghi chú sau mỗi lần gọi hoặc chat với khách."];
}

function fromBackendCrmRecord(record: AdminCustomerCrmRecord): CrmRecord {
  return {
    id: record.id,
    customerKey: record.customerKey,
    stage: normalizeStage(record.stage),
    priority: normalizePriority(record.priority),
    owner: record.owner || "",
    nextActionAt: record.nextActionAt || null,
    note: record.note || "",
    tags: record.tags || [],
    lastTouchAt: record.lastTouchAt || null,
    expectedValue: record.expectedValue ?? null,
    activities: record.activities || [],
  };
}

function normalizeStage(value: string): CrmStage {
  return stageOptions.some((item) => item.value === value) ? (value as CrmStage) : "lead";
}

function normalizePriority(value: string): CrmPriority {
  return priorityOptions.some((item) => item.value === value) ? (value as CrmPriority) : "normal";
}
