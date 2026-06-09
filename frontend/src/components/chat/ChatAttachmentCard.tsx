"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { productService } from "@/services/product.service";
import { applyVariantToProduct, getCartVariant } from "@/lib/product-normalization";
import { saveCheckoutItems } from "@/lib/checkout-selection";

export type ChatAttachment =
  | {
      kind: "product";
      productId?: string;
      productVariantId?: string | null;
      title: string;
      subtitle?: string;
      image?: string;
      priceText?: string;
      href?: string;
      productCode?: string;
      brand?: string;
      category?: string;
      stockText?: string;
      specs?: string;
      description?: string;
      bullets?: string[];
    }
  | {
      kind: "order";
      orderCode: string;
      title?: string;
      subtitle?: string;
      image?: string;
      priceText?: string;
      href?: string;
      status?: string;
    }
  | {
      kind: "file" | "image";
      title: string;
      subtitle?: string;
      url: string;
      mimeType?: string;
      sizeText?: string;
    };

export function parseChatAttachment(type?: string, json?: string | null): ChatAttachment | null {
  if (!type || !json) return null;

  try {
    const data = JSON.parse(json) as ChatAttachment;
    const normalizedType = type.toLowerCase();
    if (type === "product" && data.kind === "product" && data.title) return data;
    if (type === "order" && data.kind === "order" && data.orderCode) return data;
    if ((normalizedType === "file" || normalizedType === "image") && (data.kind === "file" || data.kind === "image") && data.url) {
      return isImageAttachment(data)
        ? { ...data, kind: "image" }
        : data;
    }
  } catch {
    return null;
  }

  return null;
}

export function ChatAttachmentCard({ attachment, compact = false }: { attachment: ChatAttachment; compact?: boolean }) {
  const router = useRouter();
  const { addItem } = useCart();
  const gridClass = compact ? "grid-cols-[48px_minmax(0,1fr)] gap-2 p-2" : "grid-cols-[64px_minmax(0,1fr)] gap-2.5 p-2.5";
  const imageClass = compact ? "h-12 w-12" : "h-16 w-16";
  const href = getAttachmentHref(attachment);
  const cleanSpecs = attachment.kind === "product" ? cleanAttachmentText(attachment.specs || "") : "";
  const cleanDescription = attachment.kind === "product" ? cleanAttachmentText(attachment.description || "") : "";
  const cleanBullets = attachment.kind === "product" ? (attachment.bullets || []).map(cleanAttachmentText).filter(Boolean) : [];
  const checkoutProduct = async () => {
    if (attachment.kind !== "product" || !attachment.productId) return;

    try {
      const product = await productService.getProductById(attachment.productId);
      const variant = getCartVariant(product, attachment.productVariantId);
      const productForCart = variant ? applyVariantToProduct(product, variant) : product;

      const added = addItem(product.id, 1, variant?.id || undefined, productForCart, { source: "chat_ai", intent: "chat_checkout" });
      if (added) {
        saveCheckoutItems([{
          productId: product.id,
          quantity: 1,
          variantId: variant?.id || undefined,
          product: productForCart,
        }], { source: "chat_ai", intent: "chat_checkout" });
        router.push("/checkout");
      }
    } catch {
      router.push(attachment.href || `/san-pham/${attachment.productId}`);
    }
  };

  const content = (
    <article className="mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 shadow-sm">
      <p className="border-b border-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
        {attachment.kind === "order" ? "Đơn hàng" : attachment.kind === "product" ? "Sản phẩm" : attachment.kind === "image" ? "Hình ảnh" : "Tệp đính kèm"}
      </p>
      <div className={`grid ${gridClass}`}>
        <div className={`flex ${imageClass} items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50`}>
          {"image" in attachment && attachment.image ? (
            <img src={attachment.image} alt="" className="h-full w-full object-contain p-1" />
          ) : attachment.kind === "image" ? (
            <img src={attachment.url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="px-2 text-center text-[10px] font-bold text-slate-400">
              {attachment.kind === "order" ? "ORDER" : attachment.kind === "file" ? "FILE" : "ẢNH"}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className={`line-clamp-2 font-semibold leading-4 text-slate-800 ${compact ? "text-[11px]" : "text-xs"}`}>
            {attachment.kind === "order" ? attachment.title || attachment.orderCode : attachment.title}
          </p>
          {attachment.subtitle ? (
            <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-500">{attachment.subtitle}</p>
          ) : null}
          {"priceText" in attachment && attachment.priceText ? (
            <p className="mt-1 text-xs font-semibold text-[#d70018]">{attachment.priceText}</p>
          ) : null}
          {attachment.kind === "order" && attachment.status ? (
            <span className="mt-1 inline-flex rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#4169e1]">
              {attachment.status}
            </span>
          ) : null}
          {attachment.kind === "product" && attachment.stockText ? (
            <span className="mt-1 inline-flex rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              {attachment.stockText}
            </span>
          ) : null}
          {(attachment.kind === "file" || attachment.kind === "image") && attachment.sizeText ? (
            <span className="mt-1 inline-flex rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              {attachment.sizeText}
            </span>
          ) : null}
        </div>
      </div>
      {attachment.kind === "product" && !compact && (cleanSpecs || cleanDescription || cleanBullets.length) ? (
        <div className="border-t border-slate-100 px-2.5 py-2 text-[11px] font-medium leading-5 text-slate-600">
          {cleanSpecs ? <p className="line-clamp-2">{cleanSpecs}</p> : null}
          {!cleanSpecs && cleanDescription ? <p className="line-clamp-2">{cleanDescription}</p> : null}
          {cleanBullets.length ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {cleanBullets.slice(0, 3).map((item) => (
                <span key={item} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  {item}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {attachment.kind === "product" && attachment.productId ? (
        <div className="flex gap-2 border-t border-slate-100 px-2.5 py-2">
          {attachment.href ? (
            <Link href={attachment.href} className="flex h-8 flex-1 items-center justify-center rounded-md border border-slate-200 text-[11px] font-black text-slate-700 hover:border-blue-200 hover:text-[#4169e1]">
              Xem chi tiết
            </Link>
          ) : null}
          <button
            type="button"
            onClick={checkoutProduct}
            className="flex h-8 flex-1 items-center justify-center gap-1 rounded-md bg-[#d70018] px-2 text-[11px] font-black text-white hover:bg-[#b80014]"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Thêm & thanh toán
          </button>
        </div>
      ) : null}
    </article>
  );

  if (!href) return content;

  if (attachment.kind === "product") return content;

  if (href.startsWith("data:") || href.startsWith("blob:") || href.startsWith("/uploads/")) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className="block transition hover:opacity-90">
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className="block transition hover:opacity-90">
      {content}
    </Link>
  );
}

function getAttachmentHref(attachment: ChatAttachment) {
  if (attachment.kind === "file" || attachment.kind === "image") return attachment.url;
  return "href" in attachment ? attachment.href : undefined;
}

function cleanAttachmentText(value: string) {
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

function isImageAttachment(attachment: ChatAttachment) {
  if (attachment.kind === "image") return true;
  if (attachment.kind !== "file") return false;

  const url = attachment.url.toLowerCase();
  const title = attachment.title.toLowerCase();
  const mimeType = attachment.mimeType?.toLowerCase() || "";

  return mimeType.startsWith("image/")
    || url.startsWith("data:image/")
    || /\.(webp|png|jpe?g|gif)(?:$|\?)/.test(url)
    || /\.(webp|png|jpe?g|gif)$/.test(title);
}
