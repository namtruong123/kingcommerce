import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const bodyVariants = cva("text-text leading-relaxed", {
  variants: {
    size: {
      lg: "text-lg md:text-lg",
      md: "text-base md:text-base",
      sm: "text-sm md:text-sm",
      xs: "text-xs md:text-xs",
    },
    weight: {
      light: "font-light",
      normal: "font-normal",
      medium: "font-medium",
      semibold: "font-semibold",
      bold: "font-bold",
    },
    color: {
      default: "text-zinc-900",
      muted: "text-zinc-600",
      light: "text-zinc-500",
      white: "text-white",
      primary: "text-primary-600",
      accent: "text-accent-600",
      success: "text-emerald-600",
      error: "text-red-600",
      warning: "text-amber-600",
    },
    lineHeight: {
      tight: "leading-tight",
      normal: "leading-normal",
      relaxed: "leading-relaxed",
      loose: "leading-loose",
    },
  },
  defaultVariants: {
    size: "md",
    weight: "normal",
    color: "default",
    lineHeight: "relaxed",
  },
});

export interface BodyProps
  extends Omit<React.HTMLAttributes<HTMLParagraphElement>, "color">,
    VariantProps<typeof bodyVariants> {}

export const Body = React.forwardRef<HTMLParagraphElement, BodyProps>(
  ({ className, size, weight, color, lineHeight, ...props }, ref) => (
    <p
      ref={ref}
      className={cn(bodyVariants({ size, weight, color, lineHeight, className }))}
      {...props}
    />
  )
);

Body.displayName = "Body";
