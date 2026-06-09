import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-0 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-primary-600 text-white shadow-sm shadow-blue-600/15 hover:-translate-y-0.5 hover:bg-primary-700 hover:shadow-hp-lifted active:translate-y-0 active:bg-primary-800 focus-visible:ring-primary-600",
        secondary:
          "bg-accent-500 text-white shadow-sm shadow-orange-500/15 hover:-translate-y-0.5 hover:bg-accent-600 active:translate-y-0 active:bg-accent-700 focus-visible:ring-accent-500",
        outline:
          "border border-primary-200 bg-white text-primary-700 hover:border-primary-500 hover:bg-primary-50 active:bg-primary-100 focus-visible:ring-primary-600 dark:bg-slate-900",
        ghost:
          "text-primary-700 hover:bg-primary-50 active:bg-primary-100 focus-visible:ring-primary-600 dark:text-primary-300 dark:hover:bg-slate-800",
        danger:
          "bg-error text-white hover:bg-red-600 active:bg-red-700 focus-visible:ring-error",
        success:
          "bg-success text-white hover:bg-green-600 active:bg-green-700 focus-visible:ring-success",
      },
      size: {
        xs: "h-8 px-2.5 text-xs",
        sm: "h-9 px-3 text-sm",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-base",
        xl: "h-12 px-6 text-base",
        icon: "h-10 w-10 p-0",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
      fullWidth: false,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, loading, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, fullWidth, className }))}
      disabled={loading || disabled}
      {...props}
    >
      {loading && (
        <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {props.children}
    </button>
  )
);

Button.displayName = "Button";
