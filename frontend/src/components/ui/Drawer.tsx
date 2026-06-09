import React, { ReactNode, useEffect } from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  position?: "left" | "right";
  closeButton?: boolean;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  position = "right",
  closeButton = true,
}) => {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 animate-fade-in"
        onClick={() => onOpenChange(false)}
      />
      <div
        className={cn(
          "fixed top-0 z-50 h-full w-full max-w-sm flex flex-col bg-bg-light shadow-2xl transition-transform duration-300 animate-slide-up",
          position === "left" ? "left-0" : "right-0"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-6">
          <div>
            {title && <h2 className="text-xl font-bold text-text">{title}</h2>}
            {description && (
              <p className="mt-1 text-sm text-text-muted">{description}</p>
            )}
          </div>
          {closeButton && (
            <button
              onClick={() => onOpenChange(false)}
              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="border-t border-border p-6 flex gap-3 justify-end">
            {footer}
          </div>
        )}
      </div>
    </>
  );
};

Drawer.displayName = "Drawer";
