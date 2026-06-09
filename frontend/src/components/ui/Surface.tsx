import React from "react";
import { cn } from "@/lib/utils";

export interface SurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "plain" | "card" | "panel" | "soft" | "brand";
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
}

export const Surface = React.forwardRef<HTMLDivElement, SurfaceProps>(
  ({ variant = "card", padding = "md", interactive = false, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "transition duration-200 ease-out",
        variant === "plain" && "bg-transparent",
        variant === "card" && "rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900",
        variant === "panel" && "rounded-xl border border-blue-100 bg-white shadow-hp-soft dark:border-slate-700 dark:bg-slate-900",
        variant === "soft" && "rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800",
        variant === "brand" && "rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-orange-50 shadow-hp-soft dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800",
        padding === "sm" && "p-3",
        padding === "md" && "p-4",
        padding === "lg" && "p-6",
        interactive && "cursor-pointer hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-hp-lifted",
        className
      )}
      {...props}
    />
  )
);

Surface.displayName = "Surface";

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  bleed?: boolean;
}

export const Section = React.forwardRef<HTMLElement, SectionProps>(
  ({ bleed = false, className, ...props }, ref) => (
    <section
      ref={ref}
      className={cn(bleed ? "w-full" : "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}
      {...props}
    />
  )
);

Section.displayName = "Section";
