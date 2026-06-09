"use client";

import React from "react";
import Link from "next/link";
import { BadgeCheck, ChevronRight, Home, PackageCheck, ReceiptText, ShieldCheck, Truck } from "lucide-react";
import { useProduct, useRelatedProducts } from "@/hooks/useProducts";
import { Product, ProductVariant } from "@/services/product.service";
import { ProductImageGallery } from "@/components/products/ProductImageGallery";
import { ProductInfo } from "@/components/products/ProductInfo";
import { ProductPriceBox } from "@/components/products/ProductPriceBox";
import { ProductVariantSelector } from "@/components/products/ProductVariantSelector";
import { ProductSpecifications } from "@/components/products/ProductSpecifications";
import { ProductDescription } from "@/components/products/ProductDescription";
import { ProductReviews } from "@/components/products/ProductReviews";
import { RelatedProductsCarousel } from "@/components/products/RelatedProductsCarousel";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface ProductDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { id } = React.use(params);
  const { data: product, isLoading, error } = useProduct(id);
  const { data: relatedProducts, isLoading: isRelatedLoading } = useRelatedProducts(id, 8);
  const [selectedVariant, setSelectedVariant] = React.useState<ProductVariant | null>(null);
  const [previewVariant, setPreviewVariant] = React.useState<ProductVariant | null>(null);
  const { formatCurrency, language, t } = useLocalization();

  React.useEffect(() => {
    setSelectedVariant(null);
    setPreviewVariant(null);
  }, [product?.id]);

  const displayProduct = React.useMemo(
    () => (product ? applySelectedVariant(product, selectedVariant, previewVariant) : null),
    [product, previewVariant, selectedVariant]
  );

  React.useEffect(() => {
    if (!product || !displayProduct || typeof window === "undefined") return;

    const chatProduct = {
      kind: "product",
      productId: product.id,
      productVariantId: selectedVariant?.id ?? null,
      title: displayProduct.name,
      subtitle: [displayProduct.brand, displayProduct.productCode].filter(Boolean).join(" - "),
      image: displayProduct.image || displayProduct.thumbnail,
      priceText: formatCurrency(displayProduct.price),
      href: displayProduct.slug ? `/san-pham/${displayProduct.slug}` : `/san-pham/${displayProduct.id}`,
      productCode: displayProduct.productCode,
      brand: displayProduct.brand,
      category: displayProduct.category,
      stockText: displayProduct.stock > 0 ? t("product.stockCount", "In stock: {count} products", { count: displayProduct.stock }) : t("product.preorder", "Preorder available"),
      specs: displayProduct.specs,
      description: displayProduct.description,
      bullets: buildChatProductBullets(displayProduct),
    };

    window.sessionStorage.setItem("kingcommerce-support-chat-product", JSON.stringify(chatProduct));
    window.dispatchEvent(
      new CustomEvent("kingcommerce:chat-product", {
        detail: chatProduct,
      })
    );
  }, [displayProduct, formatCurrency, product, selectedVariant?.id]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f5f5]">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-3">
          <div className="rounded-md border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="mb-4 text-3xl font-extrabold text-slate-950">{t("product.notFoundTitle", "Product not found")}</h1>
            <p className="mb-6 text-sm font-medium text-slate-500">{t("product.notFoundDesc", "This product no longer exists or has been removed.")}</p>
            <Link href="/san-pham">
              <Button variant="primary">{t("product.backToList", "Back to product list")}</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f5]">
      <Navbar />

      <main className="flex flex-1 flex-col">
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-3 py-3 md:px-4">
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold">
              <Home className="h-4 w-4 shrink-0 text-slate-700" />
              <Link href="/" className="shrink-0 text-[#4169e1] hover:underline">
                {t("nav.home", "Home")}
              </Link>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              <Link href="/san-pham" className="shrink-0 text-[#4169e1] hover:underline">
                {t("nav.products", "Products")}
              </Link>
              {product?.category ? (
                <>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="hidden shrink-0 text-slate-500 sm:inline">{localizeCatalogText(product.category, language)}</span>
                </>
              ) : null}
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate text-slate-500">{isLoading ? t("common.loading") : localizeCatalogText(product?.name, language)}</span>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-7xl flex-1 px-2.5 py-4 pb-28 md:px-4 md:py-5 md:pb-5">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
              <div className="space-y-4">
                <Skeleton className="h-32 rounded-md" />
                <Skeleton className="h-[520px] rounded-md" />
              </div>
              <Skeleton className="h-[640px] rounded-md" />
            </div>
          ) : product && displayProduct ? (
            <>
              <ProductSeoJsonLd product={displayProduct} />
              <ProductInfo product={displayProduct} />

              <div className="mt-3 grid grid-cols-1 gap-3 md:mt-4 md:gap-4 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_440px]">
                <div className="space-y-4">
                  <ProductImageGallery
                    images={getProductImages(displayProduct)}
                    productName={localizeCatalogText(displayProduct.name, language)}
                    discount={displayProduct.discount ?? displayProduct.discountPercent}
                    highlights={getProductHighlights(displayProduct, language, t)}
                  />
                  <CommitmentStrip />
                  <ProductSpecifications product={displayProduct} />
                </div>

                <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
                  <ProductPriceBox product={displayProduct} productVariantId={selectedVariant?.id}>
                    {(product.variants || []).some((variant) => (variant.optionValues?.length || 0) > 0) ? (
                      <ProductVariantSelector product={product} onVariantChange={setSelectedVariant} onVariantPreview={setPreviewVariant} embedded />
                    ) : null}
                  </ProductPriceBox>
                  <StoreStock product={displayProduct} />
                </div>
              </div>

              <div className="mt-5 space-y-5">
                <ProductDescription product={displayProduct} />
                <ProductReviews product={displayProduct} />
              </div>

              <RelatedProductsCarousel products={relatedProducts || []} isLoading={isRelatedLoading} />
            </>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function getProductImages(product: Product) {
  const images = [
    product.image,
    ...(product.galleryImages || []),
    ...(product.images || []),
    product.thumbnail,
  ].filter(Boolean) as string[];

  return images.length ? images : ["/placeholder.png"];
}

function ProductSeoJsonLd({ product }: { product: Product }) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const productUrl = `${siteUrl}/san-pham/${product.slug || product.id}`;
  const image = product.image || product.thumbnail || product.galleryImages?.[0] || "/images/hp-electronics-logo.png";
  const absoluteImage = image.startsWith("http") ? image : `${siteUrl}${image}`;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.productCode || product.id,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    category: product.category,
    image: [absoluteImage],
    description: cleanHtmlText(product.description || product.specs || product.name),
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "VND",
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "Huy Phát Electronics",
      },
    },
    aggregateRating: product.rating
      ? {
          "@type": "AggregateRating",
          ratingValue: product.rating,
          reviewCount: Math.max(product.reviewCount || 1, 1),
        }
      : undefined,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Sản phẩm", item: `${siteUrl}/san-pham` },
      { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
    </>
  );
}

function applySelectedVariant(product: Product, variant: ProductVariant | null, previewVariant?: ProductVariant | null): Product {
  if (!variant) {
    return previewVariant?.image
      ? { ...product, image: previewVariant.image }
      : product;
  }

  const originalPrice = variant.originalPrice ?? product.originalPrice;
  const discountPercent = originalPrice && originalPrice > variant.price
    ? Math.round(((originalPrice - variant.price) / originalPrice) * 100)
    : product.discountPercent;

  return {
    ...product,
    price: variant.price,
    originalPrice,
    discountPercent,
    stock: variant.stock,
    image: variant.image || product.image,
    productCode: variant.sku || product.productCode,
  };
}

function buildChatProductBullets(product: Product) {
  const specs = (product.specifications || [])
    .slice(0, 3)
    .map((item) => `${item.name}: ${item.value}`);
  const options = (product.options || [])
    .slice(0, 2)
    .map((option) => `${option.displayName || option.name}: ${option.values.map((item) => item.displayValue || item.value).slice(0, 4).join(", ")}`);
  return [...specs, ...options].filter(Boolean).slice(0, 4);
}

function getProductHighlights(product: Product, language: ReturnType<typeof useLocalization>["language"], t: ReturnType<typeof useLocalization>["t"]) {
  const specHighlights = getSpecHighlightItems(product.specs || "");

  const attributeHighlights = product.attributes?.slice(0, 4).map((item) => `${item.name}: ${item.value}`) || [];
  const baseHighlights = attributeHighlights.length ? attributeHighlights : specHighlights;

  return [
    ...baseHighlights,
    product.brand ? t("product.brandDistributed", "Brand {brand}, distributed by Huy Phat", { brand: product.brand }) : t("product.distributedBy", "Distributed by Huy Phat"),
    product.stock > 0 ? t("product.reserveStock", "In stock, reservation support before visiting") : t("product.preorderSupport", "Preorder support when temporarily out of stock"),
  ].slice(0, 5);
}

function getSpecHighlightItems(specs: string) {
  if (!specs.trim()) return [];

  const tableRows = Array.from(specs.matchAll(/<tr[\s\S]*?<\/tr>/gi))
    .map((rowMatch) => {
      const cells = Array.from(rowMatch[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi))
        .map((cellMatch) => cleanHtmlText(cellMatch[1]))
        .filter(Boolean);

      if (cells.length >= 2) {
        return `${cells[0]}: ${cells.slice(1).join(" ")}`;
      }

      return cells[0] || "";
    })
    .filter(Boolean);

  if (tableRows.length) {
    return tableRows.slice(0, 4);
  }

  return specs
    .split("|")
    .map((item) => cleanHtmlText(item))
    .filter(Boolean)
    .filter((item) => !/^thông số kỹ thuật$/i.test(item))
    .slice(0, 4);
}

function cleanHtmlText(value: string) {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&Ocirc;/g, "Ô")
    .replace(/&ocirc;/g, "ô")
    .replace(/&Atilde;/g, "Ã")
    .replace(/&atilde;/g, "ã")
    .replace(/&iacute;/g, "í")
    .replace(/&agrave;/g, "à")
    .replace(/&acirc;/g, "â")
    .replace(/&aacute;/g, "á")
    .replace(/&eacute;/g, "é")
    .replace(/&ecirc;/g, "ê")
    .replace(/\s+/g, " ")
    .trim();
}

function formatCurrency(value: number) {
  return `${value.toLocaleString("vi-VN")}đ`;
}

function CommitmentStrip() {
  const { t } = useLocalization();
  const items = [
    { icon: <PackageCheck className="h-5 w-5" />, text: "Mới, đúng mô tả, đầy đủ phụ kiện theo sản phẩm" },
    { icon: <ShieldCheck className="h-5 w-5" />, text: "Bảo hành theo chính sách Huy Phát và nhà sản xuất" },
    { icon: <ReceiptText className="h-5 w-5" />, text: "Hỗ trợ hóa đơn VAT, báo giá dự án và đại lý" },
    { icon: <Truck className="h-5 w-5" />, text: "Giao hàng toàn quốc, hỗ trợ kiểm tra trước khi nhận" },
  ];

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-lg font-extrabold text-slate-950">{t("product.commitment.title", "Product commitment")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.text} className="flex gap-2 rounded-md border border-slate-200 p-3">
            <span className="text-[#4169e1]">{item.icon}</span>
            <p className="text-sm font-semibold leading-5 text-slate-700">{t(`product.commitment.item${items.indexOf(item) + 1}`, item.text)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StoreStock({ product }: { product: Product }) {
  const { t } = useLocalization();
  const stores = [
    t("product.store.hcm", "Huy Phat warehouse, Ho Chi Minh City"),
    t("product.store.fastDelivery", "Fast inner-city delivery support"),
    t("product.store.projectConsulting", "Project configuration consulting"),
  ];

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-extrabold text-slate-950">{t("product.storeStockTitle", "Check store availability")}</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            {product.stock > 0 ? t("product.readyStock", "{count} products ready to process", { count: product.stock }) : t("product.preorderProcessing", "Product is available for preorder")}
          </p>
        </div>
        <span className="rounded-md border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700">TP. HCM</span>
      </div>

      <div className="mt-3 space-y-2">
        {stores.map((store) => (
          <div key={store} className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
            <BadgeCheck className="h-4 w-4 text-emerald-600" />
            {store}
          </div>
        ))}
      </div>
    </section>
  );
}
