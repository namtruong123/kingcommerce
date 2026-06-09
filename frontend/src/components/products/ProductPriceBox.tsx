"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Gift,
  Minus,
  PhoneCall,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingCart,
  TicketPercent,
  Truck,
} from "lucide-react";
import { Product } from "@/services/product.service";
import { useCart } from "@/hooks/useCart";
import { useLocalization } from "@/lib/i18n/useLocalization";
import {
  applyVariantToProduct,
  getVariantById,
  requiresVariantSelection as shouldRequireVariantSelection,
} from "@/lib/product-normalization";
import { saveCheckoutItems } from "@/lib/checkout-selection";

interface ProductPriceBoxProps {
  product: Product;
  productVariantId?: string | null;
  children?: React.ReactNode;
}

export const ProductPriceBox: React.FC<ProductPriceBoxProps> = ({ product, productVariantId, children }) => {
  const { addItem } = useCart();
  const { formatCurrency, t } = useLocalization();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const discount = product.discount ?? product.discountPercent ?? 0;
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const savedAmount = hasDiscount ? product.originalPrice! - product.price : 0;
  const projectPrice = Math.max(product.price - Math.round(product.price * 0.03), 0);
  const maxQuantity = Math.max(product.stock, 1);
  const outOfStock = product.stock === 0;
  const needsVariantSelection = shouldRequireVariantSelection(product);
  const variantMissing = needsVariantSelection && !productVariantId;

  const actionDisabled = outOfStock || variantMissing;

  const addToCart = () => {
    if (!actionDisabled) addItem(product.id, quantity, productVariantId || undefined, product, { source: "product_page", intent: "checkout" });
  };

  const buyNow = () => {
    if (actionDisabled) return;
    const added = addItem(product.id, quantity, productVariantId || undefined, product, { source: "product_page", intent: "buy_now" });
    if (added) {
      const variant = getVariantById(product, productVariantId);
      saveCheckoutItems([{
        productId: product.id,
        quantity,
        variantId: variant?.id || productVariantId || undefined,
        product: applyVariantToProduct(product, variant),
      }], { source: "product_page", intent: "buy_now" });
      router.push("/checkout");
    }
  };

  return (
    <aside className="space-y-3">
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="rounded-md border border-blue-100 bg-blue-50 p-3">
          <p className="text-sm font-extrabold text-[#4169e1]">{t("product.priceVat", "Price (VAT included)")}</p>
          <div className="mt-2 flex flex-wrap items-end gap-3">
            <p className="text-3xl font-black text-[#d70018] md:text-4xl">{formatCurrency(product.price)}</p>
            {hasDiscount ? <del className="text-base font-bold text-slate-400">{formatCurrency(product.originalPrice!)}</del> : null}
            {discount > 0 ? <span className="rounded-sm bg-[#ff9418] px-2 py-1 text-xs font-extrabold text-white">-{discount}%</span> : null}
          </div>
          {hasDiscount ? <p className="mt-1 text-sm font-bold text-emerald-700">{t("product.save", "Save")} {formatCurrency(savedAmount)}</p> : null}
        </div>

        {children ? <div className="mt-3">{children}</div> : null}

        <div className="my-3 flex items-center gap-2 text-xs font-bold uppercase text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          {t("common.or", "Or")}
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="rounded-md border border-orange-100 bg-orange-50 p-3">
          <p className="text-sm font-extrabold text-[#c26008]">{t("product.memberPrice", "Member price")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-extrabold text-[#4169e1]">{t("product.loginToView", "Sign in or register to view")}</span>
          </div>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-sm font-extrabold text-slate-900">{t("product.quantity", "Quantity")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 overflow-hidden rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                className="flex w-10 items-center justify-center hover:bg-slate-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                value={quantity}
                min={1}
                max={maxQuantity}
                onChange={(event) => setQuantity(Math.min(maxQuantity, Math.max(1, Number(event.target.value) || 1)))}
                className="w-14 border-x border-slate-200 text-center text-sm font-bold outline-none"
              />
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
                className="flex w-10 items-center justify-center hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <span className={product.stock > 0 ? "text-sm font-bold text-emerald-700" : "text-sm font-bold text-[#4169e1]"}>
              {product.stock > 0 ? t("product.availableCount", "Available: {count} products", { count: product.stock }) : t("product.preorder", "Preorder available")}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_96px]">
          {variantMissing ? (
            <p className="rounded-md border border-red-100 bg-red-50 px-3 py-2 text-sm font-bold text-[#d70018] sm:col-span-2">
              {t("product.chooseVariantFirst", "Please choose a variant before adding to cart.")}
            </p>
          ) : null}
          <button
            type="button"
            onClick={buyNow}
            disabled={actionDisabled}
            className="flex h-12 items-center justify-center rounded-md bg-[#d70018] px-4 text-sm font-extrabold text-white transition hover:bg-[#b80014] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("product.buyNow", "Buy now")}
          </button>
          <button
            type="button"
            onClick={addToCart}
            disabled={actionDisabled}
            aria-label="Thêm vào giỏ"
            className="flex h-12 items-center justify-center rounded-md border border-[#d70018] bg-white text-[#d70018] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingCart className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2 grid gap-2">
          <a
            href="tel:0989188768"
            className="flex h-11 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white text-sm font-extrabold text-slate-700 transition hover:border-blue-200 hover:text-[#4169e1]"
          >
            <PhoneCall className="h-4 w-4" />
            {t("product.callConsulting", "Call for advice")}
          </a>
        </div>

        {product.stock > 0 && product.stock < 10 ? (
          <p className="mt-3 rounded-md border border-yellow-200 bg-yellow-50 px-3 py-2 text-center text-sm font-bold text-yellow-700">
            {t("product.lowStockNotice", "Only {count} products left, please reserve before visiting.", { count: product.stock })}
          </p>
        ) : null}
      </section>

      <Panel title={t("product.promotionTitle", "Included promotions")} icon={<Gift className="h-5 w-5" />}>
        <NumberedLine index={1}>{t("product.promotion1", "Extra discount for project, school and office quantity orders.")}</NumberedLine>
        <NumberedLine index={2}>{t("product.promotion2", "Compatibility check before delivery.")}</NumberedLine>
        <NumberedLine index={3}>{t("product.promotion3", "Free consulting for connection, presentation, network and accessories.")}</NumberedLine>
      </Panel>

      <Panel title={t("product.paymentOffers", "Payment offers")} icon={<TicketPercent className="h-5 w-5" />}>
        <div className="grid gap-2 sm:grid-cols-2">
          <PaymentItem icon={<CreditCard className="h-4 w-4" />} title={t("payment.bankTransfer", "Bank transfer")} desc={t("payment.bankTransferDesc", "Price locked after order confirmation")} />
          <PaymentItem icon={<ReceiptText className="h-4 w-4" />} title={t("payment.vatInvoice", "VAT invoice")} desc={t("payment.vatInvoiceDesc", "Invoice support by order")} />
          <PaymentItem icon={<Building2 className="h-4 w-4" />} title={t("payment.debt", "Credit account")} desc={t("payment.debtDesc", "Available for project customers")} />
          <PaymentItem icon={<ShieldCheck className="h-4 w-4" />} title={t("payment.warranty", "Warranty")} desc={t("payment.warrantyDesc", "According to Huy Phat policy")} />
        </div>
      </Panel>

      <Panel title={t("product.commitment.title", "Product commitment")} icon={<ShieldCheck className="h-5 w-5" />}>
        <Commitment icon={<CheckCircle2 className="h-4 w-4" />}>{t("product.commitment.item1")}</Commitment>
        <Commitment icon={<Truck className="h-4 w-4" />}>{t("product.commitment.item4")}</Commitment>
        <Commitment icon={<ReceiptText className="h-4 w-4" />}>{t("product.commitment.item3")}</Commitment>
      </Panel>

      <div className="fixed inset-x-2 bottom-[84px] z-[75] rounded-2xl border border-white/80 bg-white/95 p-2 shadow-[0_18px_48px_rgba(15,23,42,0.22)] backdrop-blur md:hidden">
        {variantMissing ? (
          <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-center text-xs font-bold text-[#d70018]">
            {t("product.chooseVariantFirst", "Please choose a variant before adding to cart.")}
          </p>
        ) : null}
        <div className="grid grid-cols-[1fr_52px] gap-2">
          <button
            type="button"
            onClick={buyNow}
            disabled={actionDisabled}
            className="flex h-12 items-center justify-center rounded-xl bg-[#d70018] px-4 text-sm font-extrabold text-white shadow-lg shadow-red-600/20 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("product.buyNow", "Buy now")} - {formatCurrency(product.price)}
          </button>
          <button
            type="button"
            onClick={addToCart}
            disabled={actionDisabled}
            aria-label="ThÃªm vÃ o giá»"
            className="flex h-12 items-center justify-center rounded-xl border border-[#d70018] bg-white text-[#d70018] shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingCart className="h-5 w-5" />
          </button>
        </div>
      </div>
    </aside>
  );
};

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2 font-extrabold text-slate-900">
        <span className="text-[#d70018]">{icon}</span>
        {title}
      </div>
      {children}
    </section>
  );
}

function NumberedLine({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 py-2 text-sm font-semibold text-slate-700">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d70018] text-xs font-black text-white">{index}</span>
      <p>{children}</p>
    </div>
  );
}

function PaymentItem({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-md border border-slate-200 p-3">
      <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
        <span className="text-[#4169e1]">{icon}</span>
        {title}
      </div>
      <p className="mt-1 text-xs font-semibold text-slate-500">{desc}</p>
    </div>
  );
}

function Commitment({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 border-t border-slate-100 py-2 first:border-t-0">
      <span className="mt-0.5 text-emerald-600">{icon}</span>
      <p className="text-sm font-semibold leading-5 text-slate-700">{children}</p>
    </div>
  );
}

function requiresVariantSelection(product: Product) {
  const variantsWithOptions = (product.variants || []).filter((variant) => (variant.optionValues?.length || 0) > 0);
  if (!variantsWithOptions.length) return false;

  const hasColorOption = (product.options || []).some((option) => {
    const label = `${option.name} ${option.displayName}`.toLowerCase();
    return option.values?.length && (label.includes("màu") || label.includes("mau") || label.includes("color"));
  });

  return hasColorOption || !(product.options || []).length || variantsWithOptions.length > 1;
}
