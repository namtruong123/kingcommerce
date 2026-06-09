import React from "react";
import { cn } from "@/lib/utils";

export interface LoadingProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
}

export const Loading: React.FC<LoadingProps> = ({ className, label = "Đang tải...", ...props }) => {
  return (
    <div className={cn("flex items-center justify-center gap-2 text-sm font-semibold text-slate-600", className)} {...props}>
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      <span>{label}</span>
    </div>
  );
};
