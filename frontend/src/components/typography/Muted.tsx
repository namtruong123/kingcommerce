import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const mutedVariants = cva("font-normal text-text-light", {
  variants: {
    size: {
      lg: "text-sm",
      md: "text-xs",
      sm: "text-xs",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export interface MutedProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof mutedVariants> {}

export const Muted = React.forwardRef<HTMLSpanElement, MutedProps>(
  ({ className, size, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(mutedVariants({ size, className }))}
      {...props}
    />
  )
);

Muted.displayName = "Muted";
