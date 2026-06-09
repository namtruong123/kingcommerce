"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Heart, Home, MapPin, Package, User } from "lucide-react";

const items = [
  { href: "/account", label: "Tài khoản", icon: User },
  { href: "/account/orders", label: "Đơn hàng", icon: Package },
  { href: "/account/addresses", label: "Địa chỉ", icon: MapPin },
  { href: "/account/wishlist", label: "Yêu thích", icon: Heart },
  { href: "/account/notifications", label: "Thông báo", icon: Bell },
];

export function AccountSidebar() {
  const pathname = usePathname();

  return (
    <aside className="h-fit rounded-md border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-24">
      <Link href="/" className="mb-2 flex h-10 items-center gap-2 rounded-md px-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50">
        <Home className="h-4 w-4" />
        Trang chủ
      </Link>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex h-11 items-center gap-2 rounded-md px-3 text-sm font-extrabold transition ${
                active ? "bg-[#4169e1] text-white" : "text-slate-700 hover:bg-blue-50 hover:text-[#4169e1]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
