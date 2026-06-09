import React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  count?: number;
  variant?: "text" | "circle" | "rect";
}

export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, count = 1, variant = "rect", ...props }, ref) => {
    if (count > 1) {
      return (
        <div ref={ref} className="space-y-3" {...props}>
          {Array.from({ length: count }).map((_, i) => (
            <Skeleton key={i} variant={variant} />
          ))}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={cn(
          "animate-pulse bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200",
          variant === "circle" && "rounded-full w-10 h-10",
          variant === "text" && "rounded-md h-4 w-full",
          variant === "rect" && "rounded-lg h-32 w-full",
          className
        )}
        {...props}
      />
    );
  }
);

Skeleton.displayName = "Skeleton";
