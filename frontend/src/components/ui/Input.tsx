import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, icon, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-semibold text-text">
          {label}
          {props.required && <span className="text-error ml-1">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3 flex h-5 w-5 items-center justify-center text-text-muted">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          className={cn(
            "flex h-11 w-full rounded-xl border border-border bg-bg-light px-3 py-2 text-sm font-medium text-text placeholder:text-text-light transition-all duration-200 dark:bg-slate-900",
            "focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100",
            error && "border-error focus:border-error focus:ring-red-100",
            Boolean(icon) && "pl-10",
            className
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs font-medium text-error">{error}</p>}
      {helperText && <p className="text-xs text-text-light">{helperText}</p>}
    </div>
  )
);

Input.displayName = "Input";
