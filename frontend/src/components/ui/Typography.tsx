import React from "react";
import { cn } from "@/lib/utils";

type TextTone = "default" | "muted" | "primary" | "accent" | "danger" | "success";

const toneClass: Record<TextTone, string> = {
  default: "text-slate-950 dark:text-slate-50",
  muted: "text-slate-500 dark:text-slate-400",
  primary: "text-primary-600 dark:text-primary-300",
  accent: "text-accent-600 dark:text-accent-300",
  danger: "text-red-600 dark:text-red-300",
  success: "text-emerald-600 dark:text-emerald-300",
};

export interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: "h1" | "h2" | "h3" | "h4";
  size?: "display" | "page" | "section" | "card";
  tone?: TextTone;
}

export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ as: Component = "h2", size = "section", tone = "default", className, ...props }, ref) => (
    <Component
      ref={ref}
      className={cn(
        "font-display tracking-0",
        size === "display" && "text-4xl font-bold leading-tight md:text-5xl",
        size === "page" && "text-3xl font-bold leading-tight md:text-4xl",
        size === "section" && "text-2xl font-semibold leading-snug md:text-3xl",
        size === "card" && "text-lg font-semibold leading-7",
        toneClass[tone],
        className
      )}
      {...props}
    />
  )
);

Heading.displayName = "Heading";

export interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
  size?: "caption" | "sm" | "base" | "lg";
  tone?: TextTone;
  weight?: "regular" | "medium" | "semibold";
}

export const Text = React.forwardRef<HTMLParagraphElement, TextProps>(
  ({ size = "base", tone = "default", weight = "medium", className, ...props }, ref) => (
    <p
      ref={ref}
      className={cn(
        size === "caption" && "text-xs leading-5",
        size === "sm" && "text-sm leading-6",
        size === "base" && "text-base leading-7",
        size === "lg" && "text-lg leading-8",
        weight === "regular" && "font-normal",
        weight === "medium" && "font-medium",
        weight === "semibold" && "font-semibold",
        toneClass[tone],
        className
      )}
      {...props}
    />
  )
);

Text.displayName = "Text";
