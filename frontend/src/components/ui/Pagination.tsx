import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import type React from "react";
import { cn } from "@/lib/utils";

type PaginationItem = number | "ellipsis-left" | "ellipsis-right";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  className,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages || 1);
  const currentPage = clamp(page || 1, 1, safeTotal);
  const pages = getPaginationItems(currentPage, safeTotal, siblingCount);

  if (safeTotal <= 1) return null;

  const goToPage = (nextPage: number) => {
    const normalized = clamp(nextPage, 1, safeTotal);
    if (normalized !== currentPage) onPageChange(normalized);
  };

  return (
    <nav className={cn("mt-6 flex flex-wrap items-center justify-center gap-2", className)} aria-label="Phân trang">
      <PaginationButton
        disabled={currentPage === 1}
        onClick={() => goToPage(currentPage - 1)}
        aria-label="Trang trước"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Trước</span>
      </PaginationButton>

      {pages.map((item) =>
        typeof item === "number" ? (
          <PaginationButton
            key={item}
            active={item === currentPage}
            onClick={() => goToPage(item)}
            aria-label={`Trang ${item}`}
            aria-current={item === currentPage ? "page" : undefined}
            className="min-w-10 px-3"
          >
            {item}
          </PaginationButton>
        ) : (
          <span
            key={item}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-slate-400"
            aria-hidden="true"
          >
            <MoreHorizontal className="h-4 w-4" />
          </span>
        )
      )}

      <PaginationButton
        disabled={currentPage === safeTotal}
        onClick={() => goToPage(currentPage + 1)}
        aria-label="Trang sau"
      >
        <span className="hidden sm:inline">Sau</span>
        <ChevronRight className="h-4 w-4" />
      </PaginationButton>
    </nav>
  );
}

function PaginationButton({
  active,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-200",
        active
          ? "border-primary-500 bg-primary-600 text-white shadow-sm shadow-blue-600/15"
          : "border-slate-200 bg-white text-slate-700 hover:border-primary-200 hover:bg-blue-50 hover:text-primary-700",
        "disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-slate-50",
        className
      )}
      {...props}
    />
  );
}

function getPaginationItems(page: number, totalPages: number, siblingCount: number): PaginationItem[] {
  const totalNumbers = siblingCount * 2 + 5;
  if (totalPages <= totalNumbers) {
    return range(1, totalPages);
  }

  const leftSibling = Math.max(page - siblingCount, 1);
  const rightSibling = Math.min(page + siblingCount, totalPages);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < totalPages - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftRange = range(1, 3 + siblingCount * 2);
    return [...leftRange, "ellipsis-right", totalPages];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightRange = range(totalPages - (2 + siblingCount * 2), totalPages);
    return [1, "ellipsis-left", ...rightRange];
  }

  const middleRange = range(leftSibling, rightSibling);
  return [1, "ellipsis-left", ...middleRange, "ellipsis-right", totalPages];
}

function range(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
