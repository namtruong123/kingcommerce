"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Product } from "@/services/product.service";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogHtml } from "@/lib/i18n/catalog-localization";

interface ProductDescriptionProps {
  product: Product;
}

type ProductTab = "overview" | "description";

export const ProductDescription: React.FC<ProductDescriptionProps> = ({ product }) => {
  const { language, t } = useLocalization();
  const overviewHtml = sanitizeRichHtml(product.overviewHtml?.trim() || extractOverviewHtml(product.description || ""));
  const descriptionContent = sanitizeRichHtml(stripOverviewHtml(product.description || "").trim());
  const normalizedOverviewHtml = useMemo(() => normalizeRichHtmlMediaSources(overviewHtml), [overviewHtml]);
  const normalizedDescriptionContent = useMemo(() => normalizeRichHtmlMediaSources(descriptionContent), [descriptionContent]);
  const localizedOverviewHtml = useMemo(() => localizeCatalogHtml(normalizedOverviewHtml, language), [normalizedOverviewHtml, language]);
  const localizedDescriptionContent = useMemo(() => localizeCatalogHtml(normalizedDescriptionContent, language), [normalizedDescriptionContent, language]);
  const tabs = useMemo(
    () => [
      overviewHtml ? { id: "overview" as const, label: t("product.overview", "Overview") } : null,
      descriptionContent ? { id: "description" as const, label: t("product.description", "Product description") } : null,
    ].filter((tab): tab is { id: ProductTab; label: string } => Boolean(tab)),
    [overviewHtml, descriptionContent, t]
  );
  const [activeTab, setActiveTab] = useState<ProductTab>("overview");
  const selectedTab = tabs.some((tab) => tab.id === activeTab) ? activeTab : tabs[0]?.id;

  if (!tabs.length) {
    return null;
  }

  return (
    <section className="product-detail-tabs overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
      <div className="inner-tabs-link flex w-full overflow-x-auto border-b border-slate-200 bg-white">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`tablink min-w-[160px] flex-1 border-b-2 px-4 py-3 text-center text-sm font-extrabold transition md:text-base ${
              selectedTab === tab.id
                ? "active border-[#a5a2a2] text-slate-950"
                : "border-[#dfdfdf] text-slate-700 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="tabcontent bg-white px-4 py-6 text-slate-800 md:px-8 md:py-8">
        {selectedTab === "overview" ? (
          <RichContent html={localizedOverviewHtml} fallbackImage={getProductFallbackImage(product)} />
        ) : null}

        {selectedTab === "description" ? (
          <RichContent html={localizedDescriptionContent} fallbackImage={getProductFallbackImage(product)} />
        ) : null}
      </div>

      <style jsx global>{`
        .product-rich-content .tabcontent.overview {
          display: block !important;
          padding: 0;
        }

        .product-rich-content .section {
          margin: 30px 0;
        }

        .product-rich-content .overview-image-with-text__container {
          width: 100%;
        }

        .product-rich-content .overview-image-with-text__wrapper {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 34px;
          align-items: center;
        }

        .product-rich-content .overview-image-with-text__wrapper.reverse .overview-image-with-text__image-wrapper {
          order: 2;
        }

        .product-rich-content .overview-image-with-text__wrapper.reverse .overview-image-with-text__content-wrapper {
          order: 1;
        }

        .product-rich-content .overview-image-with-text__image-wrapper {
          overflow: hidden;
          background: #f8fafc;
          min-height: 260px;
        }

        .product-rich-content .overview-image-with-text__image-wrapper.ratio-16-9 {
          aspect-ratio: 16 / 9;
        }

        .product-rich-content .overview-image-with-text__image-wrapper.ratio-4-3 {
          aspect-ratio: 4 / 3;
        }

        .product-rich-content .overview-image-with-text__image-wrapper.ratio-3-2 {
          aspect-ratio: 3 / 2;
        }

        .product-rich-content .overview-image-with-text__image-wrapper.ratio-1-1 {
          aspect-ratio: 1 / 1;
        }

        .product-rich-content .overview-image-with-text__image-wrapper img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center;
          background: #ffffff;
        }

        .product-rich-content .product-rich-content__fallback-image {
          padding: 18px;
          object-fit: contain !important;
          background: #ffffff;
        }

        .product-rich-content .overview-image-with-text__image-wrapper.ratio-auto img {
          height: auto;
          object-fit: contain;
        }

        .product-rich-content .overview-image-with-text__content-list {
          max-width: 560px;
        }

        .product-rich-content .heading.h3,
        .product-rich-content h3 {
          margin: 0 0 12px;
          color: #1f2937;
          font-size: 28px;
          font-weight: 800;
          line-height: 1.25;
        }

        .product-rich-content p {
          margin: 0 0 14px;
          color: #334155;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.85;
          text-align: justify;
        }

        .product-rich-content > p:first-child {
          white-space: pre-wrap;
        }

        @media (max-width: 990px) {
          .product-rich-content .overview-image-with-text__wrapper,
          .product-rich-content .overview-image-with-text__wrapper.reverse {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .product-rich-content .overview-image-with-text__wrapper.reverse .overview-image-with-text__image-wrapper,
          .product-rich-content .overview-image-with-text__wrapper.reverse .overview-image-with-text__content-wrapper {
            order: initial;
          }

          .product-rich-content .heading.h3,
          .product-rich-content h3 {
            font-size: 20px;
          }
        }
      `}</style>
    </section>
  );
};

function RichContent({ html, fallbackImage }: { html: string; fallbackImage?: string }) {
  const safeHtml = sanitizeRichHtml(html);
  const containsHtml = /<\/?[a-z][\s\S]*>/i.test(safeHtml);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containsHtml || !contentRef.current) return;

    const images = Array.from(contentRef.current.querySelectorAll("img"));
    images.forEach((image) => {
      image.loading = "lazy";
      image.decoding = "async";
      image.referrerPolicy = "no-referrer";
      if (!image.getAttribute("src") && fallbackImage) {
        image.setAttribute("src", fallbackImage);
      }
      image.onerror = () => {
        if (fallbackImage && image.getAttribute("src") !== fallbackImage) {
          image.setAttribute("src", fallbackImage);
          image.classList.add("product-rich-content__fallback-image");
        }
      };
    });
  }, [containsHtml, fallbackImage, safeHtml]);

  if (containsHtml) {
    return (
      <div
        ref={contentRef}
        className="product-rich-content max-w-none text-sm leading-7 text-slate-700"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    );
  }

  return <p className="whitespace-pre-wrap text-sm font-medium leading-7 text-slate-700">{safeHtml}</p>;
}

function extractOverviewHtml(html: string) {
  const match = html.match(/<div[^>]*class=["'][^"']*tabcontent[^"']*overview[^"']*["'][^>]*>[\s\S]*<\/div>/i);
  return match?.[0]?.trim() || "";
}

function stripOverviewHtml(html: string) {
  const overview = extractOverviewHtml(html);
  return overview ? html.replace(overview, "").trim() : html;
}

function normalizeRichHtmlMediaSources(html: string) {
  return (html || "")
    .replace(/\s(src|href)\s*=\s*(["'])(?:https?:\/\/[^"']+)?(\/uploads\/[^"']+)\2/gi, (_match, attr: string, quote: string, src: string) => {
      return ` ${attr}=${quote}${src}${quote}`;
    })
    .replace(/\s(src|href)\s*=\s*(["'])(uploads\/[^"']+)\2/gi, (_match, attr: string, quote: string, src: string) => {
      return ` ${attr}=${quote}/${src}${quote}`;
    });
}

function sanitizeRichHtml(html: string) {
  return (html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*[^\s>]+/gi, "")
    .replace(/\s+(href|src)\s*=\s*"javascript:[^"]*"/gi, "")
    .replace(/\s+(href|src)\s*=\s*'javascript:[^']*'/gi, "");
}

function getProductFallbackImage(product: Product) {
  return product.image || product.thumbnail || product.galleryImages?.[0] || product.images?.[0] || "/placeholder.png";
}
