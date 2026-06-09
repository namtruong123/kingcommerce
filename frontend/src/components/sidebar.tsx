"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronRight,
  FileText,
  Image,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquareMore,
  Package,
  Settings,
  ShoppingCart,
  Tags,
  Users,
  Warehouse,
  X,
  Zap,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/lib/permissions";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permission?: string;
  anyPermissions?: string[];
  badge?: number;
  children?: NavItem[];
}

const iconClass = "h-5 w-5";

const navItems: NavItem[] = [
  {
    label: "Tổng quan",
    href: "/admin/dashboard",
    icon: <LayoutDashboard className={iconClass} />,
  },
  {
    label: "Sản phẩm",
    href: "/admin/products",
    icon: <Package className={iconClass} />,
    children: [
      { label: "Danh sách sản phẩm", href: "/admin/products", icon: <Package className={iconClass} /> },
      { label: "Danh mục", href: "/admin/categories", icon: <Layers className={iconClass} /> },
      { label: "Thương hiệu", href: "/admin/brands", icon: <Tags className={iconClass} /> },
    ],
  },
  {
    label: "Đơn hàng",
    href: "/admin/orders",
    icon: <ShoppingCart className={iconClass} />,
  },
  {
    label: "Báo giá",
    href: "/admin/quotations",
    icon: <FileText className={iconClass} />,
  },
  {
    label: "Kho hàng",
    href: "/admin/inventory",
    icon: <Warehouse className={iconClass} />,
  },
  {
    label: "Khách hàng",
    href: "/admin/customers",
    icon: <Users className={iconClass} />,
  },
  {
    label: "Chat kinh doanh",
    href: "/admin/chats",
    icon: <MessageSquareMore className={iconClass} />,
  },
  {
    label: "Marketing",
    href: "/admin/marketing",
    icon: <Zap className={iconClass} />,
    children: [
      { label: "Email & Newsletter", href: "/admin/email", icon: <Mail className={iconClass} /> },
      { label: "Mã giảm giá", href: "/admin/vouchers", icon: <Tags className={iconClass} /> },
      { label: "Banner", href: "/admin/banners", icon: <Image className={iconClass} /> },
      { label: "Tin tức", href: "/admin/news", icon: <FileText className={iconClass} /> },
    ],
  },
  {
    label: "Báo cáo",
    href: "/admin/analytics",
    icon: <BarChart3 className={iconClass} />,
  },
  {
    label: "Nhân sự",
    href: "/admin/staff",
    icon: <Users className={iconClass} />,
  },
  {
    label: "Phân quyền",
    href: "/admin/access-control",
    icon: <Lock className={iconClass} />,
    children: [
      { label: "Vai trò", href: "/admin/roles", icon: <Lock className={iconClass} /> },
      { label: "Quyền truy cập", href: "/admin/permissions", icon: <Lock className={iconClass} /> },
    ],
  },
  {
    label: "Nhật ký",
    href: "/admin/audit-logs",
    icon: <FileText className={iconClass} />,
  },
  {
    label: "Thông báo",
    href: "/admin/notifications",
    icon: <Bell className={iconClass} />,
  },
  {
    label: "Cài đặt",
    href: "/admin/settings",
    icon: <Settings className={iconClass} />,
  },
];

const navPermissions: Record<string, Pick<NavItem, "permission" | "anyPermissions">> = {
  "/admin/dashboard": { permission: "dashboard.view" },
  "/admin/products": { permission: "product.view" },
  "/admin/categories": { permission: "product.update" },
  "/admin/brands": { permission: "product.update" },
  "/admin/orders": { permission: "order.view" },
  "/admin/quotations": { permission: "quotation.view" },
  "/admin/inventory": { permission: "inventory.view" },
  "/admin/customers": { permission: "customer.view" },
  "/admin/chats": { permission: "chat.view" },
  "/admin/marketing": { anyPermissions: ["marketing.view", "voucher.view", "banner.view", "content.view"] },
  "/admin/email": { permission: "marketing.view" },
  "/admin/vouchers": { permission: "voucher.view" },
  "/admin/banners": { permission: "banner.view" },
  "/admin/news": { permission: "content.view" },
  "/admin/analytics": { permission: "analytics.view" },
  "/admin/staff": { permission: "user.manage" },
  "/admin/access-control": { anyPermissions: ["role.manage", "permission.manage"] },
  "/admin/roles": { permission: "role.manage" },
  "/admin/permissions": { permission: "permission.manage" },
  "/admin/audit-logs": { permission: "report.view" },
  "/admin/notifications": { permission: "dashboard.view" },
  "/admin/settings": { permission: "user.manage" },
};

function withPermissions(item: NavItem): NavItem {
  const mapped = navPermissions[item.href] || {};
  return {
    ...item,
    ...mapped,
    children: item.children?.map(withPermissions),
  };
}

const permissionedNavItems = navItems.map(withPermissions);

interface SidebarProps {
  open: boolean;
  onToggle: (open: boolean) => void;
}

export function Sidebar({ open, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const [expandedItems, setExpandedItems] = React.useState<string[]>([
    "Sản phẩm",
    "Marketing",
  ]);

  const toggleExpanded = (label: string) => {
    setExpandedItems((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const canSee = (item: NavItem) => {
    if (item.permission && hasPermission(user, item.permission)) return true;
    if (item.anyPermissions?.some((permission) => hasPermission(user, permission))) return true;
    if (!item.permission && !item.anyPermissions?.length) return true;
    return false;
  };

  const visibleItems = permissionedNavItems
    .map((item) => ({ ...item, children: item.children?.filter(canSee) }))
    .filter((item) => canSee(item) || Boolean(item.children?.length));

  return (
    <>
      <button
        onClick={() => onToggle(!open)}
        className="fixed left-4 top-4 z-50 rounded-md border border-slate-200 bg-white p-2 text-slate-700 shadow-sm transition hover:bg-slate-100 md:hidden"
        aria-label="Mở menu quản trị"
      >
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-full overflow-y-auto border-r border-white/10 bg-[#111116] text-slate-200 shadow-xl transition-all duration-300",
          open ? "w-64" : "w-20"
        )}
      >
        <div className="flex h-24 items-center gap-3 border-b border-white/10 px-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#4169e1] text-sm font-black text-white shadow-sm">
            HP
          </div>
          {open && (
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-black text-white">
                Huy Phát Admin
              </span>
              <span className="text-xs font-semibold text-slate-400">
                Quản trị bán hàng
              </span>
            </div>
          )}
        </div>

        <nav className="space-y-1 px-3 py-4">
          {visibleItems.map((item) => {
            const hasActiveChild = item.children?.some((child) => isActive(child.href));
            const expanded = expandedItems.includes(item.label);

            if (item.children) {
              return (
                <div key={item.label}>
                  <button
                    onClick={() => toggleExpanded(item.label)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition",
                      hasActiveChild || expanded
                        ? "bg-white/10 text-white"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
                    )}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {open && (
                      <>
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        <ChevronRight
                          className={cn("h-4 w-4 transition-transform", expanded && "rotate-90")}
                        />
                      </>
                    )}
                  </button>

                  {open && expanded && (
                    <div className="ml-5 mt-1 space-y-1 border-l border-white/10 pl-3">
                      {item.children.map((child) => (
                        <Link
                          key={child.label}
                          href={child.href}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition",
                            isActive(child.href)
                              ? "bg-[#4169e1] text-white shadow-sm"
                              : "text-slate-400 hover:bg-white/8 hover:text-white"
                          )}
                        >
                          <span className="shrink-0">{child.icon}</span>
                          <span className="truncate">{child.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition",
                  isActive(item.href)
                    ? "bg-white text-[#111116] shadow-sm"
                    : "text-slate-300 hover:bg-white/8 hover:text-white"
                )}
              >
                <span className="shrink-0">{item.icon}</span>
                {open && (
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate">{item.label}</span>
                    {item.badge ? (
                      <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sticky bottom-0 mt-6 border-t border-white/10 bg-[#111116] p-3">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-500/10 hover:text-red-200"
          >
            <LogOut className="h-5 w-5" />
            {open && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
