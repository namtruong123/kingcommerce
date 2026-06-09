"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Footer, Navbar } from "@/components/layout";
import { AccountSidebar } from "@/components/account/AccountSidebar";
import { authService, type User } from "@/services/auth.service";

export function AccountShell({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      router.push("/login");
      return;
    }

    setUser(authService.getCurrentUser());
    setLoading(false);
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f7fb]">
        <Navbar />
        <main className="flex flex-1 items-center justify-center">
          <div className="rounded-md border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-600 shadow-sm">Đang tải tài khoản...</div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-950">
      <Navbar />
      <main className="flex-1 pb-16">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-3 py-5 md:px-4">
            <p className="text-xs font-extrabold uppercase text-[#4169e1]">Tài khoản Huy Phát</p>
            <h1 className="mt-1 text-2xl font-black">{title}</h1>
            {user ? <p className="mt-1 text-sm font-semibold text-slate-500">{user.fullName || user.email}</p> : null}
          </div>
        </section>
        <section className="mx-auto grid max-w-7xl gap-5 px-3 py-6 md:px-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <AccountSidebar />
          <div>{children}</div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
