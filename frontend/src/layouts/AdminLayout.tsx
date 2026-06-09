"use client";

import React, { useState, useEffect, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";
import { isAdminRole } from "@/lib/auth-roles";

export function AdminLayoutComponent({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const checkAuth = useAuthStore((state) => state.checkAuth);

  useEffect(() => {
    const initAuth = async () => {
      try {
        await checkAuth();
      } catch (error) {
        console.error("Auth check failed:", error);
      } finally {
        setAuthChecked(true);
      }
    };
    initAuth();
  }, [checkAuth]);

  useEffect(() => {
    // Only redirect after auth has been checked
    if (!authChecked) return;
    
    // If user is not authenticated, redirect to admin login
    if (!isAuthenticated && !user) {
      try {
        const redirectUrl = `/admin/login?redirect=${encodeURIComponent(pathname)}`;
        router.replace(redirectUrl);
      } catch (error) {
        console.error("Redirect to login failed:", error);
      }
      return;
    }

    if (user && !isAdminRole(user.role)) {
      try {
        router.replace("/login");
      } catch (error) {
        console.error("Redirect customer away from admin failed:", error);
      }
    }
  }, [authChecked, isAuthenticated, user, pathname, router]);

  if (!authChecked || (!isAuthenticated && !user) || (user && !isAdminRole(user.role))) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eef3fb] text-sm font-bold text-slate-600">
        Đang kiểm tra đăng nhập...
      </div>
    );
  }

  return (
    <div className="admin-shell flex h-screen flex-col bg-[#eef3fb]">
      <div className="flex flex-1 overflow-hidden">
        <Sidebar open={sidebarOpen} onToggle={setSidebarOpen} />

        <div
          className={cn(
            "flex flex-1 flex-col overflow-hidden transition-all duration-300",
            sidebarOpen ? "ml-64" : "ml-20"
          )}
        >
          <Topbar onSidebarToggle={() => setSidebarOpen(!sidebarOpen)} />

          <main className="flex-1 overflow-auto bg-[#eef3fb]">
            <div className="min-h-full p-3 md:p-5 xl:p-6">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
