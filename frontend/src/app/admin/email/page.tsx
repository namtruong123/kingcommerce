"use client";

import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Loader,
  Mail,
  Play,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Users,
  Workflow,
} from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import {
  AdminManualEmailPayload,
  EmailAutomationWorkflow,
  EmailAutomationWorkflowPayload,
  EmailCampaign,
  EmailCampaignPayload,
  EmailMarketingOverview,
  EmailQueueItem,
  EmailTemplate,
  EmailTemplatePayload,
  EmailTrackingEvent,
  NewsletterSubscriber,
  NewsletterSubscriberPayload,
  SmtpDiagnostics,
  adminService,
} from "@/services/admin.service";

type TabKey = "overview" | "compose" | "subscribers" | "templates" | "campaigns" | "queue" | "automations" | "settings";

const templateHtml = `<div style="border:1px solid #dbeafe;border-radius:20px;overflow:hidden;background:#ffffff;font-family:'Montserrat','Segoe UI',Arial,sans-serif;font-weight:500;">
  <div style="padding:22px 24px;background:#ffffff;border-bottom:3px solid #e31b35;">
    <img src="{{logo_url}}" alt="Huy Phát Electronics" width="210" style="display:block;width:210px;max-width:210px;height:auto;border:0;">
  </div>
  <div style="padding:26px;">
    <p style="margin:0 0 10px;color:#4169e1;font-size:12px;font-weight:700;text-transform:uppercase;">Báo giá nhanh</p>
    <h2 style="margin:0 0 14px;color:#0f172a;font-size:26px;line-height:34px;font-weight:700;">Ưu đãi mới dành cho anh/chị</h2>
    <p style="margin:0 0 18px;color:#475569;font-size:15px;line-height:25px;">Huy Phát gửi anh/chị bảng giá và các lựa chọn sản phẩm phù hợp cho nhu cầu dự án, đại lý và doanh nghiệp.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border-collapse:separate;border-spacing:0 8px;">
      <tr><td style="padding:12px 14px;border-radius:12px;background:#f1f5ff;color:#1e293b;font-weight:600;">Có VAT, hỗ trợ báo giá nhanh</td></tr>
      <tr><td style="padding:12px 14px;border-radius:12px;background:#fff7ed;color:#1e293b;font-weight:600;">Tư vấn đúng mã, đúng tồn kho, đúng nhu cầu</td></tr>
      <tr><td style="padding:12px 14px;border-radius:12px;background:#f0fdf4;color:#1e293b;font-weight:600;">Hotline/Zalo: {{hotline}}</td></tr>
    </table>
    <a href="{{website_url}}" style="display:inline-block;border-radius:999px;background:#ff9418;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 20px;">Xem sản phẩm ngay</a>
  </div>
</div>`;

const emptyManual: AdminManualEmailPayload = {
  emails: [],
  includeSubscribers: true,
  includeRecentCustomers: false,
  recentCustomerLimit: 100,
  subject: "Bảng giá và ưu đãi mới từ Huy Phát Electronics",
  previewText: "Cập nhật sản phẩm, báo giá và ưu đãi mới nhất.",
  htmlBody: templateHtml,
  plainTextBody: "",
  mergeTags: {},
  includeUnsubscribeLink: true,
};

const emptySubscriber: NewsletterSubscriberPayload = {
  email: "",
  phone: "",
  fullName: "",
  source: "admin",
  status: "Subscribed",
  preferences: "quote,promotion,newsletter",
  note: "",
};

const emptyTemplate: EmailTemplatePayload = {
  key: "",
  name: "Báo giá nhanh",
  category: "quote",
  subject: "Bảng giá và ưu đãi mới từ Huy Phát Electronics",
  previewText: "Cập nhật sản phẩm, báo giá và ưu đãi mới nhất.",
  htmlBody: templateHtml,
  plainTextBody: "",
  isDefault: false,
  isActive: true,
};

const emptyCampaign: EmailCampaignPayload = {
  name: "",
  subject: "",
  previewText: "",
  templateId: null,
  segment: "subscribers",
  status: "Draft",
  scheduledAt: null,
  abTestEnabled: false,
  variantASubject: "",
  variantBSubject: "",
};

const emptyAutomation: EmailAutomationWorkflowPayload = {
  name: "",
  trigger: "new_subscriber",
  segment: "subscribers",
  delayMinutes: 0,
  templateId: null,
  isActive: true,
};

const emptyOverview: EmailMarketingOverview = {
  subscriberCount: 0,
  unsubscribedCount: 0,
  bouncedCount: 0,
  campaignCount: 0,
  templateCount: 0,
  automationCount: 0,
  queuedCount: 0,
  sentCount: 0,
  failedCount: 0,
  openCount: 0,
  clickCount: 0,
  openRate: 0,
  clickRate: 0,
};

export default function AdminEmailPage() {
  const [tab, setTab] = useState<TabKey>("overview");
  const [overview, setOverview] = useState<EmailMarketingOverview | null>(null);
  const [diagnostics, setDiagnostics] = useState<SmtpDiagnostics | null>(null);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [queue, setQueue] = useState<EmailQueueItem[]>([]);
  const [automations, setAutomations] = useState<EmailAutomationWorkflow[]>([]);
  const [tracking, setTracking] = useState<EmailTrackingEvent[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [subscriberStatus, setSubscriberStatus] = useState("Subscribed");
  const [queueStatus, setQueueStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [emailText, setEmailText] = useState("");
  const [manual, setManual] = useState(emptyManual);
  const [subscriberForm, setSubscriberForm] = useState(emptySubscriber);
  const [templateForm, setTemplateForm] = useState(emptyTemplate);
  const [campaignForm, setCampaignForm] = useState(emptyCampaign);
  const [automationForm, setAutomationForm] = useState(emptyAutomation);
  const [previewHtml, setPreviewHtml] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const activeTemplate = useMemo(() => templates.find((item) => item.id === campaignForm.templateId) || templates[0], [campaignForm.templateId, templates]);

  useEffect(() => {
    void loadAll();
  }, []);

  async function loadAll() {
    setError("");
    const requests = await Promise.allSettled([
      adminService.getEmailMarketingOverview(),
      adminService.getEmailDiagnostics(),
      adminService.getEmailTemplates(),
      adminService.getEmailCampaigns(),
      adminService.getEmailQueue({ status: queueStatus }),
      adminService.getEmailAutomations(),
      adminService.getEmailTracking(),
      adminService.getNewsletterSubscribers({ status: subscriberStatus, q: search }),
    ]);

    const nextOverview = settledValue(requests[0], emptyOverview);
    const diag = settledValue<SmtpDiagnostics | null>(requests[1], null);
    const nextTemplates = settledValue<EmailTemplate[]>(requests[2], []);
    const nextCampaigns = settledValue<EmailCampaign[]>(requests[3], []);
    const nextQueue = settledValue<EmailQueueItem[]>(requests[4], []);
    const nextAutomations = settledValue<EmailAutomationWorkflow[]>(requests[5], []);
    const nextTracking = settledValue<EmailTrackingEvent[]>(requests[6], []);
    const nextSubscribers = settledValue<NewsletterSubscriber[]>(requests[7], []);

    setOverview(nextOverview);
    setDiagnostics(diag);
    setTemplates(nextTemplates);
    setCampaigns(nextCampaigns);
    setQueue(nextQueue);
    setAutomations(nextAutomations);
    setTracking(nextTracking);
    setSubscribers(nextSubscribers);

    if (!campaignForm.templateId && nextTemplates[0]) {
      setCampaignForm((current) => ({ ...current, templateId: nextTemplates[0].id, subject: nextTemplates[0].subject, previewText: nextTemplates[0].previewText }));
    }

    const failedLabels = [
      "tổng quan",
      "SMTP",
      "template",
      "campaign",
      "queue",
      "automation",
      "tracking",
      "subscriber",
    ].filter((_, index) => requests[index].status === "rejected");

    if (failedLabels.length > 0) {
      setError(`Một số dữ liệu email chưa tải được: ${failedLabels.join(", ")}. Vui lòng làm mới lại trang hoặc kiểm tra backend.`);
    }
    return;

    try {
      const [nextOverview, diag, nextTemplates, nextCampaigns, nextQueue, nextAutomations, nextTracking, nextSubscribers] = await Promise.all([
        adminService.getEmailMarketingOverview(),
        adminService.getEmailDiagnostics(),
        adminService.getEmailTemplates(),
        adminService.getEmailCampaigns(),
        adminService.getEmailQueue({ status: queueStatus }),
        adminService.getEmailAutomations(),
        adminService.getEmailTracking(),
        adminService.getNewsletterSubscribers({ status: subscriberStatus, q: search }),
      ]);
      setOverview(nextOverview);
      setDiagnostics(diag);
      setTemplates(nextTemplates);
      setCampaigns(nextCampaigns);
      setQueue(nextQueue);
      setAutomations(nextAutomations);
      setTracking(nextTracking);
      setSubscribers(nextSubscribers);
      if (!campaignForm.templateId && nextTemplates[0]) {
        setCampaignForm((current) => ({ ...current, templateId: nextTemplates[0].id, subject: nextTemplates[0].subject, previewText: nextTemplates[0].previewText }));
      }
    } catch (requestError) {
      setError(getRequestMessage(requestError, "Chưa tải được dữ liệu email marketing."));
    }
  }

  async function refreshSubscribers() {
    setSubscribers(await adminService.getNewsletterSubscribers({ status: subscriberStatus, q: search }));
  }

  async function refreshQueue() {
    setQueue(await adminService.getEmailQueue({ status: queueStatus }));
    setOverview(await adminService.getEmailMarketingOverview());
  }

  function selectTemplate(template: EmailTemplate) {
    setTemplateForm({
      id: template.id,
      key: template.key,
      name: template.name,
      category: template.category,
      subject: template.subject,
      previewText: template.previewText,
      htmlBody: template.htmlBody,
      plainTextBody: template.plainTextBody,
      isDefault: template.isDefault,
      isActive: template.isActive,
    });
    setManual((current) => ({
      ...current,
      subject: template.subject,
      previewText: template.previewText,
      htmlBody: template.htmlBody,
      plainTextBody: template.plainTextBody,
    }));
  }

  function selectCampaign(campaign: EmailCampaign) {
    setCampaignForm({
      id: campaign.id,
      name: campaign.name,
      subject: campaign.subject,
      previewText: campaign.previewText,
      templateId: campaign.templateId || null,
      segment: campaign.segment,
      status: campaign.status,
      scheduledAt: campaign.scheduledAt || null,
      abTestEnabled: campaign.abTestEnabled,
      variantASubject: campaign.variantASubject,
      variantBSubject: campaign.variantBSubject,
    });
  }

  async function previewEmail() {
    setBusy(true);
    setError("");
    try {
      const result = await adminService.previewManualEmail(buildManualPayload());
      setPreviewHtml(result.html);
    } catch (requestError) {
      setError(getRequestMessage(requestError, "Chưa tạo được preview email."));
    } finally {
      setBusy(false);
    }
  }

  async function sendManualEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runBusy(async () => {
      const result = await adminService.sendManualEmail(buildManualPayload());
      setMessage(result.message);
      await loadAll();
    }, "Chưa gửi được email.");
  }

  async function saveSubscriber(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runBusy(async () => {
      await adminService.saveNewsletterSubscriber(subscriberForm);
      setSubscriberForm(emptySubscriber);
      setMessage("Đã lưu subscriber.");
      await refreshSubscribers();
    }, "Chưa lưu được subscriber.");
  }

  async function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runBusy(async () => {
      const saved = await adminService.saveEmailTemplate(templateForm);
      setMessage("Đã lưu email template.");
      setTemplateForm({ ...emptyTemplate, id: saved.id, key: saved.key });
      await loadAll();
    }, "Chưa lưu được template.");
  }

  async function saveCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runBusy(async () => {
      const saved = await adminService.saveEmailCampaign(campaignForm);
      setMessage("Đã lưu chiến dịch.");
      selectCampaign(saved);
      await loadAll();
    }, "Chưa lưu được chiến dịch.");
  }

  async function saveAutomation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runBusy(async () => {
      await adminService.saveEmailAutomation(automationForm);
      setAutomationForm(emptyAutomation);
      setMessage("Đã lưu automation.");
      await loadAll();
    }, "Chưa lưu được automation.");
  }

  async function runBusy(action: () => Promise<void>, fallback: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (requestError) {
      setError(getRequestMessage(requestError, fallback));
    } finally {
      setBusy(false);
    }
  }

  function buildManualPayload(): AdminManualEmailPayload {
    return {
      ...manual,
      emails: splitEmails(emailText),
      recentCustomerLimit: Number(manual.recentCustomerLimit || 100),
    };
  }

  return (
    <AdminLayoutComponent>
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#4169e1]">Email marketing suite</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-950">Quản lý Mail & Newsletter</h1>
              <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-slate-500">
                Quản lý subscriber, template, chiến dịch, hàng đợi gửi, automation, A/B testing cơ bản và thống kê tracking trong một màn hình.
              </p>
            </div>
            <button onClick={loadAll} className={secondaryButtonClass}>
              <RefreshCw className="h-4 w-4" />
              Làm mới
            </button>
          </div>
        </div>

        {message ? <Alert tone="success" text={message} /> : null}
        {error ? <Alert tone="error" text={error} /> : null}

        <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <TabButton active={tab === "overview"} onClick={() => setTab("overview")} icon={<BarChart3 />} label="Tổng quan" />
          <TabButton active={tab === "compose"} onClick={() => setTab("compose")} icon={<Send />} label="Soạn mail" />
          <TabButton active={tab === "subscribers"} onClick={() => setTab("subscribers")} icon={<Users />} label="Subscriber" />
          <TabButton active={tab === "templates"} onClick={() => setTab("templates")} icon={<FileText />} label="Template" />
          <TabButton active={tab === "campaigns"} onClick={() => setTab("campaigns")} icon={<Sparkles />} label="Campaign" />
          <TabButton active={tab === "queue"} onClick={() => setTab("queue")} icon={<Clock />} label="Queue" />
          <TabButton active={tab === "automations"} onClick={() => setTab("automations")} icon={<Workflow />} label="Automation" />
          <TabButton active={tab === "settings"} onClick={() => setTab("settings")} icon={<Settings />} label="SMTP" />
        </div>

        {tab === "overview" ? (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-4">
              <Metric icon={<Users />} label="Đang nhận mail" value={String(overview?.subscriberCount || 0)} />
              <Metric icon={<Sparkles />} label="Chiến dịch" value={String(overview?.campaignCount || 0)} />
              <Metric icon={<Clock />} label="Đang chờ gửi" value={String(overview?.queuedCount || 0)} />
              <Metric icon={<Activity />} label="Tỉ lệ mở / click" value={`${overview?.openRate || 0}% / ${overview?.clickRate || 0}%`} />
            </div>
            <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
              <Panel title="Chiến dịch gần đây">
                <DataList
                  items={campaigns.slice(0, 8)}
                  empty="Chưa có chiến dịch."
                  render={(item) => (
                    <ListRow key={item.id} title={item.name} meta={`${labelSegment(item.segment)} · ${labelStatus(item.status)}`} value={`${item.sentCount}/${item.recipientCount || 0}`} />
                  )}
                />
              </Panel>
              <Panel title="Tracking mới nhất">
                <DataList
                  items={tracking.slice(0, 8)}
                  empty="Chưa có tracking event."
                  render={(item) => <ListRow key={item.id} title={item.email || item.eventType} meta={item.url || item.eventType} value={formatDate(item.occurredAt)} />}
                />
              </Panel>
            </div>
          </div>
        ) : null}

        {tab === "compose" ? (
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_440px]">
            <form onSubmit={sendManualEmail} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <PanelTitle title="Soạn & gửi email thủ công" sub="Có thể gửi theo email nhập tay, subscriber hoặc khách mua gần đây." />
              <div className="grid gap-3 md:grid-cols-3">
                {templates.slice(0, 6).map((item) => (
                  <button type="button" key={item.id} onClick={() => selectTemplate(item)} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-[#4169e1] hover:bg-white">
                    <p className="text-sm font-bold text-slate-950">{item.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-500">{item.subject}</p>
                  </button>
                ))}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Tiêu đề email"><input value={manual.subject} onChange={(event) => setManual({ ...manual, subject: event.target.value })} className={controlClass} required /></Field>
                <Field label="Preview text"><input value={manual.previewText} onChange={(event) => setManual({ ...manual, previewText: event.target.value })} className={controlClass} /></Field>
              </div>
              <Field label="Email nhận thủ công"><textarea value={emailText} onChange={(event) => setEmailText(event.target.value)} rows={4} placeholder="khach1@email.com, khach2@email.com" className={`${controlClass} min-h-[110px] py-2`} /></Field>
              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 md:grid-cols-3">
                <CheckField label="Gửi subscriber" checked={manual.includeSubscribers} onChange={(value) => setManual({ ...manual, includeSubscribers: value })} />
                <CheckField label="Khách mua gần đây" checked={manual.includeRecentCustomers} onChange={(value) => setManual({ ...manual, includeRecentCustomers: value })} />
                <CheckField label="Link hủy đăng ký" checked={manual.includeUnsubscribeLink} onChange={(value) => setManual({ ...manual, includeUnsubscribeLink: value })} />
              </div>
              <Field label="Nội dung HTML"><textarea value={manual.htmlBody} onChange={(event) => setManual({ ...manual, htmlBody: event.target.value })} rows={10} className={`${controlClass} min-h-[260px] py-2 font-mono text-xs leading-5`} /></Field>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={previewEmail} disabled={busy} className={secondaryButtonClass}><Eye className="h-4 w-4" />Preview</button>
                <button disabled={busy} className={primaryButtonClass}>{busy ? <Loader className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Gửi email</button>
              </div>
            </form>
            <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-950">Preview</div>
              {previewHtml ? <iframe srcDoc={previewHtml} title="Email preview" className="h-[720px] w-full bg-white" /> : <div className="grid h-[320px] place-items-center p-6 text-center text-sm font-medium text-slate-500">Bấm Preview để kiểm tra email trước khi gửi.</div>}
            </aside>
          </section>
        ) : null}

        {tab === "subscribers" ? (
          <section className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
            <form onSubmit={saveSubscriber} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <PanelTitle title="Subscriber" sub="Thêm mới hoặc cập nhật người nhận mail." />
              <input placeholder="Email" value={subscriberForm.email} onChange={(event) => setSubscriberForm({ ...subscriberForm, email: event.target.value })} className={controlClass} required />
              <input placeholder="Tên khách" value={subscriberForm.fullName} onChange={(event) => setSubscriberForm({ ...subscriberForm, fullName: event.target.value })} className={controlClass} />
              <input placeholder="Số điện thoại" value={subscriberForm.phone} onChange={(event) => setSubscriberForm({ ...subscriberForm, phone: event.target.value })} className={controlClass} />
              <select value={subscriberForm.status} onChange={(event) => setSubscriberForm({ ...subscriberForm, status: event.target.value })} className={controlClass}>
                <option value="Subscribed">Đang nhận</option><option value="Unsubscribed">Đã hủy</option><option value="Bounced">Bounce</option>
              </select>
              <textarea placeholder="Ghi chú" value={subscriberForm.note} onChange={(event) => setSubscriberForm({ ...subscriberForm, note: event.target.value })} className={`${controlClass} min-h-[90px] py-2`} />
              <button disabled={busy} className={primaryButtonClass}><Plus className="h-4 w-4" />Lưu subscriber</button>
            </form>
            <Panel title="Danh sách subscriber">
              <div className="mb-3 flex flex-col gap-2 md:flex-row">
                <input placeholder="Tìm email, tên, SĐT..." value={search} onChange={(event) => setSearch(event.target.value)} className={controlClass} />
                <select value={subscriberStatus} onChange={(event) => setSubscriberStatus(event.target.value)} className={`${controlClass} md:max-w-48`}>
                  <option value="Subscribed">Đang nhận</option><option value="Unsubscribed">Đã hủy</option><option value="Bounced">Bounce</option><option value="all">Tất cả</option>
                </select>
                <button type="button" onClick={refreshSubscribers} className={secondaryButtonClass}>Lọc</button>
              </div>
              <Table
                headers={["Subscriber", "Nguồn", "Trạng thái", "Đã gửi", "Ngày đăng ký", ""]}
                rows={subscribers.map((item) => [
                  <CellTitle key="a" title={item.email} sub={[item.fullName, item.phone].filter(Boolean).join(" · ") || "Chưa có thông tin"} />,
                  item.source,
                  <StatusBadge key="s" value={item.status} />,
                  item.sentCount,
                  formatDate(item.createdAt),
                  <button key="d" type="button" onClick={() => adminService.deleteNewsletterSubscriber(item.id).then(refreshSubscribers)} className={miniButtonClass}><Trash2 className="h-3.5 w-3.5" /></button>,
                ])}
              />
            </Panel>
          </section>
        ) : null}

        {tab === "templates" ? (
          <section className="grid gap-4 lg:grid-cols-[420px_minmax(0,1fr)]">
            <form onSubmit={saveTemplate} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <PanelTitle title="Email template" sub="Mẫu mặc định, khuyến mãi, chăm sóc khách hàng, hàng mới." />
              <input placeholder="Tên template" value={templateForm.name} onChange={(event) => setTemplateForm({ ...templateForm, name: event.target.value })} className={controlClass} required />
              <div className="grid gap-3 md:grid-cols-2">
                <input placeholder="Key" value={templateForm.key} onChange={(event) => setTemplateForm({ ...templateForm, key: event.target.value })} className={controlClass} />
                <select value={templateForm.category} onChange={(event) => setTemplateForm({ ...templateForm, category: event.target.value })} className={controlClass}>
                  <option value="quote">Báo giá</option><option value="promotion">Khuyến mãi</option><option value="new-product">Sản phẩm mới</option><option value="care">Chăm sóc</option><option value="newsletter">Newsletter</option>
                </select>
              </div>
              <input placeholder="Subject" value={templateForm.subject} onChange={(event) => setTemplateForm({ ...templateForm, subject: event.target.value })} className={controlClass} required />
              <input placeholder="Preview text" value={templateForm.previewText} onChange={(event) => setTemplateForm({ ...templateForm, previewText: event.target.value })} className={controlClass} />
              <textarea value={templateForm.htmlBody} onChange={(event) => setTemplateForm({ ...templateForm, htmlBody: event.target.value })} rows={10} className={`${controlClass} min-h-[240px] py-2 font-mono text-xs`} />
              <div className="grid gap-3 md:grid-cols-2">
                <CheckField label="Mặc định" checked={templateForm.isDefault} onChange={(value) => setTemplateForm({ ...templateForm, isDefault: value })} />
                <CheckField label="Đang bật" checked={templateForm.isActive} onChange={(value) => setTemplateForm({ ...templateForm, isActive: value })} />
              </div>
              <button disabled={busy} className={primaryButtonClass}><Plus className="h-4 w-4" />Lưu template</button>
            </form>
            <Panel title="Thư viện template">
              <DataList
                items={templates}
                empty="Chưa có template."
                render={(item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                    <CellTitle title={item.name} sub={`${item.category} · ${item.subject}`} />
                    <div className="flex gap-2">
                      <button type="button" onClick={() => selectTemplate(item)} className={miniButtonClass}>Sửa</button>
                      <button type="button" onClick={() => adminService.deleteEmailTemplate(item.id).then(loadAll)} className={miniButtonClass}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                )}
              />
            </Panel>
          </section>
        ) : null}

        {tab === "campaigns" ? (
          <section className="grid gap-4 lg:grid-cols-[420px_minmax(0,1fr)]">
            <form onSubmit={saveCampaign} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <PanelTitle title="Chiến dịch email" sub="Tạo chiến dịch, chọn segment, lên lịch và bật A/B subject." />
              <input placeholder="Tên chiến dịch" value={campaignForm.name} onChange={(event) => setCampaignForm({ ...campaignForm, name: event.target.value })} className={controlClass} required />
              <select value={campaignForm.templateId || ""} onChange={(event) => {
                const selected = templates.find((item) => item.id === event.target.value);
                setCampaignForm({ ...campaignForm, templateId: event.target.value || null, subject: selected?.subject || campaignForm.subject, previewText: selected?.previewText || campaignForm.previewText });
              }} className={controlClass}>
                {templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <input placeholder="Subject" value={campaignForm.subject} onChange={(event) => setCampaignForm({ ...campaignForm, subject: event.target.value })} className={controlClass} required />
              <input placeholder="Preview text" value={campaignForm.previewText} onChange={(event) => setCampaignForm({ ...campaignForm, previewText: event.target.value })} className={controlClass} />
              <div className="grid gap-3 md:grid-cols-2">
                <select value={campaignForm.segment} onChange={(event) => setCampaignForm({ ...campaignForm, segment: event.target.value })} className={controlClass}>
                  <option value="subscribers">Subscriber</option><option value="recent_customers">Khách mua gần đây</option><option value="all">Tất cả</option><option value="promotion">Khuyến mãi</option><option value="newsletter">Newsletter</option>
                </select>
                <input type="datetime-local" value={toDateTimeLocal(campaignForm.scheduledAt)} onChange={(event) => setCampaignForm({ ...campaignForm, scheduledAt: event.target.value ? new Date(event.target.value).toISOString() : null })} className={controlClass} />
              </div>
              <CheckField label="Bật A/B testing subject" checked={campaignForm.abTestEnabled} onChange={(value) => setCampaignForm({ ...campaignForm, abTestEnabled: value })} />
              {campaignForm.abTestEnabled ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <input placeholder="Subject A" value={campaignForm.variantASubject} onChange={(event) => setCampaignForm({ ...campaignForm, variantASubject: event.target.value })} className={controlClass} />
                  <input placeholder="Subject B" value={campaignForm.variantBSubject} onChange={(event) => setCampaignForm({ ...campaignForm, variantBSubject: event.target.value })} className={controlClass} />
                </div>
              ) : null}
              <button disabled={busy} className={primaryButtonClass}><Plus className="h-4 w-4" />Lưu chiến dịch</button>
              <p className="text-xs font-medium text-slate-500">Template đang chọn: {activeTemplate?.name || "Chưa chọn"}</p>
            </form>
            <Panel title="Danh sách chiến dịch">
              <Table
                headers={["Chiến dịch", "Segment", "Trạng thái", "Gửi", "Mở/Click", ""]}
                rows={campaigns.map((item) => [
                  <CellTitle key="n" title={item.name} sub={item.subject} />,
                  labelSegment(item.segment),
                  <StatusBadge key="s" value={item.status} />,
                  `${item.sentCount}/${item.recipientCount || 0}`,
                  `${item.openCount}/${item.clickCount}`,
                  <div key="a" className="flex justify-end gap-2">
                    <button type="button" onClick={() => selectCampaign(item)} className={miniButtonClass}>Sửa</button>
                    <button type="button" onClick={() => adminService.enqueueEmailCampaign(item.id).then(loadAll)} className={miniButtonClass}><Play className="h-3.5 w-3.5" />Queue</button>
                    <button type="button" onClick={() => adminService.deleteEmailCampaign(item.id).then(loadAll)} className={miniButtonClass}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>,
                ])}
              />
            </Panel>
          </section>
        ) : null}

        {tab === "queue" ? (
          <Panel title="Hàng đợi gửi email">
            <div className="mb-3 flex flex-wrap gap-2">
              <select value={queueStatus} onChange={(event) => setQueueStatus(event.target.value)} className={`${controlClass} max-w-52`}>
                <option value="all">Tất cả</option><option value="Queued">Đang chờ</option><option value="Sent">Đã gửi</option><option value="Failed">Lỗi</option><option value="Skipped">Bỏ qua</option>
              </select>
              <button type="button" onClick={refreshQueue} className={secondaryButtonClass}>Lọc</button>
              <button type="button" onClick={() => runBusy(async () => {
                const result = await adminService.processEmailQueue(50);
                setMessage(`Đã xử lý ${result.processed} email: gửi ${result.sent}, lỗi ${result.failed}.`);
                await refreshQueue();
              }, "Chưa xử lý được hàng đợi.")} className={primaryButtonClass}><Play className="h-4 w-4" />Xử lý queue</button>
            </div>
            <Table
              headers={["Người nhận", "Chiến dịch", "Trạng thái", "Lịch gửi", "Lần thử", ""]}
              rows={queue.map((item) => [
                <CellTitle key="r" title={item.recipientEmail} sub={item.subject} />,
                item.campaignName || "-",
                <StatusBadge key="s" value={item.status} />,
                formatDate(item.scheduledAt),
                item.attemptCount,
                <button key="send" type="button" onClick={() => adminService.sendEmailQueueItem(item.id).then(refreshQueue)} className={miniButtonClass}><Send className="h-3.5 w-3.5" />Gửi</button>,
              ])}
            />
          </Panel>
        ) : null}

        {tab === "automations" ? (
          <section className="grid gap-4 lg:grid-cols-[420px_minmax(0,1fr)]">
            <form onSubmit={saveAutomation} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <PanelTitle title="Automation workflow" sub="Chuẩn bị logic tự động cho subscriber, chăm sóc và nhắc lại." />
              <input placeholder="Tên workflow" value={automationForm.name} onChange={(event) => setAutomationForm({ ...automationForm, name: event.target.value })} className={controlClass} required />
              <div className="grid gap-3 md:grid-cols-2">
                <select value={automationForm.trigger} onChange={(event) => setAutomationForm({ ...automationForm, trigger: event.target.value })} className={controlClass}>
                  <option value="new_subscriber">Subscriber mới</option><option value="quote_request">Yêu cầu báo giá</option><option value="abandoned_cart">Bỏ quên giỏ</option><option value="post_purchase">Sau mua hàng</option>
                </select>
                <input type="number" min={0} placeholder="Delay phút" value={automationForm.delayMinutes} onChange={(event) => setAutomationForm({ ...automationForm, delayMinutes: Number(event.target.value) })} className={controlClass} />
              </div>
              <select value={automationForm.templateId || ""} onChange={(event) => setAutomationForm({ ...automationForm, templateId: event.target.value || null })} className={controlClass}>
                <option value="">Chọn template</option>
                {templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <CheckField label="Đang bật workflow" checked={automationForm.isActive} onChange={(value) => setAutomationForm({ ...automationForm, isActive: value })} />
              <button disabled={busy} className={primaryButtonClass}><Plus className="h-4 w-4" />Lưu automation</button>
            </form>
            <Panel title="Workflow đang quản lý">
              <DataList
                items={automations}
                empty="Chưa có automation."
                render={(item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                    <CellTitle title={item.name} sub={`${labelTrigger(item.trigger)} · Delay ${item.delayMinutes} phút · ${item.templateName || "Chưa chọn template"}`} />
                    <div className="flex gap-2">
                      <StatusBadge value={item.isActive ? "Active" : "Paused"} />
                      <button type="button" onClick={() => adminService.deleteEmailAutomation(item.id).then(loadAll)} className={miniButtonClass}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                )}
              />
            </Panel>
          </section>
        ) : null}

        {tab === "settings" ? (
          <section className="grid gap-4 lg:grid-cols-[1fr_420px]">
            <Panel title="SMTP diagnostics">
              <div className="grid gap-3 md:grid-cols-2">
                <Info label="Host" value={diagnostics?.host || "Chưa cấu hình"} />
                <Info label="Port" value={String(diagnostics?.port || "")} />
                <Info label="From" value={`${diagnostics?.fromName || ""} <${diagnostics?.fromAddress || ""}>`} />
                <Info label="Admin nhận" value={diagnostics?.adminTo || "Chưa cấu hình"} />
                <Info label="SSL/TLS" value={diagnostics?.enableSsl ? "Bật" : "Tắt"} />
                <Info label="Password" value={diagnostics?.hasPassword ? "Đã có" : "Thiếu"} warning={!diagnostics?.hasPassword} />
              </div>
            </Panel>
            <Panel title="Gửi email test">
              <p className="mb-4 text-sm font-medium text-slate-500">Dùng để kiểm tra SMTP trước khi gửi chiến dịch thật.</p>
              <div className="flex gap-2">
                <input value={testEmail} onChange={(event) => setTestEmail(event.target.value)} placeholder="admin@email.com" className={controlClass} />
                <button type="button" onClick={() => runBusy(async () => {
                  const result = await adminService.sendTestEmail(testEmail.trim());
                  setMessage(result.message || "Đã gửi email test.");
                }, "Chưa gửi được email test.")} disabled={busy} className={primaryButtonClass}>
                  {busy ? <Loader className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Test
                </button>
              </div>
            </Panel>
          </section>
        ) : null}
      </div>
    </AdminLayoutComponent>
  );
}

const controlClass = "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-950 outline-none ring-[#4169e1] transition focus:ring-2";
const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButtonClass = "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-blue-50 hover:text-[#4169e1]";
const miniButtonClass = "inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-600 hover:bg-slate-50";

function splitEmails(value: string) {
  return value.split(/[\s,;]+/).map((item) => item.trim()).filter(Boolean);
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function toDateTimeLocal(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function getRequestMessage(error: unknown, fallback: string) {
  const data = (error as { response?: { data?: any } })?.response?.data;
  if (typeof data === "string") return data;
  if (typeof data?.message === "string" && !data.message.toLowerCase().includes("unexpected error")) return data.message;
  if (typeof data?.Message === "string" && !data.Message.toLowerCase().includes("unexpected error")) return data.Message;
  return fallback;
}

function settledValue<T>(result: PromiseSettledResult<T>, fallback: T) {
  return result.status === "fulfilled" ? result.value : fallback;
}

function labelStatus(value: string) {
  const map: Record<string, string> = { Draft: "Nháp", Queued: "Đang chờ", Scheduled: "Đã lên lịch", Sending: "Đang gửi", Sent: "Đã gửi", Failed: "Lỗi", Skipped: "Bỏ qua", Active: "Đang bật", Paused: "Tạm dừng" };
  return map[value] || value;
}

function labelSegment(value: string) {
  const map: Record<string, string> = { subscribers: "Subscriber", recent_customers: "Khách mua gần đây", all: "Tất cả", promotion: "Khuyến mãi", newsletter: "Newsletter" };
  return map[value] || value;
}

function labelTrigger(value: string) {
  const map: Record<string, string> = { new_subscriber: "Subscriber mới", quote_request: "Yêu cầu báo giá", abandoned_cart: "Bỏ quên giỏ", post_purchase: "Sau mua hàng" };
  return map[value] || value;
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-[#4169e1] [&>svg]:h-5 [&>svg]:w-5">{icon}</span><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="text-lg font-bold text-slate-950">{value}</p></div></div></div>;
}

function Alert({ tone, text }: { tone: "success" | "error"; text: string }) {
  return <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold ${tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}><CheckCircle2 className="h-4 w-4" />{text}</div>;
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return <button onClick={onClick} className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold transition [&>svg]:h-4 [&>svg]:w-4 ${active ? "bg-[#4169e1] text-white shadow-lg shadow-blue-600/20" : "border border-slate-200 bg-white text-slate-600 hover:bg-blue-50"}`}>{icon}{label}</button>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-bold text-slate-950">{title}</h2>{children}</section>;
}

function PanelTitle({ title, sub }: { title: string; sub: string }) {
  return <div><h2 className="text-lg font-bold text-slate-950">{title}</h2><p className="mt-1 text-sm font-medium text-slate-500">{sub}</p></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-2 text-sm font-bold text-slate-700">{label}{children}</label>;
}

function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
}

function StatusBadge({ value }: { value: string }) {
  const tone = value === "Subscribed" || value === "Sent" || value === "Active" ? "bg-emerald-50 text-emerald-700" : value === "Failed" || value === "Bounced" ? "bg-red-50 text-red-700" : value === "Queued" || value === "Scheduled" || value === "Sending" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600";
  const label = value === "Subscribed" ? "Đang nhận" : value === "Unsubscribed" ? "Đã hủy" : labelStatus(value);
  return <span className={`inline-flex rounded-full px-2 py-1 text-xs font-bold ${tone}`}>{label}</span>;
}

function Info({ label, value, warning = false }: { label: string; value: string; warning?: boolean }) {
  return <div className={`rounded-xl border p-3 ${warning ? "border-orange-200 bg-orange-50" : "border-slate-200 bg-slate-50"}`}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-950">{value || "-"}</p></div>;
}

function CellTitle({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return <div><p className="font-bold text-slate-950">{title}</p>{sub ? <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-500">{sub}</p> : null}</div>;
}

function ListRow({ title, meta, value }: { title: string; meta: string; value: string }) {
  return <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"><CellTitle title={title} sub={meta} /><span className="text-sm font-bold text-[#4169e1]">{value}</span></div>;
}

function DataList<T>({ items, empty, render }: { items: T[]; empty: string; render: (item: T) => ReactNode }) {
  if (items.length === 0) return <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm font-medium text-slate-500">{empty}</div>;
  return <div className="space-y-2">{items.map(render)}</div>;
}

function Table({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-auto rounded-xl border border-slate-200">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
          <tr>{headers.map((header) => <th key={header} className="px-4 py-3">{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row, index) => <tr key={index} className="border-t border-slate-100">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-4 py-3 align-middle font-medium text-slate-600">{cell}</td>)}</tr>) : <tr><td colSpan={headers.length} className="px-4 py-8 text-center text-sm font-medium text-slate-500">Chưa có dữ liệu.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
