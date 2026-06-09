"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessageCircle, PackageSearch, ReceiptText, ShoppingCart } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useLocalization } from "@/lib/i18n/useLocalization";

const hiddenPrefixes = ["/admin", "/login", "/checkout"];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { getTotalItems } = useCart();
  const { t } = useLocalization();
  const totalCartItems = getTotalItems();

  if (hiddenPrefixes.some((prefix) => pathname.startsWith(prefix))) return null;

  const items = [
    { href: "/", label: t("nav.home", "Home"), icon: Home, active: pathname === "/" },
    { href: "/san-pham", label: t("nav.products", "Products"), icon: PackageSearch, active: pathname.startsWith("/san-pham") },
    { href: "/cart", label: t("nav.cart", "Cart"), icon: ShoppingCart, active: pathname.startsWith("/cart"), badge: totalCartItems },
    { href: "/orders", label: t("nav.orderLookup", "Orders"), icon: ReceiptText, active: pathname.startsWith("/orders") },
    { href: "/#layout-footer", label: t("nav.support", "Support"), icon: MessageCircle, active: false },
  ];

  return (
    <>
      <div className="h-[82px] md:hidden" aria-hidden="true" />
      <nav className="fixed inset-x-2 bottom-2 z-[80] rounded-3xl border border-white/80 bg-white/95 px-1.5 py-1.5 shadow-[0_18px_48px_rgba(15,23,42,0.2)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5 gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[10px] font-bold transition active:scale-95 ${
                  item.active ? "bg-blue-50 text-[#4169e1]" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className={`grid h-8 w-8 place-items-center rounded-full ${item.active ? "bg-[#4169e1] text-white shadow-sm shadow-blue-600/25" : "bg-slate-100 text-slate-700"}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="line-clamp-1 max-w-full">{item.label}</span>
                {item.badge ? (
                  <span className="absolute right-2 top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-white bg-[#ff9418] px-1 text-[10px] font-black text-white">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
