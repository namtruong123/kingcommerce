import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const subheadingVariants = cva("font-semibold text-text", {
  variants: {
    size: {
      lg: "text-2xl",
      md: "text-xl",
      sm: "text-lg",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export interface SubheadingProps
  extends React.HTMLAttributes<HTMLHeadingElement>,
    VariantProps<typeof subheadingVariants> {}

export const Subheading = React.forwardRef<HTMLHeadingElement, SubheadingProps>(
  ({ className, size, ...props }, ref) => (
    <h2
      ref={ref}
      className={cn(subheadingVariants({ size, className }))}
      {...props}
    />
  )
);

Subheading.displayName = "Subheading";
