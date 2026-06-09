import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const headingVariants = cva("font-black text-text tracking-tight", {
  variants: {
    size: {
      h1: "text-5xl md:text-6xl lg:text-7xl leading-tight md:leading-snug lg:leading-none",
      h2: "text-4xl md:text-5xl lg:text-6xl leading-snug md:leading-tight",
      h3: "text-3xl md:text-4xl lg:text-5xl leading-snug",
      h4: "text-2xl md:text-3xl lg:text-4xl leading-snug",
      h5: "text-xl md:text-2xl lg:text-3xl",
      h6: "text-lg md:text-xl lg:text-2xl",
    },
    weight: {
      bold: "font-bold",
      extrabold: "font-extrabold",
      black: "font-black",
    },
    color: {
      default: "text-zinc-900",
      primary: "text-primary-600",
      accent: "text-accent-600",
      muted: "text-zinc-600",
      white: "text-white",
      gradient: "bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent",
    },
    tracking: {
      normal: "tracking-normal",
      tight: "tracking-tight",
      tighter: "tracking-tighter",
      wide: "tracking-wide",
    },
  },
  defaultVariants: {
    size: "h1",
    weight: "black",
    color: "default",
    tracking: "tight",
  },
});

export interface HeadingProps
  extends Omit<React.HTMLAttributes<HTMLHeadingElement>, "color">,
    VariantProps<typeof headingVariants> {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  animated?: boolean;
}

export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ className, size, weight, color, tracking, as: Component = "h1", animated, ...props }, ref) => (
    <Component
      ref={ref}
      className={cn(
        headingVariants({ size, weight, color, tracking, className }),
        animated && "animate-fade-in-up"
      )}
      {...props}
    />
  )
);

Heading.displayName = "Heading";
