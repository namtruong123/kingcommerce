import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const captionVariants = cva("font-medium text-text-muted", {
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

export interface CaptionProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof captionVariants> {}

export const Caption = React.forwardRef<HTMLSpanElement, CaptionProps>(
  ({ className, size, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(captionVariants({ size, className }))}
      {...props}
    />
  )
);

Caption.displayName = "Caption";
