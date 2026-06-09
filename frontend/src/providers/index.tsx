"use client";

import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import React from "react";
import { NotificationToaster } from "@/components/common/NotificationToaster";
import { FloatingHotlineCard } from "@/components/common/FloatingHotlineCard";
import { CustomerChatWidget } from "@/components/chat/CustomerChatWidget";
import { CompareFloatingBar } from "@/components/products/CompareFloatingBar";
import { LocalizationProvider } from "@/providers/LocalizationProvider";
import { PwaRegister } from "@/components/common/PwaRegister";
import { MobileBottomNav } from "@/components/common/MobileBottomNav";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider 
        attribute="class" 
        defaultTheme="light" 
        enableSystem
        disableTransitionOnChange
        storageKey="theme-preference"
      >
        <LocalizationProvider>
          {children}
          <PwaRegister />
          <MobileBottomNav />
          <CompareFloatingBar />
          <FloatingHotlineCard />
          <NotificationToaster />
          <CustomerChatWidget />
        </LocalizationProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
