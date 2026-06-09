"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles, X, ZoomIn } from "lucide-react";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
  discount?: number;
  highlights?: string[];
}

export const ProductImageGallery: React.FC<ProductImageGalleryProps> = ({
  images,
  productName,
  discount,
  highlights = [],
}) => {
  const { language, t } = useLocalization();
  const galleryImages = useMemo(
    () => Array.from(new Set(images.filter(Boolean))).slice(0, 12),
    [images]
  );
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const selectedImage = galleryImages[selectedImageIndex] || "/placeholder.png";
  const visibleHighlights = highlights.length
    ? highlights.slice(0, 5)
    : [
        "Hàng chính hãng Huy Phát, kiểm tra trước khi giao",
        "Tư vấn đúng nhu cầu cho cá nhân, văn phòng và dự án",
        "Hỗ trợ xuất hóa đơn VAT và báo giá theo số lượng",
      ];

  useEffect(() => {
    setSelectedImageIndex(0);
    setIsZoomed(false);
  }, [galleryImages]);

  const nextImage = () => {
    setSelectedImageIndex((prev) => (prev + 1) % galleryImages.length);
    setIsZoomed(false);
  };

  const prevImage = () => {
    setSelectedImageIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
    setIsZoomed(false);
  };

  const scrollThumbnails = (direction: "left" | "right") => {
    thumbnailsRef.current?.scrollBy({
      left: direction === "left" ? -280 : 280,
      behavior: "smooth",
    });
  };

  const openPreview = () => {
    setIsZoomed(false);
    setIsPreviewOpen(true);
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    const touch = event.touches[0];
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (galleryImages.length <= 1 || touchStartX.current === null || touchStartY.current === null) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStartX.current;
    const deltaY = touch.clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(deltaX) < 44 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2) return;
    if (deltaX < 0) nextImage();
    else prevImage();
  };

  useEffect(() => {
    if (!isPreviewOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPreviewOpen(false);
      }

      if (event.key === "ArrowRight" && galleryImages.length > 1) {
        nextImage();
      }

      if (event.key === "ArrowLeft" && galleryImages.length > 1) {
        prevImage();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPreviewOpen, galleryImages.length]);

  return (
    <section className="rounded-xl border border-blue-100 bg-white p-2.5 shadow-sm md:rounded-md md:border-slate-200 md:p-3">
      <div className="relative overflow-hidden rounded-xl border border-slate-100 bg-slate-50 md:rounded-md">
        {discount ? (
          <div className="absolute right-3 top-3 z-10 rounded-sm bg-[#ff9418] px-2 py-1 text-xs font-extrabold text-white">
            -{discount}%
          </div>
        ) : null}

        <div className="grid gap-2 p-2 md:min-h-[460px] md:grid-cols-[minmax(420px,1fr)_240px] md:items-stretch md:gap-3 md:p-3">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative flex aspect-square min-h-[280px] items-center justify-center overflow-hidden rounded-xl bg-white md:min-h-[420px] md:rounded-md"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <Image
              src={selectedImage}
              alt={localizeCatalogText(productName, language)}
              fill
              className={`cursor-zoom-in object-contain p-2.5 transition-transform duration-500 md:p-2 ${
                isZoomed ? "scale-150" : "scale-100"
              }`}
              onClick={openPreview}
              priority
              sizes="(min-width: 1024px) 620px, 100vw"
            />

            <button
              type="button"
              aria-label="Phóng to ảnh"
              onClick={openPreview}
              className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-[#4169e1] hover:text-[#4169e1] md:bottom-3 md:right-3 md:rounded-md"
            >
              <ZoomIn className="h-5 w-5" />
            </button>

            {galleryImages.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={prevImage}
                  className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm transition hover:border-[#4169e1] hover:text-[#4169e1] md:left-3 md:rounded-md"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Ảnh sau"
                  onClick={nextImage}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm transition hover:border-[#4169e1] hover:text-[#4169e1] md:right-3 md:rounded-md"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            ) : null}
          </motion.div>

          <div className="flex max-h-[160px] flex-col rounded-xl border border-blue-100 bg-blue-50 p-3 md:h-full md:max-h-[420px] md:min-h-[240px] md:rounded-md">
            <div className="flex shrink-0 items-center gap-2 text-sm font-extrabold text-[#4169e1]">
              <Sparkles className="h-4 w-4" />
              {t("product.highlights", "Highlights")}
            </div>
            <ul className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 text-sm font-semibold leading-5 text-slate-700">
              {visibleHighlights.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4169e1]" />
                  <span>{localizeCatalogText(item, language)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {galleryImages.length > 1 ? (
        <div className="mt-2 grid grid-cols-[34px_minmax(0,1fr)_34px] items-center gap-2 md:mt-3">
          <button
            type="button"
            aria-label="Cuộn ảnh sang trái"
            onClick={() => scrollThumbnails("left")}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-[#4169e1] hover:text-[#4169e1] md:h-10 md:w-10 md:rounded-md"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div
            ref={thumbnailsRef}
            className="flex min-w-0 snap-x gap-2 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
          <button
            type="button"
            onClick={() => setSelectedImageIndex(0)}
            className={`flex h-14 min-w-20 snap-start flex-col items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition md:h-16 md:min-w-24 md:rounded-md md:text-xs ${
              selectedImageIndex === 0
                ? "border-[#4169e1] bg-blue-50 text-[#4169e1]"
                : "border-slate-200 bg-white text-slate-600 hover:border-blue-200"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            {t("product.featured", "Featured")}
          </button>
          {galleryImages.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => {
                setSelectedImageIndex(index);
                setIsZoomed(false);
              }}
              className={`relative h-14 min-w-14 snap-start overflow-hidden rounded-lg border bg-white transition md:h-16 md:min-w-16 md:rounded-md ${
                selectedImageIndex === index
                  ? "border-[#4169e1] ring-2 ring-blue-100"
                  : "border-slate-200 hover:border-blue-200"
              }`}
            >
              <Image src={image} alt={`${productName} ${index + 1}`} fill className="object-contain p-1" sizes="64px" />
            </button>
          ))}
          </div>
          <button
            type="button"
            aria-label="Cuộn ảnh sang phải"
            onClick={() => scrollThumbnails("right")}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-[#4169e1] hover:text-[#4169e1] md:h-10 md:w-10 md:rounded-md"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      ) : null}

      {isPreviewOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm" role="dialog" aria-modal="true">
          <button className="absolute inset-0 cursor-zoom-out" onClick={() => setIsPreviewOpen(false)} aria-label="Đóng ảnh phóng to" />

          <div className="relative z-10 flex h-[90vh] w-full max-w-6xl items-center justify-center rounded-md bg-white p-3 shadow-2xl">
            <button
              type="button"
              aria-label="Đóng"
              onClick={() => setIsPreviewOpen(false)}
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-red-200 hover:text-red-600"
            >
              <X className="h-5 w-5" />
            </button>

          <div className="relative h-full w-full" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
              <Image src={selectedImage} alt={localizeCatalogText(productName, language)} fill className="object-contain p-4" sizes="100vw" priority />
            </div>

            {galleryImages.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={prevImage}
                  className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-[#4169e1] hover:text-[#4169e1]"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  aria-label="Ảnh sau"
                  onClick={nextImage}
                  className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-[#4169e1] hover:text-[#4169e1]"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
};
