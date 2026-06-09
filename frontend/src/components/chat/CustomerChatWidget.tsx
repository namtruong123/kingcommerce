"use client";

import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  ClipboardCopy,
  History,
  MessageCircle,
  Minimize2,
  PackageSearch,
  Plus,
  ReceiptText,
  Paperclip,
  RefreshCw,
  SendHorizontal,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { ChatAttachment, ChatAttachmentCard, parseChatAttachment } from "@/components/chat/ChatAttachmentCard";
import { orderService } from "@/services/order.service";
import {
  CreateCustomerChatPayload,
  CustomerChatConversation,
  supportChatService,
} from "@/services/support-chat.service";
import { productService, type Product } from "@/services/product.service";

const storageKey = "kingcommerce-support-chat";
const recentSessionsKey = "kingcommerce-support-chat-sessions";
const productContextKey = "kingcommerce-support-chat-product";
const chatRetentionMs = 14 * 24 * 60 * 60 * 1000;
const chatTimeZone = "Asia/Bangkok";

type SavedChatSession = {
  id: string;
  accessToken: string;
  customerName: string;
  lastMessageAt: string;
  status: string;
};

const emptyForm: CreateCustomerChatPayload = {
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  message: "",
};

const quickQuestions = [
  "Kiểm tra đơn hàng",
  "Hỏi về giao hàng",
  "Tư vấn sản phẩm",
  "Gặp nhân viên",
];

type ChatEntryMode = "staff" | "ai";

const aiPromptSuggestions = [
  "tôi cần hub kết nối usb-a, hdmi, và cổng lan",
  "tôi cần bàn phím không dây dùng văn phòng",
  "tôi cần chuột bluetooth nhỏ gọn",
  "tôi cần cáp HDMI dài 2m",
];

export function CustomerChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState<CustomerChatConversation | null>(null);
  const [recentSessions, setRecentSessions] = useState<SavedChatSession[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [entryMode, setEntryMode] = useState<ChatEntryMode>("staff");
  const [draft, setDraft] = useState("");
  const [aiPrompt, setAiPrompt] = useState("tôi cần hub kết nối usb-a, hdmi, và cổng lan");
  const [aiSuggestions, setAiSuggestions] = useState<ChatAttachment[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [orderCode, setOrderCode] = useState("");
  const [currentProduct, setCurrentProduct] = useState<ChatAttachment | null>(null);
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachment | null>(null);
  const [ratingComment, setRatingComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const hidden = pathname.startsWith("/admin") || pathname.startsWith("/login");
  const session = useMemo(
    () => (conversation ? { id: conversation.id, accessToken: conversation.accessToken } : null),
    [conversation],
  );
  const activeSupporter = useMemo(() => {
    const adminMessages =
      conversation?.messages.filter((message) => message.senderType === "Admin" && message.senderName.trim()) ?? [];

    return adminMessages[adminMessages.length - 1]?.senderName ?? null;
  }, [conversation]);
  const aiNeedSummary = useMemo(() => getAiNeedSummary(aiPrompt, aiSuggestions.length), [aiPrompt, aiSuggestions.length]);

  useEffect(() => {
    if (hidden) return;

    const sessions = loadSavedSessions();
    setRecentSessions(sessions);

    const rawSession = window.localStorage.getItem(storageKey);
    if (!rawSession) return;

    try {
      const saved = JSON.parse(rawSession) as { id?: string; accessToken?: string };
      if (!saved.id || !saved.accessToken) return;

      supportChatService
        .getConversation(saved.id, saved.accessToken)
        .then(setConversation)
        .catch(() => window.localStorage.removeItem(storageKey));
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, [hidden]);

  useEffect(() => {
    if (!open || !session) return;

    const timer = window.setInterval(() => {
      supportChatService
        .getConversation(session.id, session.accessToken)
        .then(setConversation)
        .catch(() => undefined);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [open, session]);

  useEffect(() => {
    if (!conversation) return;
    const savedSession = toSavedSession(conversation);
    window.localStorage.setItem(storageKey, JSON.stringify({ id: conversation.id, accessToken: conversation.accessToken }));
    setRecentSessions((current) => saveSessionList([savedSession, ...current]));
  }, [conversation]);

  useEffect(() => {
    const handleProductContext = (event: Event) => {
      const product = (event as CustomEvent<ChatAttachment>).detail;
      if (product?.kind === "product" && product.title) setCurrentProduct(product);
    };

    window.addEventListener("kingcommerce:chat-product", handleProductContext);
    return () => window.removeEventListener("kingcommerce:chat-product", handleProductContext);
  }, []);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener("kingcommerce:open-support-chat", openChat);
    return () => window.removeEventListener("kingcommerce:open-support-chat", openChat);
  }, []);

  useEffect(() => {
    if (hidden) return;

    if (!pathname.startsWith("/products/") && !pathname.startsWith("/san-pham/")) {
      setCurrentProduct(null);
      return;
    }

    try {
      const product = JSON.parse(window.sessionStorage.getItem(productContextKey) || "null") as ChatAttachment | null;
      if (product?.kind === "product" && product.title) setCurrentProduct(product);
    } catch {
      window.sessionStorage.removeItem(productContextKey);
    }
  }, [hidden, pathname]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [conversation?.messages.length, open]);

  if (hidden) return null;

  const startConversation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const nextConversation = await supportChatService.createConversation(
        currentProduct
          ? {
              ...form,
              attachmentType: "product",
              attachmentJson: JSON.stringify(currentProduct),
            }
          : form,
      );
      setConversation(nextConversation);
      setRecentSessions((current) => saveSessionList([toSavedSession(nextConversation), ...current]));
      setForm(emptyForm);
    } catch {
      setError("Không thể bắt đầu chat. Kiểm tra thông tin và thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const startNewConversation = () => {
    setForm((current) => ({
      ...current,
      customerName: conversation?.customerName || current.customerName,
    }));
    setConversation(null);
    setDraft("");
    setOrderCode("");
    setError(null);
    window.localStorage.removeItem(storageKey);
  };

  const runAiProductSuggestion = async () => {
    const prompt = aiPrompt.trim();
    if (!prompt) return;

    setAiLoading(true);
    setError(null);
    try {
      const products = await fetchAiCandidateProducts(prompt);
      const rankedProducts = rankProductsForPrompt(products, prompt).slice(0, 4);
      setAiSuggestions(rankedProducts.map(productToChatAttachment));
      if (!rankedProducts.length) {
        setError("AI chưa tìm thấy sản phẩm phù hợp. Anh/chị có thể đổi từ khóa hoặc chuyển sang chat với nhân viên.");
      }
    } catch {
      setError("Chưa lấy được gợi ý AI. Anh/chị có thể chuyển sang chat với nhân viên để được tư vấn.");
    } finally {
      setAiLoading(false);
    }
  };

  const openSavedConversation = async (saved: SavedChatSession) => {
    setBusy(true);
    setError(null);
    try {
      const nextConversation = await supportChatService.getConversation(saved.id, saved.accessToken);
      setConversation(nextConversation);
    } catch {
      setRecentSessions((current) => saveSessionList(current.filter((item) => item.id !== saved.id)));
      setError("Phiên chat này đã hết hạn hoặc không còn tồn tại.");
    } finally {
      setBusy(false);
    }
  };

  const refreshConversation = async () => {
    if (!conversation) return;
    setBusy(true);
    setError(null);
    try {
      const nextConversation = await supportChatService.getConversation(conversation.id, conversation.accessToken);
      setConversation(nextConversation);
    } catch {
      setError("Không thể làm mới hội thoại. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const copyTranscript = async () => {
    if (!conversation) return;
    const transcript = conversation.messages
      .map((message) => `[${formatTime(message.createdAt)}] ${message.senderName || message.senderType}: ${message.body}`)
      .join("\n");

    try {
      await navigator.clipboard.writeText(transcript);
      setError("Đã sao chép nội dung chat.");
    } catch {
      setError("Chưa sao chép được nội dung chat.");
    }
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!conversation || (!draft.trim() && !pendingAttachment)) return;

    setBusy(true);
    setError(null);
    try {
      const nextConversation = await supportChatService.sendMessage(
        conversation.id,
        conversation.accessToken,
        draft.trim() || getAttachmentFallbackBody(pendingAttachment),
        pendingAttachment
          ? {
              attachmentType: pendingAttachment.kind,
              attachmentJson: JSON.stringify(pendingAttachment),
            }
          : undefined,
      );
      setConversation(nextConversation);
      setDraft("");
      setPendingAttachment(null);
    } catch {
      setError("Tin nhắn chưa gửi được. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const attachLocalFile = async (file: File) => {
    if (!isAllowedChatFile(file)) {
      setError("Chỉ hỗ trợ ảnh WEBP/PNG/JPG/GIF hoặc file PDF, Word, Excel, TXT, CSV, ZIP.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("File đính kèm tối đa 2MB.");
      return;
    }

    const url = await readFileAsDataUrl(file);
    const isImage = isImageChatFile(file);
    setPendingAttachment({
      kind: isImage ? "image" : "file",
      title: file.name,
      subtitle: file.type || "Tệp đính kèm",
      url,
      mimeType: file.type,
      sizeText: formatFileSize(file.size),
    });
  };

  const rateChat = async (rating: number) => {
    if (!conversation) return;
    setBusy(true);
    setError(null);
    try {
      const nextConversation = await supportChatService.rateConversation(conversation.id, conversation.accessToken, rating, ratingComment);
      setConversation(nextConversation);
      setError("Cảm ơn anh/chị đã đánh giá chất lượng hỗ trợ.");
    } catch {
      setError("Chưa gửi được đánh giá chat.");
    } finally {
      setBusy(false);
    }
  };

  const sendOrderToChat = async () => {
    if (!conversation || !orderCode.trim()) return;

    setBusy(true);
    setError(null);
    try {
      const order = await orderService.getOrderByCode(orderCode.trim());
      const firstItem = order.items?.[0];
      const itemCount = order.items?.length || 0;
      const attachment: ChatAttachment = {
        kind: "order",
        orderCode: order.orderCode,
        title: `Đơn hàng ${order.orderCode}`,
        subtitle: itemCount > 1 ? `${itemCount} sản phẩm - ${firstItem?.productName || ""}` : firstItem?.productName || "Đơn hàng đã mua",
        image: firstItem?.productThumbnail || "",
        priceText: formatCurrency(order.totalAmount),
        status: String(order.status),
        href: `/orders?code=${encodeURIComponent(order.orderCode)}`,
      };
      const nextConversation = await supportChatService.sendMessage(
        conversation.id,
        conversation.accessToken,
        `Nhờ nhân viên kiểm tra giúp đơn hàng ${order.orderCode}.`,
        {
          attachmentType: "order",
          attachmentJson: JSON.stringify(attachment),
        },
      );
      setConversation(nextConversation);
      setOrderCode("");
    } catch {
      setError("Không tìm thấy đơn hàng hoặc chưa gửi được đơn hàng vào chat.");
    } finally {
      setBusy(false);
    }
  };

  const sendProductToChat = async () => {
    if (!conversation || !currentProduct) return;

    setBusy(true);
    setError(null);
    try {
      const nextConversation = await supportChatService.sendMessage(
        conversation.id,
        conversation.accessToken,
        `Nhờ nhân viên tư vấn giúp sản phẩm ${currentProduct.title}.`,
        {
          attachmentType: "product",
          attachmentJson: JSON.stringify(currentProduct),
        },
      );
      setConversation(nextConversation);
    } catch {
      setError("Chưa gửi được sản phẩm vào chat. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const submitOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const clearRecentSessions = () => {
    window.localStorage.removeItem(recentSessionsKey);
    setRecentSessions([]);
  };

  return (
    <div className="fixed bottom-[154px] right-3 z-[70] md:bottom-5 md:right-5">
      {open ? (
        <section className="flex h-[min(610px,calc(100vh-7rem))] w-[min(360px,calc(100vw-1rem))] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl md:h-[min(610px,calc(100vh-2rem))] md:w-[min(360px,calc(100vw-2rem))]">
          <header className="flex h-14 shrink-0 items-center justify-between bg-[#111116] px-3 text-white">
            <div className="min-w-0">
              <p className="flex items-center gap-2 truncate text-sm font-semibold">
                {activeSupporter ? <UserRound className="h-4 w-4 shrink-0" /> : <Bot className="h-4 w-4 shrink-0" />}
                {activeSupporter || "Chatbot hỗ trợ"}
              </p>
              <p className="truncate text-[11px] font-medium text-slate-300">
                {activeSupporter
                  ? "Nhân viên đang hỗ trợ hội thoại này"
                  : conversation
                    ? `Phiên ${statusLabel(conversation.status)}`
                    : "Hỗ trợ nhanh và chuyển nhân viên khi cần"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {conversation ? (
                <>
                  <IconButton label="Làm mới chat" onClick={refreshConversation} disabled={busy}>
                    <RefreshCw className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton label="Sao chép nội dung chat" onClick={copyTranscript}>
                    <ClipboardCopy className="h-3.5 w-3.5" />
                  </IconButton>
                </>
              ) : null}
              <IconButton label="Tạo chat mới" onClick={startNewConversation}>
                <Plus className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton label="Thu gọn chat" onClick={() => setOpen(false)}>
                <Minimize2 className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton label="Đóng chat" onClick={() => setOpen(false)}>
                <X className="h-3.5 w-3.5" />
              </IconButton>
            </div>
          </header>

          {conversation ? (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto bg-slate-50 px-3 py-3">
                <ChatHistoryStrip sessions={recentSessions} activeId={conversation.id} onOpen={openSavedConversation} onClear={clearRecentSessions} />
                <div className="rounded-lg border border-blue-100 bg-white px-2.5 py-2 text-[11px] font-semibold leading-5 text-slate-600">
                  {activeSupporter ? (
                    <p>
                      Hội thoại đã bàn giao cho <span className="text-slate-950">{activeSupporter}</span>.
                    </p>
                  ) : conversation.status === "New" || conversation.status === "Open" ? (
                    <p>Chatbot đã chuyển yêu cầu sang nhân viên kinh doanh. Anh/chị có thể gửi thêm thông tin tại đây.</p>
                  ) : (
                    <p>Chatbot đang hỗ trợ nhanh. Chọn “Gặp nhân viên” nếu cần tư vấn trực tiếp.</p>
                  )}
                </div>

                {conversation.messages.map((message, index) => {
                  const fromCustomer = message.senderType === "Customer";
                  const fromBot = message.senderType === "Bot";
                  const attachment = parseChatAttachment(message.attachmentType, message.attachmentJson);
                  const showDate = shouldShowDateSeparator(conversation.messages, index);

                  return (
                    <article key={message.id} className={`flex ${fromCustomer ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[84%] rounded-xl px-3 py-2 text-[13px] font-medium leading-5 shadow-sm ${
                          fromCustomer ? "bg-[#4169e1] text-white" : "border border-slate-200 bg-white text-slate-800"
                        }`}
                      >
                        {showDate ? <DateSeparator value={message.createdAt} /> : null}
                        {!fromCustomer ? (
                          <p className="mb-1 text-[11px] font-semibold text-emerald-700">
                            {message.senderName || (fromBot ? "Chatbot hỗ trợ" : "Tư vấn viên")}
                          </p>
                        ) : null}
                        <p className="whitespace-pre-wrap break-words">{message.body}</p>
                        {attachment ? <ChatAttachmentCard attachment={attachment} compact /> : null}
                        <p className={`mt-1 text-[11px] ${fromCustomer ? "text-blue-100" : "text-slate-400"}`}>
                          {formatTime(message.createdAt)}
                        </p>
                      </div>
                    </article>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={sendMessage} className="max-h-[min(440px,calc(100vh-7rem))] shrink-0 overflow-y-auto overscroll-contain border-t border-slate-200 bg-white p-2.5">
                {error ? <p className="mb-2 text-xs font-semibold text-red-600">{error}</p> : null}
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {quickQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => setDraft(question)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]"
                    >
                      {question}
                    </button>
                  ))}
                </div>
                <div className="mb-2 flex gap-2">
                  <input
                    value={orderCode}
                    onChange={(event) => setOrderCode(event.target.value)}
                    placeholder="Nhập mã đơn để gửi nhân viên kiểm tra"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-medium outline-none ring-[#4169e1] focus:ring-2"
                  />
                  <button
                    type="button"
                    onClick={sendOrderToChat}
                    disabled={busy || !orderCode.trim()}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-blue-100 bg-blue-50 px-2 text-[11px] font-semibold text-[#4169e1] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ReceiptText className="h-3.5 w-3.5" />
                    Gửi đơn
                  </button>
                </div>
                {currentProduct ? (
                  <div className="mb-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-slate-600">Sản phẩm đang xem</p>
                      <button
                        type="button"
                        onClick={() => setCurrentProduct(null)}
                        className="ml-auto rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-400 hover:bg-white hover:text-[#d70018]"
                      >
                        Bỏ
                      </button>
                      <button
                        type="button"
                        onClick={sendProductToChat}
                        disabled={busy}
                        className="rounded-lg bg-[#4169e1] px-2 py-1 text-[11px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        Gửi
                      </button>
                    </div>
                    <ChatAttachmentCard attachment={currentProduct} compact />
                  </div>
                ) : null}
                {conversation.status === "Closed" && !conversation.rating ? (
                  <div className="mb-2 rounded-lg border border-amber-100 bg-amber-50 p-2">
                    <p className="text-[11px] font-semibold text-amber-800">Anh/chị đánh giá chất lượng tư vấn?</p>
                    <textarea
                      value={ratingComment}
                      onChange={(event) => setRatingComment(event.target.value)}
                      rows={2}
                      placeholder="Góp ý thêm nếu có..."
                      className="mt-2 w-full resize-none rounded-lg border border-amber-200 px-2 py-1 text-xs outline-none"
                    />
                    <div className="mt-2 flex gap-1">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button key={rating} type="button" onClick={() => rateChat(rating)} className="rounded bg-white px-2 py-1 text-xs font-bold text-amber-700">
                          {rating} sao
                        </button>
                      ))}
                    </div>
                  </div>
                ) : conversation.rating ? (
                  <p className="mb-2 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                    Đã đánh giá {conversation.rating}/5 sao. Cảm ơn anh/chị.
                  </p>
                ) : null}
                {pendingAttachment ? (
                  <div className="mb-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500">File sẽ gửi kèm</span>
                      <button type="button" onClick={() => setPendingAttachment(null)} className="text-[11px] font-semibold text-[#d70018]">Bỏ</button>
                    </div>
                    <ChatAttachmentCard attachment={pendingAttachment} compact />
                  </div>
                ) : null}
                <div className="flex items-end gap-2">
                  <label className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600">
                    <Paperclip className="h-4 w-4" />
                    <input
                      type="file"
                      accept=".webp,.png,.jpg,.jpeg,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip,image/webp,image/png,image/jpeg,image/gif,application/pdf"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) attachLocalFile(file);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={submitOnEnter}
                    rows={2}
                    maxLength={2400}
                    placeholder="Nhập tin nhắn..."
                    className="min-h-11 flex-1 resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                  />
                  <button
                    type="submit"
                    disabled={busy || (!draft.trim() && !pendingAttachment)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#111116] text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                    aria-label="Gửi tin nhắn"
                  >
                    <SendHorizontal className="h-5 w-5" />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <form onSubmit={startConversation} className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
              <ChatHistoryStrip sessions={recentSessions} activeId={null} onOpen={openSavedConversation} onClear={clearRecentSessions} />
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button type="button" onClick={() => setEntryMode("staff")} className={`flex h-9 items-center justify-center gap-1 rounded-md text-xs font-black transition ${entryMode === "staff" ? "bg-white text-[#4169e1] shadow-sm" : "text-slate-600 hover:bg-white"}`}>
                  <UserRound className="h-3.5 w-3.5" />
                  Nhân viên
                </button>
                <button type="button" onClick={() => setEntryMode("ai")} className={`flex h-9 items-center justify-center gap-1 rounded-md text-xs font-black transition ${entryMode === "ai" ? "bg-white text-[#4169e1] shadow-sm" : "text-slate-600 hover:bg-white"}`}>
                  <Sparkles className="h-3.5 w-3.5" />
                  Thử AI
                </button>
              </div>
              {entryMode === "ai" ? (
                <>
                  <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3 shadow-sm">
                    <div className="flex items-start gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[#4169e1] shadow-sm">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-950">Trợ lý chọn sản phẩm</p>
                        <p className="mt-1 text-xs font-semibold leading-5 text-slate-600">Nhập nhu cầu, AI sẽ lọc sản phẩm phù hợp. Khi cần báo giá hoặc kiểm tra tương thích kỹ, chuyển ngay cho nhân viên.</p>
                      </div>
                    </div>
                  </div>
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">
                    Nhu cầu cần tìm
                    <textarea
                      maxLength={800}
                      rows={3}
                      value={aiPrompt}
                      onChange={(event) => setAiPrompt(event.target.value)}
                      className="resize-none rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                    />
                  </label>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {aiPromptSuggestions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setAiPrompt(item)}
                        className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-black text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#4169e1]"
                      >
                        {item.replace(/^tôi cần\s+/i, "")}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <button type="button" onClick={runAiProductSuggestion} disabled={aiLoading || !aiPrompt.trim()} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#4169e1] px-4 text-sm font-black text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 hover:shadow-blue-700/25 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none">
                      <PackageSearch className="h-4 w-4" />
                      {aiLoading ? "Đang gợi ý..." : "AI gợi ý sản phẩm"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAiPrompt("");
                        setAiSuggestions([]);
                        setError(null);
                      }}
                      className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-[#d70018]"
                      aria-label="Xóa nhu cầu AI"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {aiPrompt.trim() ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs font-semibold leading-5 text-slate-600 shadow-sm">
                      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-slate-500">
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        AI đang hiểu
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {aiNeedSummary.map((item) => (
                          <span key={item} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-black text-slate-700">{item}</span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {aiSuggestions.length ? (
                    <div className="space-y-2 rounded-2xl border border-blue-100 bg-blue-50/70 p-2.5 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-[#4169e1]">
                          <Sparkles className="h-3.5 w-3.5" />
                          Sản phẩm AI gợi ý
                        </p>
                        <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-black text-[#4169e1] shadow-sm">{aiSuggestions.length} mẫu</span>
                      </div>
                      {aiSuggestions.map((attachment) => (
                        <ChatAttachmentCard key={attachment.kind === "product" ? attachment.productId || attachment.title : attachment.title} attachment={attachment} />
                      ))}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setEntryMode("staff");
                      setForm((current) => ({ ...current, message: aiPrompt }));
                    }}
                    className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full border-2 border-blue-200 bg-blue-50 px-5 text-sm font-black text-[#4169e1] shadow-md shadow-blue-600/15 transition hover:-translate-y-0.5 hover:border-[#4169e1] hover:bg-white hover:shadow-lg hover:shadow-blue-600/25"
                  >
                    <UserRound className="h-5 w-5" />
                    Chuyển nhu cầu này cho nhân viên
                  </button>
                  {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}
                </>
              ) : (
                <>
              <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium leading-5 text-slate-700">
                Chatbot sẽ hỗ trợ ngay. Khi cần báo giá hoặc tư vấn sâu, hội thoại sẽ được chuyển cho admin kinh doanh.
              </p>
              <TextField label="Tên khách hàng" value={form.customerName} onChange={(value) => setForm((current) => ({ ...current, customerName: value }))} autoComplete="name" />
              <TextField label="Số điện thoại" value={form.customerPhone} onChange={(value) => setForm((current) => ({ ...current, customerPhone: value }))} autoComplete="tel" />
              <TextField label="Email" value={form.customerEmail} onChange={(value) => setForm((current) => ({ ...current, customerEmail: value }))} autoComplete="email" type="email" />
              <label className="grid gap-1 text-sm font-semibold text-slate-700">
                Nội dung cần tư vấn
                <textarea
                  required
                  maxLength={2400}
                  rows={4}
                  value={form.message}
                  onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
                  className="resize-none rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
                />
              </label>
              {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}
              <button
                type="submit"
                disabled={busy}
                className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#4169e1] px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <MessageCircle className="h-5 w-5" />
                Bắt đầu chat
              </button>
                </>
              )}
            </form>
          )}
        </section>
      ) : (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEntryMode("ai");
              setOpen(true);
            }}
            className="group relative hidden h-[64px] items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-[#4169e1] via-[#315de3] to-[#2451d6] px-4 pr-5 text-left text-white shadow-[0_16px_34px_rgba(65,105,225,0.32)] ring-1 ring-white/70 transition hover:-translate-y-0.5 hover:shadow-[0_22px_46px_rgba(65,105,225,0.42)] md:inline-flex"
          >
            <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_26%,rgba(255,255,255,0.26),transparent_28%)]" />
            <span className="relative flex h-3 w-3 shrink-0 rounded-full bg-[#ff9418] shadow-lg shadow-orange-500/30">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#ff9418]/70" />
            </span>
            <span className="relative leading-none">
              <b className="block text-[15px] font-black leading-5">Tư vấn với AI</b>
              <span className="block text-xs font-semibold leading-4 text-blue-100">Trả lời tức thì · 24/7</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative grid h-[52px] w-[52px] place-items-center rounded-full bg-gradient-to-br from-[#4169e1] to-[#244ed4] text-white shadow-[0_16px_34px_rgba(65,105,225,0.34)] ring-4 ring-white transition hover:-translate-y-0.5 hover:shadow-[0_22px_46px_rgba(65,105,225,0.45)] md:h-[64px] md:w-[64px] md:ring-[5px]"
            aria-label="Mở chat tư vấn"
          >
            <span className="pointer-events-none absolute inset-1 rounded-full border border-white/20" />
            <MessageCircle className="h-6 w-6 md:h-7 md:w-7" />
            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-[#ff9418] text-[11px] font-black text-white shadow-md shadow-orange-500/30 md:h-6 md:w-6 md:text-xs">
              1
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="grid gap-1 text-sm font-semibold text-slate-700">
      {label}
      <input
        required
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-lg border border-slate-200 px-3 font-medium text-slate-900 outline-none ring-[#4169e1] transition focus:ring-2"
      />
    </label>
  );
}

function ChatHistoryStrip({
  sessions,
  activeId,
  onOpen,
  onClear,
}: {
  sessions: SavedChatSession[];
  activeId: string | null;
  onOpen: (session: SavedChatSession) => void;
  onClear: () => void;
}) {
  if (!sessions.length) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
          <History className="h-3.5 w-3.5" />
          Tin nhắn gần đây
        </p>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-400 hover:bg-red-50 hover:text-[#d70018]"
        >
          <Trash2 className="h-3 w-3" />
          Xóa
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {sessions.map((session) => (
          <button
            key={session.id}
            type="button"
            onClick={() => onOpen(session)}
            disabled={session.id === activeId}
            className={`shrink-0 rounded-lg border px-2 py-1 text-left text-[11px] font-semibold transition ${
              session.id === activeId
                ? "border-blue-200 bg-blue-50 text-[#4169e1]"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-blue-50"
            }`}
          >
            <span className="block max-w-28 truncate">{session.customerName || "Khách hàng"}</span>
            <span className="block text-[10px] font-medium text-slate-400">{formatTime(session.lastMessageAt)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function DateSeparator({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-2 py-1">
      <span className="h-px flex-1 bg-slate-200" />
      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 shadow-sm">
        {new Intl.DateTimeFormat("vi-VN", {
          weekday: "short",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: chatTimeZone,
        }).format(parseChatDate(value))}
      </span>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

function shouldShowDateSeparator(messages: CustomerChatConversation["messages"], index: number) {
  if (index === 0) return true;
  const current = getChatDateKey(messages[index].createdAt);
  const previous = getChatDateKey(messages[index - 1].createdAt);
  return current !== previous;
}

function loadSavedSessions() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(recentSessionsKey) || "[]") as SavedChatSession[];
    return saveSessionList(parsed);
  } catch {
    window.localStorage.removeItem(recentSessionsKey);
    return [];
  }
}

function saveSessionList(sessions: SavedChatSession[]) {
  const cutoff = Date.now() - chatRetentionMs;
  const unique = new Map<string, SavedChatSession>();

  sessions.forEach((session) => {
    if (!session.id || !session.accessToken) return;
    if (parseChatDate(session.lastMessageAt).getTime() < cutoff) return;
    unique.set(session.id, session);
  });

  const nextSessions = Array.from(unique.values())
    .sort((a, b) => parseChatDate(b.lastMessageAt).getTime() - parseChatDate(a.lastMessageAt).getTime())
    .slice(0, 8);
  window.localStorage.setItem(recentSessionsKey, JSON.stringify(nextSessions));
  return nextSessions;
}

function toSavedSession(conversation: CustomerChatConversation): SavedChatSession {
  return {
    id: conversation.id,
    accessToken: conversation.accessToken,
    customerName: conversation.customerName,
    lastMessageAt: conversation.lastMessageAt,
    status: conversation.status,
  };
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: chatTimeZone,
  }).format(parseChatDate(value));
}

function parseChatDate(value: string) {
  const trimmed = value.trim();
  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  return new Date(hasTimeZone ? trimmed : `${trimmed}Z`);
}

function getChatDateKey(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: chatTimeZone,
  }).format(parseChatDate(value));
}

function statusLabel(status: string) {
  switch (status) {
    case "New":
      return "mới";
    case "Waiting":
      return "chờ khách";
    case "Closed":
      return "đã đóng";
    default:
      return "đang xử lý";
  }
}

function getAttachmentFallbackBody(attachment: ChatAttachment | null) {
  if (!attachment) return "";
  if (attachment.kind === "order") return `Nhờ nhân viên kiểm tra đơn hàng ${attachment.orderCode}.`;
  if (attachment.kind === "product") return `Nhờ nhân viên tư vấn sản phẩm ${attachment.title}.`;
  return `Em gửi file đính kèm: ${attachment.title}.`;
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function isAllowedChatFile(file: File) {
  const extension = file.name.toLowerCase().split(".").pop() || "";
  return ["webp", "png", "jpg", "jpeg", "gif", "pdf", "doc", "docx", "xls", "xlsx", "txt", "csv", "zip"].includes(extension);
}

function isImageChatFile(file: File) {
  const extension = file.name.toLowerCase().split(".").pop() || "";
  return file.type.startsWith("image/") || ["webp", "png", "jpg", "jpeg", "gif"].includes(extension);
}

function getRequestMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error && "response" in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    if (typeof response?.data === "string") return response.data;
    if (typeof response?.data === "object" && response.data && "message" in response.data) {
      const message = (response.data as { message?: unknown }).message;
      if (typeof message === "string") return message;
    }
  }

  return fallback;
}

function productToChatAttachment(product: Product): ChatAttachment {
  return {
    kind: "product",
    productId: product.id,
    productVariantId: null,
    title: product.name,
    subtitle: [product.brand, product.productCode].filter(Boolean).join(" - "),
    image: product.image || product.thumbnail,
    priceText: formatCurrency(product.price),
    href: product.slug ? `/san-pham/${product.slug}` : `/san-pham/${product.id}`,
    productCode: product.productCode,
    brand: product.brand,
    category: product.category,
    stockText: product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Nhận đặt trước",
    specs: cleanAiProductText(product.specs || ""),
    description: cleanAiProductText(product.description || ""),
    bullets: buildAiProductBullets(product),
  };
}

async function fetchAiCandidateProducts(prompt: string) {
  const queries = buildAiProductQueries(prompt);
  const responses = await Promise.allSettled([
    ...queries.map((query) => productService.getProducts({ search: query, pageSize: 12 })),
    productService.getProducts({ pageSize: 24, sortBy: "popularity" }),
  ]);
  const products = responses.flatMap((response) => response.status === "fulfilled" && Array.isArray(response.value.data) ? response.value.data : []);
  const unique = new Map<string, Product>();

  products.forEach((product) => {
    if (product.id) unique.set(product.id, product);
  });

  return Array.from(unique.values());
}

function buildAiProductQueries(prompt: string) {
  const normalized = normalizeAiText(prompt);
  const queries = new Set<string>();
  const add = (value: string) => {
    const trimmed = value.trim();
    if (trimmed) queries.add(trimmed);
  };

  add(prompt);
  add(tokenizeAiPrompt(prompt).join(" "));
  add(extractProductSearchPhrase(prompt));

  if (/(ban phim|keyboard|phim co|phim bluetooth|phim khong day)/.test(normalized)) {
    add("bàn phím");
    add("ban phim");
    add("keyboard");
  }

  if (/(chuot|mouse)/.test(normalized)) {
    add("chuột");
    add("mouse");
  }

  if (/(hub|usb|hdmi|lan|ethernet|rj45|type c|type-c|dock)/.test(normalized)) {
    add("hub usb hdmi lan");
    add("hub");
    add("usb hdmi lan");
  }

  if (/(cap|cable|hdmi|displayport|dp|usb)/.test(normalized)) {
    add("cáp");
    add("hdmi");
    add("usb");
  }

  return Array.from(queries).slice(0, 5);
}

function rankProductsForPrompt(products: Product[], prompt: string) {
  const tokens = tokenizeAiPrompt(prompt);
  const intent = getAiIntent(prompt);
  const exactPhrase = normalizeAiText(extractProductSearchPhrase(prompt));
  return products
    .map((product) => ({ product, score: scoreAiProduct(product, tokens, intent, exactPhrase) }))
    .filter((item) => item.score > 0 || !tokens.length)
    .sort((a, b) => b.score - a.score || Number(b.product.stock > 0) - Number(a.product.stock > 0))
    .map((item) => item.product);
}

function scoreAiProduct(product: Product, tokens: string[], intent: string, exactPhrase: string) {
  const nameText = normalizeAiText(product.name || "");
  const codeText = normalizeAiText(product.productCode || "");
  const haystack = normalizeAiText([
    product.name,
    product.productCode,
    product.brand,
    product.category,
    product.categorySlug,
    product.specs,
    product.description,
    ...(product.specifications || []).flatMap((item) => [item.name, item.value, item.groupName]),
    ...(product.attributes || []).flatMap((item) => [item.name, item.value]),
  ].join(" "));
  const tokenScore = tokens.reduce((score, token) => score + (haystack.includes(token) ? token.length : 0), 0);
  const intentBonus = getAiIntentBonus(intent, haystack);
  const exactBonus = exactPhrase && (nameText.includes(exactPhrase) || codeText.includes(exactPhrase)) ? 40 : 0;
  const nameTokenBonus = tokens.reduce((score, token) => score + (nameText.includes(token) ? token.length * 2 : 0), 0);
  return tokenScore + nameTokenBonus + exactBonus + intentBonus + (product.stock > 0 ? 4 : -2);
}

function getAiIntent(prompt: string) {
  const normalized = normalizeAiText(prompt);
  if (/(ban phim|keyboard|phim co|phim bluetooth|phim khong day)/.test(normalized)) return "keyboard";
  if (/(hub|usb|hdmi|lan|ethernet|rj45|type c|type-c|dock)/.test(normalized)) return "hub";
  if (/(chuot|mouse)/.test(normalized)) return "mouse";
  if (/(cap|cable|hdmi|displayport|dp)/.test(normalized)) return "cable";
  return "";
}

function getAiIntentBonus(intent: string, haystack: string) {
  if (intent === "keyboard") return /(ban phim|keyboard|phim co|phim bluetooth|phim khong day)/.test(haystack) ? 18 : -6;
  if (intent === "hub") return /(hub|dock|adapter|usb|hdmi|lan|ethernet|rj45)/.test(haystack) ? 18 : -6;
  if (intent === "mouse") return /(chuot|mouse)/.test(haystack) ? 18 : -6;
  if (intent === "cable") return /(cap|cable|hdmi|displayport|dp|usb)/.test(haystack) ? 14 : -4;
  return 0;
}

function getAiNeedSummary(prompt: string, suggestionCount: number) {
  const normalized = normalizeAiText(prompt);
  const items: string[] = [];
  const intent = getAiIntent(prompt);

  if (intent === "keyboard") items.push("Nhóm: Bàn phím");
  if (intent === "hub") items.push("Nhóm: Hub / chuyển đổi");
  if (intent === "mouse") items.push("Nhóm: Chuột");
  if (intent === "cable") items.push("Nhóm: Cáp kết nối");

  if (/(usb a|usb-a)/.test(normalized)) items.push("USB-A");
  if (/(type c|type-c|usb c|usb-c)/.test(normalized)) items.push("USB-C");
  if (/hdmi/.test(normalized)) items.push("HDMI");
  if (/(lan|ethernet|rj45)/.test(normalized)) items.push("LAN/RJ45");
  if (/(bluetooth|khong day|wireless)/.test(normalized)) items.push("Không dây");
  if (/(van phong|office)/.test(normalized)) items.push("Văn phòng");

  if (suggestionCount > 0) items.push(`${suggestionCount} gợi ý`);
  return items.length ? items.slice(0, 6) : ["Đang đọc nhu cầu", "Sẽ ưu tiên hàng phù hợp"];
}

function tokenizeAiPrompt(value: string) {
  return normalizeAiText(value)
    .split(" ")
    .filter((item) => item.length >= 2 && !["toi", "minh", "em", "anh", "chi", "can", "tim", "mua", "va", "voi", "cong", "ket", "noi", "san", "pham", "loai", "giup"].includes(item))
    .slice(0, 14);
}

function extractProductSearchPhrase(prompt: string) {
  return prompt
    .replace(/^\s*(tôi|toi|mình|minh|em|anh|chị|chi)\s+/i, "")
    .replace(/\b(cần|can|tìm|tim|mua|sản phẩm|san pham|giúp|giup|loại|loai)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeAiText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildAiProductBullets(product: Product) {
  const specs = (product.specifications || []).slice(0, 3).map((item) => cleanAiProductText(`${item.name}: ${item.value}`));
  const attrs = (product.attributes || []).slice(0, 2).map((item) => cleanAiProductText(`${item.name}: ${item.value}`));
  return [...specs, ...attrs].filter(Boolean).slice(0, 3);
}

function cleanAiProductText(value: string) {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|tr|td|th)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function formatCurrency(value: number) {
  return `${value.toLocaleString("vi-VN")}đ`;
}
