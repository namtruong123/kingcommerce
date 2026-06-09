"use client";

import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  CheckCheck,
  Clock3,
  Mail,
  MessageSquareMore,
  PackageSearch,
  Paperclip,
  Phone,
  RefreshCw,
  Search,
  SendHorizontal,
  UserRoundCheck,
} from "lucide-react";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { ChatAttachment, ChatAttachmentCard, parseChatAttachment } from "@/components/chat/ChatAttachmentCard";
import {
  AdminOrder,
  AdminProduct,
  AdminChatConversation,
  AdminChatConversationSummary,
  adminService,
} from "@/services/admin.service";

const statuses = [
  { value: "", label: "Tất cả" },
  { value: "New", label: "Mới" },
  { value: "Open", label: "Đang xử lý" },
  { value: "Waiting", label: "Chờ khách" },
  { value: "Closed", label: "Đã đóng" },
];
const adminChatTimeZone = "Asia/Bangkok";

const cannedReplies = [
  "Chào anh/chị, em đã nhận được yêu cầu và đang kiểm tra để phản hồi ngay.",
  "Anh/chị vui lòng gửi giúp em mã đơn hàng để em kiểm tra chi tiết.",
  "Anh/chị gửi thêm mã sản phẩm hoặc nhu cầu sử dụng để em tư vấn đúng mẫu phù hợp.",
  "Em sẽ liên hệ lại qua số điện thoại đã để trong phiên chat khi có thông tin xác nhận.",
];

export default function AdminChatsPage() {
  const [items, setItems] = useState<AdminChatConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conversation, setConversation] = useState<AdminChatConversation | null>(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachment | null>(null);
  const [aiProducts, setAiProducts] = useState<AdminProduct[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const nextItems = await adminService.getChatConversations({
        status: filterStatus || undefined,
        search: search.trim() || undefined,
      });
      setItems(nextItems);
      setSelectedId((current) => current ?? nextItems[0]?.id ?? null);
    } catch {
      setError("Không thể tải hộp thư chat.");
    } finally {
      setLoading(false);
    }
  }, [filterStatus, search]);

  const loadThread = useCallback(async (id: string) => {
    try {
      const nextConversation = await adminService.getChatConversation(id);
      setConversation(nextConversation);
      setNote(nextConversation.internalNote);
      setItems((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, status: nextConversation.status, unreadCustomerMessages: 0 }
            : item
        )
      );
    } catch {
      setError("Không thể tải hội thoại đã chọn.");
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    Promise.all([
      adminService.getOrders().catch(() => []),
      adminService.getProducts().catch(() => []),
    ]).then(([nextOrders, nextProducts]) => {
      setOrders(nextOrders);
      setProducts(nextProducts);
    });
  }, []);

  useEffect(() => {
    if (selectedId) loadThread(selectedId);
    else setConversation(null);
  }, [loadThread, selectedId]);

  const latestCustomerMessage = useMemo(
    () => [...(conversation?.messages || [])].reverse().find((message) => message.senderType === "Customer") ?? null,
    [conversation]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadItems().then(() => {
        const unread = items.reduce((total, item) => total + item.unreadCustomerMessages, 0);
        if (unread > 0 && typeof document !== "undefined" && document.hidden) {
          document.title = `(${unread}) Chat kinh doanh`;
        }
      });
      if (selectedId) {
        adminService.getChatConversation(selectedId).then(setConversation).catch(() => undefined);
      }
    }, 7000);

    return () => window.clearInterval(timer);
  }, [items, loadItems, selectedId]);

  useEffect(() => {
    const query = latestCustomerMessage?.body || productSearch;
    if (!query.trim()) return;

    const timer = window.setTimeout(() => {
      adminService.getChatProductSuggestions(query, 6)
        .then((suggestions) => {
          const suggestionIds = new Set(suggestions.map((item) => item.id));
          setAiProducts(products.filter((product) => suggestionIds.has(product.id)));
        })
        .catch(() => setAiProducts([]));
    }, 350);

    return () => window.clearTimeout(timer);
  }, [latestCustomerMessage?.body, productSearch, products]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [conversation?.messages.length]);

  const stats = useMemo(
    () => ({
      unread: items.reduce((total, item) => total + item.unreadCustomerMessages, 0),
      active: items.filter((item) => item.status !== "Closed").length,
      waiting: items.filter((item) => item.status === "Waiting").length,
    }),
    [items]
  );
  const suggestedProducts = useMemo(
    () => aiProducts.length ? aiProducts : getSuggestedProducts(products, latestCustomerMessage?.body || ""),
    [aiProducts, latestCustomerMessage?.body, products]
  );

  const attachFile = async (file: File) => {
    if (!isAllowedChatFile(file)) {
      setError("Chỉ hỗ trợ ảnh WEBP/PNG/JPG/GIF hoặc file PDF, Word, Excel, TXT, CSV, ZIP.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File đính kèm tối đa 10MB.");
      return;
    }

    setUploadingFile(true);
    setError(null);
    try {
      const url = await adminService.upload("chat", file);
      const isImage = isImageChatFile(file);
      setPendingAttachment({
        kind: isImage ? "image" : "file",
        title: file.name,
        subtitle: file.type || "Tệp đính kèm",
        url,
        mimeType: file.type,
        sizeText: formatFileSize(file.size),
      });
      setDraft((current) => current || (isImage ? "Em gửi anh/chị hình ảnh tham khảo." : "Em gửi anh/chị tệp đính kèm."));
    } catch {
      setError("Chưa tải được file đính kèm.");
    } finally {
      setUploadingFile(false);
    }
  };

  const mergeSummary = (nextConversation: AdminChatConversation) => {
    setItems((current) =>
      current.map((item) =>
        item.id === nextConversation.id
          ? {
              ...item,
              ...nextConversation,
            }
          : item
      )
    );
  };

  const sendReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!conversation || (!draft.trim() && !pendingAttachment)) return;

    setSaving(true);
    setError(null);
    try {
      const body = draft.trim() || getAttachmentFallbackBody(pendingAttachment);
      const nextConversation = await adminService.sendChatMessage(
        conversation.id,
        body,
        pendingAttachment
          ? {
              attachmentType: pendingAttachment.kind,
              attachmentJson: JSON.stringify(pendingAttachment),
            }
          : undefined
      );
      setConversation(nextConversation);
      setDraft("");
      setPendingAttachment(null);
      mergeSummary(nextConversation);
    } catch {
      setError("Chưa gửi được phản hồi.");
    } finally {
      setSaving(false);
    }
  };

  const matchedOrders = useMemo(() => {
    const term = orderSearch.trim().toLowerCase();
    if (!term) return orders.slice(0, 8);
    return orders
      .filter((order) =>
        [order.orderCode, order.customerName, order.customerPhone, order.customerEmail]
          .join(" ")
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 8);
  }, [orderSearch, orders]);

  const matchedProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return products.slice(0, 8);
    return products
      .filter((product) =>
        [product.name, product.productCode, product.brand, product.category, product.specs, product.shortDescription, product.description]
          .join(" ")
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 8);
  }, [productSearch, products]);

  const updateConversation = async (payload: {
    status?: string;
    internalNote?: string;
    assignToMe?: boolean;
  }) => {
    if (!conversation) return;

    setSaving(true);
    setError(null);
    try {
      const nextConversation = await adminService.updateChatConversation(conversation.id, payload);
      setConversation(nextConversation);
      setNote(nextConversation.internalNote);
      mergeSummary(nextConversation);
    } catch {
      setError("Chưa lưu được cập nhật chat.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-4">
        <header className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-sm font-black uppercase text-[#4169e1]">Hộp thư kinh doanh</p>
            <h1 className="mt-1 text-2xl font-black text-slate-950">Chat kinh doanh</h1>
            <p className="mt-2 text-sm font-semibold text-slate-500">
              Tiếp nhận lead chat, trả lời khách và lưu ghi chú chăm sóc.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Chưa đọc" value={stats.unread} />
            <Stat label="Đang mở" value={stats.active} />
            <Stat label="Chờ khách" value={stats.waiting} />
          </div>
        </header>

        {error ? <Notice>{error}</Notice> : null}

        <section className="grid h-[calc(100vh-12rem)] min-h-[520px] overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm xl:grid-cols-[330px_minmax(420px,1fr)_320px]">
          <aside className="flex min-h-0 flex-col border-b border-slate-200 xl:border-b-0 xl:border-r">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                loadItems();
              }}
              className="space-y-2 border-b border-slate-200 p-3"
            >
              <div className="flex gap-2">
                <label className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Tên, SĐT, email"
                    className="h-10 w-full rounded-md border border-slate-200 pl-9 pr-3 text-sm font-bold outline-none ring-[#4169e1] focus:ring-2"
                  />
                </label>
                <button
                  type="submit"
                  aria-label="Tải lại"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#111116] text-white"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <select
                value={filterStatus}
                onChange={(event) => setFilterStatus(event.target.value)}
                className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-bold outline-none ring-[#4169e1] focus:ring-2"
              >
                {statuses.map((status) => (
                  <option key={status.value || "all"} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </form>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading ? (
                <p className="p-4 text-sm font-bold text-slate-500">Đang tải chat...</p>
              ) : items.length === 0 ? (
                <p className="p-4 text-sm font-bold text-slate-500">Chưa có hội thoại.</p>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`block w-full border-b border-slate-100 p-3 text-left transition ${
                      selectedId === item.id ? "bg-blue-50" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-black text-slate-950">{item.customerName}</p>
                      {item.unreadCustomerMessages ? (
                        <span className="min-w-6 rounded-full bg-[#d70018] px-2 py-0.5 text-center text-xs font-black text-white">
                          {item.unreadCustomerMessages}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs font-bold text-slate-500">
                      <StatusPill status={item.status} />
                      <span>{formatTime(item.lastMessageAt)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs font-bold text-slate-400">
                      <span>{item.assignedAdminName || "Chưa nhận xử lý"}</span>
                      <span>{item.messageCount} tin</span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-semibold leading-5 text-slate-600">
                      {item.lastMessagePreview}
                    </p>
                  </button>
                ))
              )}
            </div>
          </aside>

          <div className="flex min-h-0 min-w-0 flex-col border-b border-slate-200 xl:border-b-0 xl:border-r">
            {conversation ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-black text-slate-950">{conversation.customerName}</p>
                    <p className="text-xs font-bold text-slate-500">
                      {conversation.assignedAdminName || "Chưa gán tư vấn viên"}
                    </p>
                  </div>
                  <StatusPill status={conversation.status} />
                </div>
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
                  {conversation.messages.map((message, index) => {
                    const fromAdmin = message.senderType === "Admin";
                    const fromBot = message.senderType === "Bot";
                    const showDate = shouldShowAdminDateSeparator(conversation.messages, index);
                    return (
                      <article key={message.id} className={`flex ${fromAdmin ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[82%] rounded-md px-3 py-2 text-sm font-semibold leading-6 shadow-sm ${
                            fromAdmin
                              ? "bg-[#111116] text-white"
                              : fromBot
                                ? "border border-emerald-100 bg-emerald-50 text-slate-800"
                              : "border border-blue-100 bg-white text-slate-800"
                          }`}
                        >
                          {showDate ? <AdminDateSeparator value={message.createdAt} /> : null}
                          <p className={`mb-1 flex items-center gap-1 text-xs font-black ${fromAdmin ? "text-blue-200" : fromBot ? "text-emerald-700" : "text-[#4169e1]"}`}>
                            {fromBot ? <Bot className="h-3.5 w-3.5" /> : null}
                            {message.senderName}
                          </p>
                          <p className="whitespace-pre-wrap break-words">{message.body}</p>
                          {parseChatAttachment(message.attachmentType, message.attachmentJson) ? (
                            <ChatAttachmentCard
                              attachment={parseChatAttachment(message.attachmentType, message.attachmentJson)!}
                              compact
                            />
                          ) : null}
                          <p className={`mt-1 text-[11px] ${fromAdmin ? "text-slate-300" : "text-slate-400"}`}>
                            {formatTime(message.createdAt)}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={sendReply} className="shrink-0 border-t border-slate-200 bg-white p-2.5">
                  <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                    {getCannedRepliesByCategory(latestCustomerMessage?.body || "").map((reply) => (
                      <button
                        key={reply}
                        type="button"
                        onClick={() => setDraft(reply)}
                        className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]"
                      >
                        {reply.length > 34 ? `${reply.slice(0, 34)}...` : reply}
                      </button>
                    ))}
                  </div>
                  <div className="mb-2 grid gap-2 rounded-md border border-slate-200 bg-slate-50 p-2 lg:grid-cols-2">
                    <div className="min-w-0">
                      <label className="mb-1 flex items-center gap-1 text-[11px] font-black uppercase text-slate-500">
                        <PackageSearch className="h-3.5 w-3.5" />
                        Gửi đơn hàng
                      </label>
                      <input
                        value={orderSearch}
                        onChange={(event) => setOrderSearch(event.target.value)}
                        placeholder="Tìm mã đơn, tên, SĐT..."
                        className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs font-bold outline-none ring-[#4169e1] focus:ring-2"
                      />
                      {orderSearch.trim() ? (
                        <div className="mt-1 max-h-28 overflow-y-auto rounded-md border border-slate-200 bg-white">
                          {matchedOrders.length ? matchedOrders.map((order) => (
                            <button
                              key={order.id}
                              type="button"
                              onClick={() => {
                                setPendingAttachment(toOrderAttachment(order));
                                setDraft((current) => current || `Em gửi anh/chị thông tin đơn hàng ${order.orderCode}.`);
                                setOrderSearch("");
                              }}
                              className="block w-full border-b border-slate-100 px-2 py-1.5 text-left text-xs font-bold text-slate-700 hover:bg-blue-50"
                            >
                              {order.orderCode} - {formatMoney(order.totalAmount)}
                            </button>
                          )) : <p className="px-2 py-2 text-xs font-bold text-slate-400">Không tìm thấy đơn.</p>}
                        </div>
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <label className="mb-1 flex items-center gap-1 text-[11px] font-black uppercase text-slate-500">
                        <PackageSearch className="h-3.5 w-3.5" />
                        Gửi sản phẩm
                      </label>
                      <input
                        value={productSearch}
                        onChange={(event) => setProductSearch(event.target.value)}
                        placeholder="Tìm tên, mã, thương hiệu..."
                        className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs font-bold outline-none ring-[#4169e1] focus:ring-2"
                      />
                      {productSearch.trim() ? (
                        <div className="mt-1 max-h-28 overflow-y-auto rounded-md border border-slate-200 bg-white">
                          {matchedProducts.length ? matchedProducts.map((product) => (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => {
                                setPendingAttachment(toProductAttachment(product));
                                setDraft((current) => current || "Em gửi anh/chị sản phẩm phù hợp để tham khảo.");
                                setProductSearch("");
                              }}
                              className="block w-full border-b border-slate-100 px-2 py-1.5 text-left text-xs font-bold text-slate-700 hover:bg-blue-50"
                            >
                              {product.productCode || product.name} - {formatMoney(product.price)}
                            </button>
                          )) : <p className="px-2 py-2 text-xs font-bold text-slate-400">Không tìm thấy sản phẩm.</p>}
                        </div>
                      ) : null}
                    </div>
                    {pendingAttachment ? (
                      <div className="lg:col-span-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-black text-slate-500">Card sẽ gửi kèm tin nhắn</p>
                          <button type="button" onClick={() => setPendingAttachment(null)} className="text-xs font-black text-red-600">
                            Bỏ chọn
                          </button>
                        </div>
                        <ChatAttachmentCard attachment={pendingAttachment} compact />
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-end gap-2">
                    <label className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-[#4169e1]">
                      <Paperclip className="h-5 w-5" />
                      <input
                        type="file"
                        accept=".webp,.png,.jpg,.jpeg,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip,image/webp,image/png,image/jpeg,image/gif,application/pdf"
                        className="hidden"
                        disabled={uploadingFile}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) attachFile(file);
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                    <textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      rows={3}
                      maxLength={2400}
                      placeholder="Trả lời khách hàng..."
                      className="min-h-14 flex-1 resize-none rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold outline-none ring-[#4169e1] focus:ring-2"
                    />
                    <button
                      type="submit"
                      disabled={saving || (!draft.trim() && !pendingAttachment)}
                      aria-label="Gửi phản hồi"
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#4169e1] text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      <SendHorizontal className="h-5 w-5" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <EmptyThread />
            )}
          </div>

          <aside className="min-h-0 overflow-y-auto p-4">
            {conversation ? (
              <div className="space-y-4">
                <section>
                  <p className="text-xs font-black uppercase text-slate-400">Khách tiềm năng</p>
                  <div className="mt-2 space-y-2 text-sm font-bold text-slate-700">
                    <InfoLink icon={<Phone className="h-4 w-4" />} value={conversation.customerPhone} href={`tel:${conversation.customerPhone}`} />
                    <InfoLink icon={<Mail className="h-4 w-4" />} value={conversation.customerEmail} href={`mailto:${conversation.customerEmail}`} />
                    <InfoLine icon={<Clock3 className="h-4 w-4" />} value={formatTime(conversation.lastMessageAt)} />
                  </div>
                </section>
                <section className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-4">
                  <Metric label="Tổng tin" value={conversation.messageCount} />
                  <Metric label="Tin khách" value={conversation.customerMessageCount} />
                  <Metric label="Tin nhân viên" value={conversation.adminMessageCount} />
                  <Metric label="Tin chatbot" value={conversation.botMessageCount} />
                </section>
                <section className="space-y-2 border-t border-slate-200 pt-4 text-sm font-bold text-slate-700">
                  <p className="text-xs font-black uppercase text-slate-400">Dòng thời gian</p>
                  <InfoLine icon={<Clock3 className="h-4 w-4" />} value={`Tạo lúc ${formatTime(conversation.createdAt)}`} />
                  <InfoLine
                    icon={<Clock3 className="h-4 w-4" />}
                    value={`Khách nhắn gần nhất ${formatOptionalTime(conversation.lastCustomerMessageAt)}`}
                  />
                  <InfoLine
                    icon={<Clock3 className="h-4 w-4" />}
                    value={`Nhân viên trả lời gần nhất ${formatOptionalTime(conversation.lastAdminMessageAt)}`}
                  />
                </section>
                <ProductSalesAssistant
                  products={suggestedProducts}
                  catalog={products}
                  customerMessage={latestCustomerMessage?.body || ""}
                  onAttach={(product) => {
                    setPendingAttachment(toProductAttachment(product));
                    setDraft((current) => current || buildProductSalesReply(product, conversation.customerName));
                  }}
                  onInsertReply={(product) => setDraft(buildProductSalesReply(product, conversation.customerName))}
                />
                <section className="space-y-2 border-t border-slate-200 pt-4">
                  <label className="grid gap-1 text-sm font-black text-slate-700">
                    Trạng thái
                    <select
                      value={conversation.status}
                      onChange={(event) => updateConversation({ status: event.target.value })}
                      className="h-10 rounded-md border border-slate-200 px-3 text-sm font-bold outline-none ring-[#4169e1] focus:ring-2"
                    >
                      {statuses.slice(1).map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    onClick={() => updateConversation({ assignToMe: true })}
                    disabled={saving}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-slate-200 text-sm font-black text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed"
                  >
                    <UserRoundCheck className="h-4 w-4" />
                    Nhận xử lý
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <WorkflowButton
                      label="Đang xử lý"
                      onClick={() => updateConversation({ status: "Open" })}
                      disabled={saving || conversation.status === "Open"}
                    />
                    <WorkflowButton
                      label="Chờ khách"
                      onClick={() => updateConversation({ status: "Waiting" })}
                      disabled={saving || conversation.status === "Waiting"}
                    />
                    <WorkflowButton
                      label="Đóng chat"
                      onClick={() => updateConversation({ status: "Closed" })}
                      disabled={saving || conversation.status === "Closed"}
                    />
                    <WorkflowButton
                      label="Mở lại"
                      onClick={() => updateConversation({ status: "Open" })}
                      disabled={saving || conversation.status !== "Closed"}
                    />
                  </div>
                </section>
                <section className="space-y-2 border-t border-slate-200 pt-4">
                  <label className="grid gap-1 text-sm font-black text-slate-700">
                    Ghi chú nội bộ
                    <textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={7}
                      placeholder="Nhu cầu, báo giá, lịch gọi lại..."
                      className="resize-none rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold outline-none ring-[#4169e1] focus:ring-2"
                    />
                  </label>
                  <button
                    onClick={() => updateConversation({ internalNote: note })}
                    disabled={saving || note === conversation.internalNote}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#111116] text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    <CheckCheck className="h-4 w-4" />
                    Lưu ghi chú
                  </button>
                </section>
              </div>
            ) : (
              <p className="text-sm font-bold text-slate-500">Thông tin khách tiềm năng sẽ hiện ở đây.</p>
            )}
          </aside>
        </section>
      </div>
    </AdminLayoutComponent>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-20 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
      <p className="text-xl font-black text-slate-950">{value}</p>
      <p className="text-xs font-bold text-slate-500">{label}</p>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const style =
    status === "Closed"
      ? "bg-slate-100 text-slate-600"
      : status === "Waiting"
        ? "bg-amber-100 text-amber-700"
        : status === "New"
          ? "bg-red-100 text-red-700"
          : "bg-emerald-100 text-emerald-700";

  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${style}`}>
      {statuses.find((item) => item.value === status)?.label ?? status}
    </span>
  );
}

function InfoLine({ icon, value }: { icon: ReactNode; value: string }) {
  return (
    <p className="flex min-w-0 items-start gap-2">
      <span className="mt-0.5 shrink-0 text-[#4169e1]">{icon}</span>
      <span className="break-all">{value}</span>
    </p>
  );
}

function InfoLink({ icon, value, href }: { icon: ReactNode; value: string; href: string }) {
  return (
    <a className="flex min-w-0 items-start gap-2 transition hover:text-[#4169e1]" href={href}>
      <span className="mt-0.5 shrink-0 text-[#4169e1]">{icon}</span>
      <span className="break-all">{value}</span>
    </a>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-2 py-2">
      <p className="text-lg font-black text-slate-950">{value}</p>
      <p className="text-xs font-bold text-slate-500">{label}</p>
    </div>
  );
}

function ProductSalesAssistant({
  products,
  catalog,
  customerMessage,
  onAttach,
  onInsertReply,
}: {
  products: AdminProduct[];
  catalog: AdminProduct[];
  customerMessage: string;
  onAttach: (product: AdminProduct) => void;
  onInsertReply: (product: AdminProduct) => void;
}) {
  return (
    <section className="space-y-2 border-t border-slate-200 pt-4">
      <div>
        <p className="text-xs font-black uppercase text-slate-400">Trợ lý tư vấn sản phẩm</p>
        <p className="mt-1 line-clamp-2 text-xs font-semibold leading-5 text-slate-500">
          {customerMessage || "Gợi ý nhanh mặt hàng còn bán để nhân viên chèn tư vấn và gửi card sản phẩm."}
        </p>
      </div>
      <div className="space-y-2">
        {products.length ? (
          products.slice(0, 4).map((product) => (
            <article key={product.id} className="rounded-md border border-slate-200 bg-slate-50 p-2">
              <div className="flex gap-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
                  {product.image || product.thumbnail ? (
                    <img src={product.image || product.thumbnail} alt="" className="h-full w-full object-contain p-1" />
                  ) : (
                    <PackageSearch className="h-5 w-5 text-slate-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-black leading-4 text-slate-900">{product.name}</p>
                  <p className="mt-0.5 text-xs font-bold text-[#d70018]">{formatMoney(product.price)}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-slate-500">
                    {[product.brand, product.productCode, getStockText(product)].filter(Boolean).join(" - ")}
                  </p>
                </div>
              </div>
              {product.stock <= 0 ? (
                <SimilarProductsStrip
                  products={getSimilarInStockProducts(product, catalog)}
                  onAttach={onAttach}
                  onInsertReply={onInsertReply}
                />
              ) : null}
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onInsertReply(product)}
                  className="h-7 flex-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-black text-slate-700 hover:border-blue-200 hover:text-[#4169e1]"
                >
                  Chèn tư vấn
                </button>
                <button
                  type="button"
                  onClick={() => onAttach(product)}
                  className="h-7 flex-1 rounded-md bg-[#4169e1] px-2 text-[11px] font-black text-white"
                >
                  Gửi sản phẩm
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-500">
            Chưa có sản phẩm phù hợp. Hãy kiểm tra lại danh mục hoặc nhập từ khóa ở ô gửi sản phẩm.
          </p>
        )}
      </div>
    </section>
  );
}

function SimilarProductsStrip({
  products,
  onAttach,
  onInsertReply,
}: {
  products: AdminProduct[];
  onAttach: (product: AdminProduct) => void;
  onInsertReply: (product: AdminProduct) => void;
}) {
  return (
    <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 p-2">
      <p className="text-[11px] font-black uppercase text-amber-700">Hết hàng - mẫu tương tự còn hàng</p>
      {products.length ? (
        <div className="mt-1 space-y-1">
          {products.slice(0, 2).map((product) => (
            <div key={product.id} className="rounded-md border border-amber-100 bg-white p-1.5">
              <p className="line-clamp-1 text-[11px] font-black text-slate-800">{product.name}</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#d70018]">{formatMoney(product.price)}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onInsertReply(product)}
                    className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-black text-slate-600 hover:text-[#4169e1]"
                  >
                    Tư vấn
                  </button>
                  <button
                    type="button"
                    onClick={() => onAttach(product)}
                    className="rounded bg-[#4169e1] px-1.5 py-0.5 text-[10px] font-black text-white"
                  >
                    Gửi
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-1 text-[11px] font-semibold text-amber-700">Chưa tìm thấy mẫu thay thế cùng nhóm.</p>
      )}
    </div>
  );
}

function WorkflowButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-black text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {label}
    </button>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
      {children}
    </div>
  );
}

function EmptyThread() {
  return (
    <div className="flex flex-1 items-center justify-center p-6 text-center">
      <div>
        <MessageSquareMore className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-bold text-slate-500">Chọn một hội thoại để xử lý.</p>
      </div>
    </div>
  );
}

function AdminDateSeparator({ value }: { value: string }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="h-px flex-1 bg-slate-200/70" />
      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-slate-500 shadow-sm">
        {new Intl.DateTimeFormat("vi-VN", {
          weekday: "short",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: adminChatTimeZone,
        }).format(parseAdminChatDate(value))}
      </span>
      <span className="h-px flex-1 bg-slate-200/70" />
    </div>
  );
}

function shouldShowAdminDateSeparator(messages: AdminChatConversation["messages"], index: number) {
  if (index === 0) return true;
  const current = getAdminChatDateKey(messages[index].createdAt);
  const previous = getAdminChatDateKey(messages[index - 1].createdAt);
  return current !== previous;
}

function formatMoney(value: number) {
  return `${value.toLocaleString("vi-VN")}đ`;
}

function toOrderAttachment(order: AdminOrder): ChatAttachment {
  const firstItem = order.items?.[0];
  const itemCount = order.items?.length || 0;

  return {
    kind: "order",
    orderCode: order.orderCode,
    title: `Đơn hàng ${order.orderCode}`,
    subtitle: itemCount > 1 ? `${itemCount} sản phẩm - ${firstItem?.productName || ""}` : firstItem?.productName || "Thông tin đơn hàng",
    image: firstItem?.productThumbnail || "",
    priceText: formatMoney(order.totalAmount),
    status: String(order.status),
    href: `/orders?code=${encodeURIComponent(order.orderCode)}`,
  };
}

function toProductAttachment(product: AdminProduct): ChatAttachment {
  const minPrice = product.price;
  const maxPrice = product.originalPrice && product.originalPrice > product.price ? product.originalPrice : product.price;

  return {
    kind: "product",
    productId: product.id,
    productVariantId: null,
    title: product.name,
    subtitle: [product.brand, product.productCode].filter(Boolean).join(" - "),
    image: product.image || product.thumbnail,
    priceText: minPrice === maxPrice ? formatMoney(minPrice) : `${formatMoney(minPrice)} - ${formatMoney(maxPrice)}`,
    href: product.slug ? `/san-pham/${product.slug}` : `/products/${product.id}`,
    productCode: product.productCode,
    brand: product.brand,
    category: product.category,
    stockText: getStockText(product),
    specs: product.specs,
    description: product.shortDescription || product.description,
    bullets: buildProductBullets(product),
  };
}

function getAttachmentFallbackBody(attachment: ChatAttachment | null) {
  if (!attachment) return "";
  if (attachment.kind === "order") return `Em gửi anh/chị thông tin đơn hàng ${attachment.orderCode}.`;
  if (attachment.kind === "file" || attachment.kind === "image") return `Em gửi anh/chị file đính kèm: ${attachment.title}.`;
  return `Em gửi anh/chị thông tin sản phẩm ${attachment.title}.`;
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function isAllowedChatFile(file: File) {
  const extension = file.name.toLowerCase().split(".").pop() || "";
  return ["webp", "png", "jpg", "jpeg", "gif", "pdf", "doc", "docx", "xls", "xlsx", "txt", "csv", "zip"].includes(extension);
}

function isImageChatFile(file: File) {
  const extension = file.name.toLowerCase().split(".").pop() || "";
  return file.type.startsWith("image/") || ["webp", "png", "jpg", "jpeg", "gif"].includes(extension);
}

function getCannedRepliesByCategory(message: string) {
  const normalized = normalizeProductText(message);
  const categoryReplies = [
    {
      match: ["bao hanh", "doi tra", "loi", "hong"],
      replies: [
        "Dạ anh/chị gửi giúp em mã đơn hàng, ảnh/video tình trạng sản phẩm và số điện thoại mua hàng để em kiểm tra bảo hành.",
        "Với trường hợp lỗi kỹ thuật, em sẽ ghi nhận hiện trạng và chuyển bộ phận bảo hành phản hồi hướng xử lý sớm nhất.",
      ],
    },
    {
      match: ["giao hang", "ship", "van chuyen", "bao lau"],
      replies: [
        "Dạ giao hàng tiêu chuẩn dự kiến 5 - 7 ngày, GIAO NHANH dự kiến 3 - 5 ngày tùy khu vực và tồn kho.",
        "Anh/chị cho em xin tỉnh/thành nhận hàng để em kiểm tra phương án vận chuyển phù hợp.",
      ],
    },
    {
      match: ["bao gia", "mua si", "so luong", "combo"],
      replies: [
        "Dạ anh/chị cho em xin số lượng dự kiến và mã sản phẩm quan tâm, em sẽ kiểm tra giá tốt/combo phù hợp.",
        "Nếu mua số lượng, bên em có thể hỗ trợ báo giá riêng theo tồn kho và thời điểm đặt hàng.",
      ],
    },
  ];
  const matched = categoryReplies.find((item) => item.match.some((keyword) => normalized.includes(keyword)));
  return matched ? [...matched.replies, ...cannedReplies] : cannedReplies;
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: adminChatTimeZone,
  }).format(parseAdminChatDate(value));
}

function formatOptionalTime(value?: string | null) {
  return value ? formatTime(value) : "chưa có";
}

function parseAdminChatDate(value: string) {
  const trimmed = value.trim();
  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  return new Date(hasTimeZone ? trimmed : `${trimmed}Z`);
}

function getAdminChatDateKey(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: adminChatTimeZone,
  }).format(parseAdminChatDate(value));
}

function getSuggestedProducts(products: AdminProduct[], customerMessage: string) {
  const tokens = tokenizeProductText(customerMessage);
  const ranked = products
    .map((product) => ({ product, score: scoreProduct(product, tokens) }))
    .filter((item) => item.score > 0 || !tokens.length)
    .sort((a, b) => b.score - a.score || Number(b.product.stock > 0) - Number(a.product.stock > 0) || (b.product.soldCount || 0) - (a.product.soldCount || 0))
    .map((item) => item.product);

  return ranked.slice(0, 6);
}

function getSimilarInStockProducts(source: AdminProduct, products: AdminProduct[]) {
  return products
    .filter((product) => product.id !== source.id && product.stock > 0)
    .map((product) => ({ product, score: scoreSimilarProduct(source, product) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || Math.abs(a.product.price - source.price) - Math.abs(b.product.price - source.price))
    .map((item) => item.product)
    .slice(0, 3);
}

function scoreSimilarProduct(source: AdminProduct, candidate: AdminProduct) {
  let score = 0;
  if (source.categoryId && candidate.categoryId === source.categoryId) score += 14;
  if (source.categorySlug && candidate.categorySlug === source.categorySlug) score += 12;
  if (source.category && candidate.category === source.category) score += 10;
  if (source.brandId && candidate.brandId === source.brandId) score += 5;
  if (source.brand && candidate.brand === source.brand) score += 4;

  const sourceTokens = new Set(tokenizeProductText(`${source.name} ${source.specs || ""} ${source.shortDescription || ""}`));
  const candidateTokens = tokenizeProductText(`${candidate.name} ${candidate.specs || ""} ${candidate.shortDescription || ""}`);
  candidateTokens.forEach((token) => {
    if (sourceTokens.has(token)) score += 1;
  });

  const priceGap = source.price ? Math.abs(candidate.price - source.price) / source.price : 0;
  if (priceGap <= 0.15) score += 4;
  else if (priceGap <= 0.3) score += 2;

  return score;
}

function scoreProduct(product: AdminProduct, tokens: string[]) {
  const haystack = normalizeProductText([
    product.name,
    product.productCode,
    product.brand,
    product.category,
    product.categorySlug,
    product.specs,
    product.shortDescription,
    product.description,
    ...(product.specifications || []).flatMap((item) => [item.groupName, item.name, item.value]),
  ].join(" "));
  const baseScore = tokens.reduce((score, token) => score + (haystack.includes(token) ? token.length : 0), 0);
  const stockScore = product.stock > 0 ? 4 : -3;
  const saleScore = product.isSale || product.discountPercent > 0 ? 2 : 0;
  const popularityScore = Math.min(Math.floor((product.soldCount || 0) / 50), 6);
  return baseScore + stockScore + saleScore + popularityScore;
}

function tokenizeProductText(value: string) {
  return normalizeProductText(value)
    .split(" ")
    .map((item) => item.trim())
    .filter((item) => item.length >= 2 && !["cho", "can", "cần", "hoi", "hỏi", "tu", "tư", "van", "vấn", "gia", "giá", "hang", "hàng"].includes(item))
    .slice(0, 12);
}

function normalizeProductText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getStockText(product: AdminProduct) {
  if (product.stock > 10) return `Còn ${product.stock} sản phẩm`;
  if (product.stock > 0) return `Còn ít: ${product.stock} sản phẩm`;
  return "Nhận đặt trước";
}

function buildProductBullets(product: AdminProduct) {
  const specs = (product.specifications || []).slice(0, 3).map((item) => `${item.name}: ${item.value}`);
  const options = (product.options || [])
    .slice(0, 2)
    .map((option) => `${option.displayName || option.name}: ${option.values.map((item) => item.displayValue || item.value).slice(0, 4).join(", ")}`);
  const quickSpecs = product.specs
    ? product.specs.split("|").map((item) => item.trim()).filter(Boolean).slice(0, 2)
    : [];

  return [...specs, ...options, ...quickSpecs].filter(Boolean).slice(0, 4);
}

function buildProductSalesReply(product: AdminProduct, customerName?: string) {
  const greeting = customerName ? `Dạ ${customerName},` : "Dạ anh/chị,";
  const stockText = product.stock > 0 ? `hiện bên em còn ${product.stock} sản phẩm` : "mẫu này hiện bên em đang hết hàng, em có thể gửi mẫu tương tự còn hàng để anh/chị nhận sớm hơn";
  const bullets = buildProductBullets(product);
  const detailLines = bullets.length
    ? bullets.map((item) => `- ${item}`).join("\n")
    : `- Nhóm hàng: ${product.category || "phụ kiện công nghệ"}\n- Thương hiệu: ${product.brand || "đang cập nhật"}`;

  return `${greeting} em gợi ý mẫu ${product.name}.\n\nGiá tham khảo: ${formatMoney(product.price)}${product.originalPrice && product.originalPrice > product.price ? ` (giá niêm yết ${formatMoney(product.originalPrice)})` : ""}.\nTình trạng: ${stockText}.\n\nĐiểm phù hợp:\n${detailLines}\n\nNếu anh/chị cho em biết thiết bị đang dùng hoặc số lượng cần mua, em sẽ kiểm tra tương thích và báo phương án tốt nhất.`;
}
