"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AdminLayoutComponent } from "@/layouts/AdminLayout";
import { hasPermission } from "@/lib/permissions";
import { AdminBrand, AdminCategory, AdminProduct, AdminProductSearchLog, ProductDataNormalizeResult, ProductExcelImportBatch, ProductExcelImportResult, ProductPayload, ProductQualityReport, ProductSpecification, ProductVariant, adminService } from "@/services/admin.service";
import { useAuthStore } from "@/stores/auth.store";
import { ProductCard } from "@/components/ecommerce/ProductCard";
import { AlertTriangle, CheckCircle2, Download, Edit, Eye, FileSpreadsheet, ImagePlus, Layers3, Plus, Save, Search, Sparkles, Trash2, UploadCloud, X } from "lucide-react";

const CkRichTextEditor = dynamic(() => import("@/components/admin/CkRichTextEditor"), {
  ssr: false,
  loading: () => <div className="min-h-72 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-500">Đang tải trình soạn thảo...</div>,
});

const emptyForm: ProductPayload = {
  name: "",
  slug: "",
  productCode: "",
  shortDescription: "",
  description: "",
  image: "",
  originalPrice: null,
  rating: null,
  reviewCount: 0,
  soldCount: 0,
  badge: "",
  status: "active",
  categoryId: "",
  brandId: "",
  galleryImages: [],
  options: [],
  variants: [createDefaultVariant()],
  specifications: [],
};

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")} ₫`;

const parseCurrencyInput = (value: string) => {
  const normalized = value.replace(/[^\d]/g, "");
  return normalized ? Number(normalized) : 0;
};

type QuickEditVariantForm = {
  id?: string;
  label: string;
  sku: string;
  price: string;
  originalPrice: string;
  isDefault: boolean;
};

type QuickEditForm = {
  name: string;
  productCode: string;
  variants: QuickEditVariantForm[];
  sku: string;
  price: string;
  originalPrice: string;
};

const getDefaultVariant = (product: AdminProduct) =>
  product.variants?.find((variant) => variant.isDefault) || product.variants?.[0] || null;

const createQuickEditForm = (product: AdminProduct): QuickEditForm => {
  const variants = product.variants?.length ? product.variants : [];
  const variant = getDefaultVariant(product);
  return {
    name: product.name || "",
    productCode: product.productCode || "",
    sku: variant?.sku || product.productCode || "",
    price: String(variant?.price ?? product.price ?? 0),
    originalPrice: variant?.originalPrice || product.originalPrice ? String(variant?.originalPrice ?? product.originalPrice ?? "") : "",
    variants: variants.map((variant, index) => ({
      id: variant.id,
      label: variant.name || variant.optionValues?.filter(Boolean).join(" / ") || `Phân loại ${index + 1}`,
      sku: variant.sku || product.productCode || "",
      price: String(variant.price ?? product.price ?? 0),
      originalPrice: variant.originalPrice || product.originalPrice ? String(variant.originalPrice ?? product.originalPrice ?? "") : "",
      isDefault: Boolean(variant.isDefault),
    })),
  };
};

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

const productExcelColumnGroups = [
  {
    title: "Thông tin cơ bản",
    columns: [
      { key: "ProductCode", label: "Mã sản phẩm" },
      { key: "Name", label: "Tên sản phẩm" },
      { key: "Slug", label: "Slug" },
      { key: "Category", label: "Danh mục" },
      { key: "Brand", label: "Thương hiệu" },
      { key: "Status", label: "Trạng thái" },
      { key: "Badge", label: "Nhãn/badge" },
    ],
  },
  {
    title: "Giá & kho",
    columns: [
      { key: "Price", label: "Giá bán" },
      { key: "OriginalPrice", label: "Giá gốc" },
      { key: "Stock", label: "Tồn kho" },
      { key: "Rating", label: "Đánh giá" },
      { key: "ReviewCount", label: "Số đánh giá" },
      { key: "SoldCount", label: "Đã bán" },
    ],
  },
  {
    title: "Ảnh & nội dung",
    columns: [
      { key: "Image", label: "Ảnh chính" },
      { key: "GalleryImages", label: "Gallery ảnh" },
      { key: "ShortDescription", label: "Mô tả ngắn/thông số card" },
      { key: "Description", label: "Mô tả chi tiết HTML" },
      { key: "OverviewHtml", label: "Tổng quan HTML" },
      { key: "OverviewJson", label: "Tổng quan JSON" },
    ],
  },
  {
    title: "Dữ liệu nâng cao",
    columns: [
      { key: "SpecificationsJson", label: "Thông số JSON" },
      { key: "OptionsJson", label: "Option JSON" },
      { key: "VariantsJson", label: "Phân loại/SKU JSON" },
    ],
  },
];

const allProductExcelColumns = productExcelColumnGroups.flatMap((group) => group.columns.map((column) => column.key));
const defaultProductExcelColumns = [
  "ProductCode",
  "Name",
  "Category",
  "Brand",
  "Price",
  "OriginalPrice",
  "Stock",
  "Status",
  "Badge",
  "Image",
  "ShortDescription",
  "SpecificationsJson",
  "VariantsJson",
];

const productExcelColumnPresets = [
  {
    key: "basic",
    label: "Cơ bản",
    description: "Mã, tên, slug, danh mục, thương hiệu, trạng thái.",
    columns: ["ProductCode", "Name", "Slug", "Category", "Brand", "Status", "Badge"],
  },
  {
    key: "price-stock",
    label: "Giá & kho",
    description: "Dùng để cập nhật nhanh giá, giá gốc, tồn kho và phân loại.",
    columns: ["ProductCode", "Name", "Price", "OriginalPrice", "Stock", "Status", "Badge", "VariantsJson"],
  },
  {
    key: "content",
    label: "Nội dung",
    description: "Ảnh, thông số, mô tả, tổng quan và dữ liệu SEO/nội dung.",
    columns: ["ProductCode", "Name", "Image", "GalleryImages", "ShortDescription", "Description", "OverviewHtml", "OverviewJson", "SpecificationsJson"],
  },
  {
    key: "variants",
    label: "Phân loại",
    description: "Option màu/kích thước và SKU từng biến thể.",
    columns: ["ProductCode", "Name", "OptionsJson", "VariantsJson", "Price", "OriginalPrice", "Stock"],
  },
];

const productExcelTemplateGuides = [
  {
    type: "minimal",
    title: "Dang moi toi thieu",
    description: "Chi can ma san pham, ten san pham va gia san pham. He thong tu gan danh muc/thuong hieu mac dinh neu file khong co.",
    required: "ProductCode + Name + Price",
  },
  {
    type: "full",
    title: "Đăng mới đầy đủ",
    description: "Dùng khi thêm sản phẩm mới hoặc cập nhật toàn bộ thông tin sản phẩm.",
    required: "ProductCode, Name, Category, Brand, Price, Stock",
  },
  {
    type: "price-stock",
    title: "Cập nhật giá/kho",
    description: "Chỉ ghi các cột có trong file, phù hợp chỉnh giá, tồn kho, VAT, trạng thái.",
    required: "ProductCode + cột cần sửa",
  },
  {
    type: "content",
    title: "Cập nhật nội dung",
    description: "Dùng để bổ sung ảnh, mô tả, thông số, overview và phân loại.",
    required: "ProductCode + cột nội dung",
  },
  {
    type: "price",
    title: "Cập nhật giá",
    description: "Chỉ sửa giá bán, giá niêm yết, badge/VAT hoặc giá trong VariantsJson.",
    required: "ProductCode + Price/OriginalPrice",
  },
  {
    type: "stock",
    title: "Cập nhật tồn kho",
    description: "Chỉ sửa tồn kho, trạng thái hoặc stock trong VariantsJson.",
    required: "ProductCode + Stock",
  },
  {
    type: "description",
    title: "Cập nhật mô tả",
    description: "Chỉ sửa thông số, mô tả, overview và dữ liệu mô tả HTML.",
    required: "ProductCode + cột mô tả",
  },
  {
    type: "images",
    title: "Cập nhật ảnh",
    description: "Chỉ sửa ảnh chính và gallery.",
    required: "ProductCode + Image/GalleryImages",
  },
  {
    type: "variants",
    title: "Cập nhật variant",
    description: "Chỉ sửa option và danh sách phân loại SKU.",
    required: "ProductCode + OptionsJson/VariantsJson",
  },
];

const productExcelImportModes = [
  { value: "upsert", label: "Tạo mới + cập nhật", description: "Có thì cập nhật, chưa có thì tạo mới." },
  { value: "create_only", label: "Chỉ tạo mới", description: "Dòng trùng ProductCode sẽ báo lỗi và không ghi." },
  { value: "update_only", label: "Chỉ cập nhật", description: "Dòng chưa có ProductCode trong hệ thống sẽ báo lỗi." },
  { value: "patch_non_empty", label: "Chỉ cập nhật cột có dữ liệu", description: "Ô trống không ghi đè dữ liệu cũ." },
];

function createDefaultVariant(source: Partial<ProductPayload> = {}): ProductVariant {
  const productCode = source.productCode?.trim();

  return {
    name: "Mặc định",
    sku: productCode ? `${productCode}-DEFAULT` : "",
    price: 0,
    originalPrice: source.originalPrice ?? null,
    stock: 0,
    image: source.image || "",
    isDefault: true,
    status: "active",
    optionValues: [],
  };
}

function normalizeSingleVariant(form: ProductPayload): ProductVariant {
  const current = form.variants?.[0] ?? createDefaultVariant(form);
  const productCode = form.productCode?.trim();

  return {
    ...createDefaultVariant(form),
    ...current,
    name: "Mặc định",
    sku: current.sku?.trim() || (productCode ? `${productCode}-DEFAULT` : ""),
    originalPrice: current.originalPrice ?? form.originalPrice ?? null,
    image: current.image || form.image,
    isDefault: true,
    status: current.status || "active",
    optionValues: [],
  };
}

const getPlainTextPreview = (value?: string) =>
  (value || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const slugifyText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);

const toSkuSegment = (value: string, fallback = "SP") =>
  slugifyText(value)
    .split("-")
    .filter(Boolean)
    .slice(0, 4)
    .map((part) => part.slice(0, 6))
    .join("-")
    .toUpperCase() || fallback;

const createQuickProductCode = (name: string, brand?: AdminBrand, category?: AdminCategory) => {
  const brandPart = toSkuSegment(brand?.slug || brand?.name || "HP", "HP").replace(/-/g, "");
  const categoryPart = toSkuSegment(category?.slug || category?.name || "SP", "SP").replace(/-/g, "").slice(0, 6);
  const namePart = toSkuSegment(name, "ITEM").replace(/-/g, "").slice(0, 10);
  return [brandPart, categoryPart, namePart].filter(Boolean).join("-");
};

const createQuickSpec = (name: string, brand?: AdminBrand, category?: AdminCategory) => {
  const productName = name.trim() || "sản phẩm";
  const brandName = brand?.name || "Huy Phát";
  const categoryName = category?.name || "phụ kiện";

  return [
    `Thương hiệu: ${brandName}`,
    `Nhóm hàng: ${categoryName}`,
    `Tên sản phẩm: ${productName}`,
    "Tình trạng: Hàng mới, chính hãng",
    "Bảo hành: Theo chính sách nhà phân phối",
  ].join(" | ");
};

const createQuickDescription = (name: string, brand?: AdminBrand, category?: AdminCategory) => {
  const productName = name.trim() || "Sản phẩm";
  const brandName = brand?.name || "Huy Phát";
  const categoryName = category?.name || "phụ kiện công nghệ";

  return `${productName} thuộc nhóm ${categoryName}, phù hợp cho nhu cầu bán lẻ, cửa hàng, văn phòng và dự án kỹ thuật. Sản phẩm được Huy Phát kiểm tra thông tin mã hàng, tồn kho và hỗ trợ tư vấn đúng chuẩn kết nối trước khi giao.`;
};

const quickProductTemplates = [
  {
    key: "cable",
    label: "Mẫu cáp kết nối",
    shortDescription: "Thương hiệu: Chính hãng | Chuẩn kết nối: HDMI/Type-C/DisplayPort | Chiều dài: Theo mã hàng | Bảo hành: Theo chính sách nhà phân phối",
    optionName: "Chiều dài",
    values: ["1M", "2M", "3M", "5M"],
  },
  {
    key: "converter",
    label: "Mẫu bộ chuyển đổi",
    shortDescription: "Thương hiệu: Chính hãng | Cổng vào/ra: Theo mã sản phẩm | Tính năng: Plug & Play | Nhu cầu: Văn phòng, phòng họp, kỹ thuật",
    optionName: "Chuẩn cổng",
    values: ["HDMI", "VGA", "Type-C"],
  },
  {
    key: "keyboardMouse",
    label: "Mẫu phím chuột",
    shortDescription: "Thương hiệu: Chính hãng | Kết nối: Có dây/không dây | Nhu cầu: Văn phòng, gaming, cửa hàng | Bảo hành: Theo chính sách nhà phân phối",
    optionName: "Phiên bản",
    values: ["Có dây", "Không dây"],
  },
  {
    key: "audio",
    label: "Mẫu âm thanh",
    shortDescription: "Thương hiệu: Chính hãng | Kết nối: Bluetooth/USB/3.5mm | Nhu cầu: Nghe nhạc, livestream, văn phòng | Bảo hành: Theo chính sách nhà phân phối",
    optionName: "Màu sắc",
    values: ["Đen", "Trắng"],
  },
];

const productSpecTemplates = [
  "Chuẩn kết nối: HDMI 2.0 | Độ phân giải: 4K 60Hz | Chiều dài: 2M",
  "Cổng kết nối: Type-C | Công suất sạc: 100W | Chất liệu: Bọc dù",
  "Bluetooth: 5.3 | Pin: Sử dụng lâu | Bảo hành: 12 tháng",
  "Cổng: USB 3.0 | LAN: Gigabit | Tính năng: Plug & Play",
  "Kết nối: Không dây 2.4G | Layout: Gọn | Nhu cầu: Văn phòng",
];

type OverviewSection = {
  id: string;
  image: string;
  imageRatio: string;
  title: string;
  content: string;
  reverse: boolean;
};

const overviewImageRatios = [
  { label: "16:9 ngang rộng", value: "16-9" },
  { label: "4:3 cân bằng", value: "4-3" },
  { label: "3:2 ảnh sản phẩm", value: "3-2" },
  { label: "1:1 vuông", value: "1-1" },
  { label: "Tự nhiên", value: "auto" },
];

const getOverviewAspectRatio = (ratio: string) => {
  if (ratio === "4-3") return "4 / 3";
  if (ratio === "3-2") return "3 / 2";
  if (ratio === "1-1") return "1 / 1";
  if (ratio === "auto") return undefined;
  return "16 / 9";
};

const createOverviewSection = (reverse = false): OverviewSection => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  image: "",
  imageRatio: "16-9",
  title: "",
  content: "",
  reverse,
});

const createDefaultOverviewSections = () => [
  createOverviewSection(false),
  createOverviewSection(true),
];

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const toOverviewParagraph = (value: string) =>
  escapeHtml(value.trim()).replace(/\n/g, "<br>");

const buildOverviewHtml = (intro: string, sections: OverviewSection[]) => {
  const introHtml = intro.trim()
    ? `<p style="text-align: justify;">${toOverviewParagraph(intro)}</p>`
    : "";

  const sectionHtml = sections
    .filter((section) => section.image.trim() || section.title.trim() || section.content.trim())
    .map((section) => {
      const wrapperClass = section.reverse
        ? "overview-image-with-text__wrapper reverse"
        : "overview-image-with-text__wrapper";
      const image = escapeHtml(section.image.trim());
      const ratio = overviewImageRatios.some((item) => item.value === section.imageRatio)
        ? section.imageRatio
        : "16-9";
      const title = escapeHtml(section.title.trim());
      const content = toOverviewParagraph(section.content);

      return `<section class="section">
<div class="overview-image-with-text__container">
<div class="${wrapperClass}">
<div class="overview-image-with-text__image-wrapper ratio-${ratio}">${image ? `<img src="${image}" alt="${title}">` : ""}</div>
<div class="overview-image-with-text__content-wrapper">
<div class="overview-image-with-text__content-list">
${title ? `<h3 class="heading h3">${title}</h3>` : ""}
${content ? `<p>${content}</p>` : ""}
</div>
</div>
</div>
</div>
</section>`;
    })
    .join("\n");

  if (!introHtml && !sectionHtml) return "";

  return `<div id="tab3" class="tabcontent overview" style="display: block;">
${introHtml}
${sectionHtml}
</div>`;
};

const serializeOverviewConfig = (intro: string, sections: OverviewSection[]) =>
  JSON.stringify({
    intro,
    sections: sections.map((section) => ({
      image: section.image,
      imageRatio: section.imageRatio,
      title: section.title,
      content: section.content,
      reverse: section.reverse,
    })),
  });

const parseOverviewConfig = (value?: string | null, html?: string | null) => {
  try {
    if (value?.trim()) {
      const parsed = JSON.parse(value) as {
        intro?: string;
        sections?: Array<Partial<OverviewSection>>;
      };

      const sections = normalizeOverviewSections(parsed.sections || []);

      return {
        intro: parsed.intro || "",
        sections: sections.length ? sections : createDefaultOverviewSections(),
      };
    }
  } catch {
    // Fall back to parsing the saved HTML below.
  }

  const htmlConfig = parseOverviewHtml(html);
  return htmlConfig || { intro: "", sections: createDefaultOverviewSections() };
};

const normalizeOverviewSections = (sections: Array<Partial<OverviewSection>>) =>
  sections.map((section, index) => ({
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
    image: section.image || "",
    imageRatio: overviewImageRatios.some((ratio) => ratio.value === section.imageRatio)
      ? section.imageRatio!
      : "16-9",
    title: section.title || "",
    content: section.content || "",
    reverse: Boolean(section.reverse),
  }));

const parseOverviewHtml = (html?: string | null) => {
  if (!html?.includes("overview-image-with-text__wrapper") || typeof window === "undefined") {
    return null;
  }

  const container = document.createElement("div");
  container.innerHTML = html;
  const overviewRoot = container.querySelector(".tabcontent.overview") || container;
  const intro = overviewRoot.querySelector(":scope > p")?.textContent?.trim() || "";
  const sections = Array.from(overviewRoot.querySelectorAll("section.section")).map((section, index) => {
    const wrapper = section.querySelector(".overview-image-with-text__wrapper");
    const imageWrapper = section.querySelector(".overview-image-with-text__image-wrapper");
    const ratioClass = Array.from(imageWrapper?.classList || [])
      .find((className) => className.startsWith("ratio-"));
    const imageRatio = ratioClass?.replace("ratio-", "") || "16-9";

    return {
      id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
      image: section.querySelector("img")?.getAttribute("src") || "",
      imageRatio: overviewImageRatios.some((ratio) => ratio.value === imageRatio) ? imageRatio : "16-9",
      title: section.querySelector("h3")?.textContent?.trim() || "",
      content: section.querySelector(".overview-image-with-text__content-list p")?.textContent?.trim() || "",
      reverse: wrapper?.classList.contains("reverse") || false,
    };
  });

  return {
    intro,
    sections: sections.length ? sections : createDefaultOverviewSections(),
  };
};

export default function ProductsPage() {
  const user = useAuthStore((state) => state.user);
  const canCreateProduct = hasPermission(user, "product.create");
  const canUpdateProduct = hasPermission(user, "product.update");
  const canDeleteProduct = hasPermission(user, "product.delete");
  const canUpdatePrice = hasPermission(user, "product.price.update");
  const canQuickEditProduct = canUpdateProduct || canUpdatePrice;
  const canImportProduct = hasPermission(user, "product.import");
  const canExportProduct = hasPermission(user, "product.export");
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isImportingUrl, setIsImportingUrl] = useState(false);
  const [isExcelBusy, setIsExcelBusy] = useState(false);
  const [isQualityBusy, setIsQualityBusy] = useState(false);
  const [excelResult, setExcelResult] = useState<ProductExcelImportResult | null>(null);
  const [pendingExcelFile, setPendingExcelFile] = useState<File | null>(null);
  const [excelImportMode, setExcelImportMode] = useState("patch_non_empty");
  const [importHistory, setImportHistory] = useState<ProductExcelImportBatch[]>([]);
  const [isRollbackBusy, setIsRollbackBusy] = useState(false);
  const [lastImportedUrlSummary, setLastImportedUrlSummary] = useState<{
    name: string;
    specCount: number;
    hasShortDescription: boolean;
    hasDescription: boolean;
    sourceUrl: string;
  } | null>(null);
  const [qualityReport, setQualityReport] = useState<ProductQualityReport | null>(null);
  const [normalizeResult, setNormalizeResult] = useState<ProductDataNormalizeResult | null>(null);
  const [searchLogs, setSearchLogs] = useState<AdminProductSearchLog[]>([]);
  const [qualityFilter, setQualityFilter] = useState<string>("all");
  const [applySuggestedCategory, setApplySuggestedCategory] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [selectedExcelColumns, setSelectedExcelColumns] = useState<string[]>(defaultProductExcelColumns);
  const [productImportUrl, setProductImportUrl] = useState("");
  const [error, setError] = useState("");
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [quickEditingId, setQuickEditingId] = useState<string | null>(null);
  const [quickSavingId, setQuickSavingId] = useState<string | null>(null);
  const [quickForm, setQuickForm] = useState<QuickEditForm | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductPayload>(emptyForm);
  const [overviewIntro, setOverviewIntro] = useState("");
  const [overviewSections, setOverviewSections] = useState<OverviewSection[]>(createDefaultOverviewSections);
  const [localMainPreview, setLocalMainPreview] = useState("");
  const [localGalleryPreviews, setLocalGalleryPreviews] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const mainFileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);
  const excelFileInputRef = useRef<HTMLInputElement>(null);

  const selectableBrands = useMemo(() => brands.filter((brand) => brand.slug !== "ugreen" && !brand.name.toLowerCase().includes("ugreen")), [brands]);
  const selectedBrand = selectableBrands.find((brand) => brand.id === form.brandId);
  const selectedCategory = categories.find((category) => category.id === form.categoryId);
  const previewStockTotal = (form.variants || []).reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
  const mainPreviewSrc = localMainPreview || form.image;
  const galleryPreviewItems = [
    ...localGalleryPreviews.map((url) => ({ url, local: true })),
    ...form.galleryImages.map((url) => ({ url, local: false })),
  ];

  const filteredProducts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    const issueItems = qualityReport?.items || [];
    const issueIds = new Set(
      issueItems
        .filter((item) => qualityFilter === "issues" || item.issueCodes?.includes(qualityFilter))
        .map((item) => item.id)
    );
    const scopedProducts = qualityFilter !== "all"
      ? products.filter((product) => issueIds.has(product.id))
      : products;

    if (!keyword) return scopedProducts;

    return scopedProducts.filter((product) =>
      [product.name, product.productCode, product.slug, product.brand, product.category, product.specs]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [products, qualityFilter, qualityReport, searchTerm]);

  const filteredProductIds = useMemo(() => filteredProducts.map((product) => product.id), [filteredProducts]);
  const selectedFilteredCount = useMemo(
    () => filteredProductIds.filter((id) => selectedProductIds.includes(id)).length,
    [filteredProductIds, selectedProductIds]
  );
  const allFilteredSelected = filteredProductIds.length > 0 && selectedFilteredCount === filteredProductIds.length;
  const qualityByProductId = useMemo(() => {
    return new Map((qualityReport?.items || []).map((item) => [item.id, item]));
  }, [qualityReport]);
  const activeQualityFilterLabel = useMemo(() => {
    if (qualityFilter === "all") return "Tất cả sản phẩm";
    if (qualityFilter === "issues") return "Tất cả sản phẩm lỗi";
    return qualityReport?.issueSummary?.find((item) => item.code === qualityFilter)?.label || qualityFilter;
  }, [qualityFilter, qualityReport]);

  const paginationData = useMemo(() => {
    const totalItems = filteredProducts.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const actualPage = Math.max(1, Math.min(currentPage, totalPages || 1));
    const startIndex = (actualPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedItems = filteredProducts.slice(startIndex, endIndex);

    return {
      totalItems,
      totalPages,
      currentPage: actualPage,
      startIndex,
      endIndex,
      paginatedItems,
      hasPrevious: actualPage > 1,
      hasNext: actualPage < totalPages,
    };
  }, [filteredProducts, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, qualityFilter]);

  const loadData = async () => {
    setIsLoading(true);
    setError("");

    try {
      const [nextProducts, nextCategories, nextBrands, nextSearchLogs, nextImportHistory] = await Promise.all([
        adminService.getProducts(),
        adminService.getCategories(),
        adminService.getBrands(),
        adminService.getProductSearchLogs(24).catch(() => []),
        adminService.getProductImportHistory(10).catch(() => []),
      ]);

      setProducts(nextProducts || []);
      setSelectedProductIds((current) => current.filter((id) => (nextProducts || []).some((product) => product.id === id)));
      setCategories(nextCategories || []);
      setBrands((nextBrands || []).filter((brand) => brand.slug !== "ugreen" && !brand.name.toLowerCase().includes("ugreen")));
      setSearchLogs(nextSearchLogs || []);
      setImportHistory(nextImportHistory || []);
    } catch (err) {
      console.error(err);
      setError("Không thể tải dữ liệu từ database. Vui lòng kiểm tra backend hoặc đăng nhập lại.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadQualityReport = async () => {
    setIsQualityBusy(true);
    setError("");
    try {
      const report = await adminService.getProductQualityReport();
      setQualityReport(report);
    } catch (err) {
      console.error(err);
      setError("Không thể kiểm tra chất lượng dữ liệu sản phẩm. Vui lòng thử lại.");
    } finally {
      setIsQualityBusy(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadQualityReport();
  }, []);

  // Removed: Price and stock syncing is now handled at variant level
  
  useEffect(() => {
    return () => {
      if (localMainPreview) URL.revokeObjectURL(localMainPreview);
      localGalleryPreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [localMainPreview, localGalleryPreviews]);

  const openCreateForm = () => {
    if (!canCreateProduct) {
      setError("Bạn không có quyền thêm sản phẩm.");
      return;
    }

    if (!categories.length || !selectableBrands.length) {
      setError("Chưa tải được danh mục hoặc thương hiệu từ database. Vui lòng đăng nhập lại và refresh trang.");
      return;
    }

    setEditingProduct(null);
    setLocalMainPreview("");
    setLocalGalleryPreviews([]);
    setProductImportUrl("");
    setOverviewIntro("");
    setOverviewSections(createDefaultOverviewSections());
    setForm({
      ...emptyForm,
      categoryId: categories[0]?.id ?? "",
      brandId: selectableBrands[0]?.id ?? "",
      variants: [createDefaultVariant()],
    });
    setFormOpen(true);
  };

  const openEditForm = (product: AdminProduct) => {
    if (!canUpdateProduct) {
      setError("Bạn không có quyền chỉnh sửa sản phẩm.");
      return;
    }

    setEditingProduct(product);
    setLocalMainPreview("");
    setLocalGalleryPreviews([]);
    setProductImportUrl("");
    const overviewConfig = parseOverviewConfig(product.overviewJson, product.description);
    setOverviewIntro(overviewConfig.intro);
    setOverviewSections(overviewConfig.sections);
    setForm({
      name: product.name,
      slug: product.slug,
      productCode: product.productCode ?? "",
      shortDescription: product.shortDescription ?? "",
      image: product.image,
      originalPrice: product.originalPrice ?? null,
      rating: product.rating ?? null,
      reviewCount: product.reviewCount,
      soldCount: product.soldCount,
      badge: product.badge,
      status: product.status || "active",
      description: product.description ?? "",
      overviewHtml: product.overviewHtml ?? "",
      overviewJson: product.overviewJson ?? "",
      categoryId: product.categoryId || categories[0]?.id || "",
      brandId: product.brandId || selectableBrands[0]?.id || "",
      galleryImages: product.galleryImages?.length ? product.galleryImages : product.image ? [product.image] : [],
      options: product.options || [],
      variants: product.variants?.length ? product.variants : [createDefaultVariant(product)],
      specifications: product.specifications || [],
    });
    setFormOpen(true);
  };

  const uploadImage = async (file: File, mode: "main" | "gallery") => {
    const previewUrl = URL.createObjectURL(file);

    if (mode === "main") {
      setLocalMainPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return previewUrl;
      });
    } else {
      setLocalGalleryPreviews((current) => [...current, previewUrl]);
    }

    try {
      const url = await adminService.upload("products", file);

      if (mode === "main") {
        setLocalMainPreview((current) => {
          if (current === previewUrl) URL.revokeObjectURL(current);
          return "";
        });

        setForm((current) => ({
          ...current,
          image: url,
          galleryImages: current.galleryImages.includes(url)
            ? current.galleryImages
            : [url, ...current.galleryImages],
          variants: current.variants.map((variant) =>
            variant.isDefault || !variant.image
              ? { ...variant, image: url }
              : variant
          ),
        }));

        return;
      }

      setForm((current) => ({
        ...current,
        galleryImages: current.galleryImages.includes(url)
          ? current.galleryImages
          : [...current.galleryImages, url],
      }));

      setLocalGalleryPreviews((current) => {
        if (current.includes(previewUrl)) URL.revokeObjectURL(previewUrl);
        return current.filter((item) => item !== previewUrl);
      });
    } catch (err) {
      console.error(err);
      setError("Không thể upload ảnh sản phẩm. Vui lòng thử lại.");

      if (mode === "main") {
        setLocalMainPreview((current) => {
          if (current === previewUrl) URL.revokeObjectURL(current);
          return current === previewUrl ? "" : current;
        });
      } else {
        setLocalGalleryPreviews((current) => {
          if (current.includes(previewUrl)) URL.revokeObjectURL(previewUrl);
          return current.filter((item) => item !== previewUrl);
        });
      }
    }
  };

  const uploadVariantImage = async (file: File, variantIndex: number) => {
    try {
      const url = await adminService.upload("products", file);
      setForm((current) => {
        const newVariants = [...current.variants];
        newVariants[variantIndex] = { ...newVariants[variantIndex], image: url };
        return { ...current, variants: newVariants };
      });
    } catch (err) {
      console.error(err);
      setError("Không thể upload ảnh biến thể.");
    }
  };

  const uploadOverviewImage = async (file: File, sectionId: string) => {
    try {
      const url = await adminService.upload("products", file);
      setOverviewSections((current) =>
        current.map((section) =>
          section.id === sectionId ? { ...section, image: url } : section
        )
      );
      setError("");
    } catch (err) {
      console.error(err);
      setError("Không thể upload ảnh overview.");
    }
  };

  const generateVariants = () => {
    if (form.options.length === 0) {
      setError("Vui lòng thêm ít nhất một tùy chọn (option) trước.");
      return;
    }
    
    // 1. Lọc lấy các giá trị thực tế của từng option
    const optionsWithValues = form.options.map(opt => ({
      ...opt,
      values: (opt.values || []).filter((v: any) => 
        (typeof v === 'string' ? v.trim() : v.value?.trim?.()) !== ""
      )
    }));

    if (optionsWithValues.some(opt => opt.values.length === 0)) {
      setError("Mỗi nhóm phân loại phải có ít nhất một giá trị hợp lệ.");
      return;
    }

    // 2. Hàm tạo tích Descartes (Cartesian product) để kết hợp các option
    const cartesian = (arrays: any[][]) => {
      return arrays.reduce((a, b) => 
        a.flatMap(d => b.map(e => [d, e].flat())), [[]]
      );
    };

    const valueArrays = optionsWithValues.map(opt => opt.values);
    const combinations = cartesian(valueArrays);
    
    const baseVariant = normalizeSingleVariant(form);
    const newVariants = combinations.map((combo: any[], idx: number) => {
      const values = Array.isArray(combo) ? combo : [combo];
      const valueStrings = values.map(v => typeof v === 'string' ? v : v.value);
      const variantName = `${form.name} - ${valueStrings.join(" / ")}`;
      const skuSuffix = valueStrings
        .map(v => v.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/Đ/g, "D").replace(/\s+/g, '-'))
        .join("-");

      return {
        name: variantName,
        sku: `${form.productCode || 'SKU'}-${skuSuffix}-${Math.random().toString(36).substring(4).toUpperCase()}`,
        price: baseVariant.price || 0,
        originalPrice: undefined,
        stock: 0,
        image: form.image,
        isDefault: idx === 0,
        status: "active",
        optionValues: valueStrings
      };
    });
    
    setForm({ ...form, variants: newVariants });
    setError(""); // Clear any previous errors
  };

  const applyQuickFill = () => {
    const productName = form.name.trim();

    if (!productName) {
      setError("Vui lòng nhập tên sản phẩm trước khi tự điền thông tin.");
      return;
    }

    const nextProductCode = form.productCode?.trim() || createQuickProductCode(productName, selectedBrand, selectedCategory);
    const nextSlug = form.slug?.trim() || slugifyText(productName);
    const nextShortDescription = form.shortDescription?.trim() || createQuickSpec(productName, selectedBrand, selectedCategory);
    const nextDescription = form.description?.trim() || createQuickDescription(productName, selectedBrand, selectedCategory);
    const nextIntro = overviewIntro.trim() || nextDescription;

    const nextForm: ProductPayload = {
      ...form,
      productCode: nextProductCode,
      slug: nextSlug,
      shortDescription: nextShortDescription,
      description: nextDescription,
      badge: form.badge?.trim() || "Chính hãng",
      rating: form.rating ?? 5,
      reviewCount: form.reviewCount || 1,
      variants: form.options.length === 0
        ? [
            {
              ...normalizeSingleVariant({
                ...form,
                productCode: nextProductCode,
                slug: nextSlug,
                shortDescription: nextShortDescription,
                description: nextDescription,
              }),
              sku: normalizeSingleVariant(form).sku || `${nextProductCode}-DEFAULT`,
            },
          ]
        : form.variants,
    };

    setForm(nextForm);
    setOverviewIntro(nextIntro);
    setError("");
  };

  const applyQuickTemplate = (template: (typeof quickProductTemplates)[number]) => {
    const nextOptions = form.options.length
      ? form.options
      : [
          {
            name: template.optionName,
            displayName: template.optionName,
            values: template.values.map((value) => ({ value, displayValue: value })),
          },
        ];

    setForm((current) => ({
      ...current,
      shortDescription: current.shortDescription?.trim() || template.shortDescription,
      options: nextOptions,
    }));
    setError("");
  };

  const importProductFromUrl = async () => {
    const url = productImportUrl.trim();
    if (!url) return;

    setIsImportingUrl(true);
    setError("");

    try {
      const preview = await adminService.importProductFromUrl(url);
      const importedName = preview.name?.trim();
      const importedShortDescription = preview.shortDescription?.trim() || buildImportedSpecificationsHtml(preview.specifications || []);
      const importedDescription = preview.description?.trim();

      setForm((current) => {
        const nextName = importedName || current.name;
        const nextSlug = current.slug?.trim() || (nextName ? slugifyText(nextName) : current.slug);
        const nextProductCode = current.productCode?.trim() || (nextName ? createQuickProductCode(nextName, selectedBrand, selectedCategory) : current.productCode);
        const nextForm: ProductPayload = {
          ...current,
          name: nextName,
          slug: nextSlug,
          productCode: nextProductCode,
          shortDescription: importedShortDescription || current.shortDescription,
          description: importedDescription || current.description,
          specifications: preview.specifications?.length ? preview.specifications : current.specifications,
        };

        return {
          ...nextForm,
          variants: current.options.length === 0
            ? [{ ...normalizeSingleVariant(nextForm), sku: normalizeSingleVariant(current).sku || `${nextProductCode || "SKU"}-DEFAULT` }]
            : current.variants,
        };
      });

      if (importedDescription && !overviewIntro.trim()) {
        setOverviewIntro(getPlainTextPreview(importedDescription).slice(0, 700));
      }

      setLastImportedUrlSummary({
        name: importedName || "",
        specCount: preview.specifications?.length || 0,
        hasShortDescription: Boolean(importedShortDescription),
        hasDescription: Boolean(importedDescription),
        sourceUrl: url,
      });
      setError("Đã lấy dữ liệu từ link. Vui lòng kiểm tra lại danh mục, thương hiệu, giá, ảnh và tồn kho trước khi lưu.");
    } catch (err: any) {
      console.error(err);
      setLastImportedUrlSummary(null);
      setError(err?.response?.data?.message || err?.response?.data || "Không lấy được dữ liệu từ link này. Bạn vẫn có thể đăng tay như bình thường.");
    } finally {
      setIsImportingUrl(false);
    }
  };

  const handleMainFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) uploadImage(file, "main");
    event.target.value = "";
  };

  const handleGalleryFilesChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    Array.from(event.target.files ?? []).forEach((file) => uploadImage(file, "gallery"));
    event.target.value = "";
  };

  const saveProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.categoryId || !form.brandId) {
      setError("Vui lòng chọn đầy đủ danh mục và thương hiệu trước khi lưu sản phẩm.");
      return;
    }

    // Helper functions for proper number conversion
    const toNumber = (value: unknown, fallback = 0) => {
      const numberValue = Number(value);
      return Number.isFinite(numberValue) ? numberValue : fallback;
    };

    const toNullableNumber = (value: unknown) => {
      if (value === null || value === undefined || value === "") return null;
      const numberValue = Number(value);
      return Number.isFinite(numberValue) ? numberValue : null;
    };

    // 1. Transform Options with ID preservation for updates
    const transformedOptions = (form.options || [])
      .map((opt) => {
        const values = (opt.values || []) as any[];
        return {
          id: opt.id,
          name: opt.name?.trim() || "",
          displayName: opt.displayName?.trim() || opt.name?.trim() || "",
          values: values
            .map((v) => {
              const value = typeof v === "string"
                ? v.trim()
                : v?.value?.trim() || "";
              const displayValue = typeof v === "string"
                ? value
                : v?.displayValue?.trim() || value;
              const colorCode = typeof v === "string"
                ? undefined
                : v?.colorCode?.trim() || undefined;

              return {
                id: typeof v === "object" && v !== null ? v.id : undefined,
                value,
                displayValue,
                colorCode,
              };
            })
            .filter((v) => v.value && v.displayValue),
        };
      })
      .filter((opt) => opt.name && opt.values.length > 0);

    // 2. Determine variants to save
    const variantsToSave =
      transformedOptions.length === 0
        ? [normalizeSingleVariant(form)]
        : (form.variants || []).filter(
            (v) => Array.isArray(v.optionValues) && v.optionValues.length > 0
          );

    if (variantsToSave.length === 0) {
      setError("Vui lòng khởi tạo danh sách biến thể trước khi lưu sản phẩm.");
      setIsSaving(false);
      return;
    }

    if (!variantsToSave.some((v) => v.isDefault)) {
      setError("Vui lòng chọn một biến thể mặc định.");
      setIsSaving(false);
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      // 3. Transform Variants with ID preservation for updates
const mainImageFallback = form.image?.trim() || "";
        const transformedVariants = variantsToSave.map((v, index) => ({
        id: v.id,
        name: v.name?.trim() || (transformedOptions.length ? `${form.name} - ${v.optionValues.join(" / ")}` : "Mặc định"),
        sku: v.sku?.trim() || `${form.productCode || "SKU"}-${index + 1}`,
        price: toNumber(v.price),
        originalPrice: toNullableNumber(v.originalPrice),
        stock: toNumber(v.stock),
        image: (typeof v.image === "string" ? v.image.trim() : "") || mainImageFallback,
        isDefault: Boolean(v.isDefault),
        status: v.status || "active",
        optionValues: Array.isArray(v.optionValues)
          ? v.optionValues
              .map((ov) => (typeof ov === "string" ? ov : String((ov as any)?.value ?? ov)))
              .map((ov) => ov.trim())
              .filter(Boolean)
          : [],
      }));

      const overviewHtml = buildOverviewHtml(overviewIntro, overviewSections);
      const overviewJson = serializeOverviewConfig(overviewIntro, overviewSections);
      const descriptionToSave =
        overviewHtml && !(form.description || "").includes(overviewHtml)
          ? [overviewHtml, form.description || ""].filter(Boolean).join("\n\n")
          : form.description || "";

      // 4. Build the payload with ID preservation
      const payload = {
        name: form.name.trim(),
        slug: form.slug?.trim() || undefined,
        productCode: form.productCode.trim(),
        shortDescription: form.shortDescription?.trim() || "",
        description: descriptionToSave,
        overviewHtml,
        overviewJson,
        image: form.image?.trim() || "",
        galleryImages: (form.galleryImages || [])
          .map((url) => String(url || "").trim())
          .filter(Boolean),
        categoryId: form.categoryId?.trim() || "",
        brandId: form.brandId?.trim() || "",
        badge: form.badge?.trim() || "",
        status: form.status || "active",
        originalPrice: toNullableNumber(form.originalPrice),
        rating: toNullableNumber(form.rating),
        reviewCount: toNumber(form.reviewCount),
        soldCount: toNumber(form.soldCount),
        options: transformedOptions,
        variants: transformedVariants,
        specifications: form.specifications || []
      };

      if (editingProduct) {
        await adminService.updateProduct(editingProduct.id, payload);
      } else {
        await adminService.createProduct(payload);
      }

      setFormOpen(false);
      await loadData();
    } catch (err) {
      console.error("Product save error:", err);
      let errorMessage = "Không thể lưu sản phẩm. Vui lòng kiểm tra dữ liệu nhập và kết nối backend.";
      
      if (err && typeof err === 'object') {
        if ('response' in err && err.response && typeof err.response === 'object') {
          const response = err.response as any;
          if (response.data?.message) {
            errorMessage = response.data.message;
          } else if (response.statusText) {
            errorMessage = `Lỗi ${response.status}: ${response.statusText}`;
          }
        } else if ('message' in err && typeof err.message === 'string') {
          errorMessage = `Lỗi: ${err.message}`;
        }
      }
      
      setError(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteProduct = async (product: AdminProduct) => {
    if (!canDeleteProduct) {
      setError("Bạn không có quyền xóa sản phẩm.");
      return;
    }

    if (!window.confirm(`Xóa sản phẩm "${product.name}"?`)) return;

    try {
      await adminService.deleteProduct(product.id);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Không thể xóa sản phẩm. Vui lòng thử lại.");
    }
  };

  const openQuickEdit = (product: AdminProduct) => {
    if (!canUpdatePrice) {
      setError("Bạn không có quyền sửa nhanh tên/mã/giá sản phẩm.");
      return;
    }

    setError("");
    setQuickEditingId(product.id);
    setQuickForm(createQuickEditForm(product));
  };

  const cancelQuickEdit = () => {
    setQuickEditingId(null);
    setQuickForm(null);
    setQuickSavingId(null);
  };

  const updateQuickVariant = (index: number, field: keyof Pick<QuickEditVariantForm, "sku" | "price" | "originalPrice">, value: string) => {
    if (!quickForm) return;
    setQuickForm({
      ...quickForm,
      variants: quickForm.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant
      ),
    });
  };

  const saveQuickEdit = async (product: AdminProduct) => {
    if (!quickForm) return;

    const name = quickForm.name.trim();
    const productCode = quickForm.productCode.trim();
    const variants = quickForm.variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku.trim(),
      price: Number(variant.price || 0),
      originalPrice: variant.originalPrice.trim() ? Number(variant.originalPrice) : null,
    }));

    if (!name) {
      setError("Tên sản phẩm không được để trống.");
      return;
    }

    if (!productCode) {
      setError("Mã sản phẩm không được để trống.");
      return;
    }

    if (!variants.length) {
      setError("Sản phẩm chưa có phân loại để sửa nhanh. Vui lòng vào chỉnh sửa chi tiết.");
      return;
    }

    if (variants.some((variant) => !variant.id)) {
      setError("Phân loại thiếu ID. Vui lòng tải lại trang hoặc vào chỉnh sửa chi tiết.");
      return;
    }

    if (variants.some((variant) => !variant.sku)) {
      setError("SKU/mã bán hàng không được để trống.");
      return;
    }

    const duplicatedSku = variants
      .map((variant) => variant.sku.toUpperCase())
      .find((sku, index, skus) => skus.indexOf(sku) !== index);

    if (duplicatedSku) {
      setError(`SKU/mã bán hàng bị trùng trong các phân loại: ${duplicatedSku}`);
      return;
    }

    if (variants.some((variant) => Number.isNaN(variant.price) || variant.price < 0)) {
      setError("Giá bán không hợp lệ.");
      return;
    }

    if (variants.some((variant) => variant.originalPrice !== null && (Number.isNaN(variant.originalPrice) || variant.originalPrice < 0))) {
      setError("Giá niêm yết không hợp lệ.");
      return;
    }

    if (variants.some((variant) => variant.originalPrice !== null && variant.originalPrice > 0 && variant.originalPrice < variant.price)) {
      setError("Giá niêm yết không nên nhỏ hơn giá bán.");
      return;
    }

    setQuickSavingId(product.id);
    setError("");
    try {
      const updated = await adminService.quickEditProduct(product.id, {
        name,
        productCode,
        variants,
      });

      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      cancelQuickEdit();
    } catch (err: any) {
      console.error(err);
      const message = err?.response?.data?.message || err?.response?.data || "Không thể cập nhật nhanh tên/mã/giá sản phẩm.";
      setError(typeof message === "string" ? message : "Không thể cập nhật nhanh tên/mã/giá sản phẩm.");
    } finally {
      setQuickSavingId(null);
    }
  };

  const saveQuickEditLegacy = async (product: AdminProduct) => {
    if (!quickForm) return;

    const productCode = quickForm.productCode.trim();
    const sku = quickForm.sku.trim();
    const price = Number(quickForm.price || 0);
    const originalPrice = quickForm.originalPrice.trim() ? Number(quickForm.originalPrice) : null;

    if (!productCode) {
      setError("Mã sản phẩm không được để trống.");
      return;
    }

    if (!sku) {
      setError("SKU/mã bán hàng không được để trống.");
      return;
    }

    if (Number.isNaN(price) || price < 0) {
      setError("Giá bán không hợp lệ.");
      return;
    }

    if (originalPrice !== null && (Number.isNaN(originalPrice) || originalPrice < 0)) {
      setError("Giá niêm yết không hợp lệ.");
      return;
    }

    if (originalPrice !== null && originalPrice > 0 && originalPrice < price) {
      setError("Giá niêm yết không nên nhỏ hơn giá bán.");
      return;
    }

    setQuickSavingId(product.id);
    setError("");
    try {
      const updated = await adminService.quickEditProduct(product.id, {
        name: product.name,
        productCode,
        variants: [{ id: getDefaultVariant(product)?.id, sku, price, originalPrice }],
      });

      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      cancelQuickEdit();
    } catch (err: any) {
      console.error(err);
      const message = err?.response?.data?.message || err?.response?.data || "Không thể cập nhật nhanh mã/giá sản phẩm.";
      setError(typeof message === "string" ? message : "Không thể cập nhật nhanh mã/giá sản phẩm.");
    } finally {
      setQuickSavingId(null);
    }
  };

  const toggleProductSelection = (productId: string) => {
    setSelectedProductIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    );
  };

  const toggleFilteredSelection = () => {
    setSelectedProductIds((current) => {
      if (allFilteredSelected) {
        return current.filter((id) => !filteredProductIds.includes(id));
      }

      return Array.from(new Set([...current, ...filteredProductIds]));
    });
  };

  const exportProductsExcel = async () => {
    if (!canExportProduct) {
      setError("Bạn không có quyền xuất file sản phẩm.");
      return;
    }

    if (!selectedExcelColumns.length) {
      setError("Vui lòng chọn ít nhất một thuộc tính để xuất file Excel.");
      return;
    }

    setIsExcelBusy(true);
    setError("");
    try {
      const ids = selectedProductIds.length ? selectedProductIds : (filteredProductIds.length !== products.length ? filteredProductIds : undefined);
      const blob = await adminService.exportProductsExcel(ids, selectedExcelColumns);
      const suffix = selectedProductIds.length
        ? `selected-${selectedProductIds.length}`
        : ids?.length
          ? `filtered-${ids.length}`
          : "all";
      downloadBlob(blob, `huy-phat-products-${suffix}-${new Date().toISOString().slice(0, 10)}.xlsx`);
      setExportDialogOpen(false);
    } catch (err) {
      console.error(err);
      setError("Không thể xuất file Excel danh sách sản phẩm. Vui lòng kiểm tra quyền admin hoặc backend.");
    } finally {
      setIsExcelBusy(false);
    }
  };

  const downloadExcelTemplate = async (type = "full") => {
    if (!canExportProduct) {
      setError("Bạn không có quyền tải mẫu Excel sản phẩm.");
      return;
    }

    setIsExcelBusy(true);
    setError("");
    try {
      const blob = await adminService.downloadProductsExcelTemplate(type);
      downloadBlob(blob, `mau-san-pham-huy-phat-${type}.xlsx`);
    } catch (err) {
      console.error(err);
      setError("Không thể tải file mẫu Excel. Vui lòng thử lại.");
    } finally {
      setIsExcelBusy(false);
    }
  };

  const importProductsExcel = async (file: File) => {
    if (!canImportProduct) {
      setError("Bạn không có quyền nhập file sản phẩm.");
      return;
    }

    setIsExcelBusy(true);
    setError("");
    setExcelResult(null);
    setPendingExcelFile(file);
    try {
      const result = await adminService.importProductsExcel(file, true, excelImportMode);
      setExcelResult(result);
      if (result.errors?.length) {
        setError("File Excel co loi du lieu. Vui long xem dong loi ben duoi, sua file roi import lai.");
      }
    } catch (err) {
      console.error(err);
      setError("Không thể nhập file Excel. Vui lòng kiểm tra đúng file .xlsx theo mẫu và dữ liệu danh mục/thương hiệu.");
    } finally {
      setIsExcelBusy(false);
      if (excelFileInputRef.current) excelFileInputRef.current.value = "";
    }
  };

  const applyPreviewedExcelImport = async () => {
    if (!canImportProduct) {
      setError("Bạn không có quyền nhập file sản phẩm.");
      return;
    }

    if (!pendingExcelFile || !excelResult || excelResult.errors?.length) return;
    if (!window.confirm(`Xac nhan import ${excelResult.validRows} dong hop le? Tao moi ${excelResult.created}, cap nhat ${excelResult.updated}.`)) return;

    setIsExcelBusy(true);
    setError("");
    try {
      const result = await adminService.importProductsExcel(pendingExcelFile, false, excelImportMode, excelResult.batchId);
      setExcelResult(result);
      if (result.errors?.length) {
        setError("Import bi dung vi phat hien loi du lieu. Vui long kiem tra lai file.");
        return;
      }
      setPendingExcelFile(null);
      await loadData();
      await loadQualityReport();
    } catch (err) {
      console.error(err);
      setError("Khong the ap dung import Excel. Vui long thu lai.");
    } finally {
      setIsExcelBusy(false);
    }
  };

  const rollbackImportBatch = async (batchId: string) => {
    if (!batchId || isRollbackBusy) return;
    if (!window.confirm(`Rollback batch import ${batchId}? Gia, badge va ton kho bi anh huong se duoc dao nguoc theo lich su import.`)) return;

    setIsRollbackBusy(true);
    setError("");
    try {
      const result = await adminService.rollbackProductImportBatch(batchId);
      setError(`Da rollback batch ${result.batchId}: ${result.rolledBackProducts} san pham, ${result.reversedStockTransactions} giao dich ton kho.`);
      await loadData();
      await loadQualityReport();
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data || "Khong the rollback batch import. Vui long kiem tra quyen admin hoac backend.");
    } finally {
      setIsRollbackBusy(false);
    }
  };

  const normalizeProductData = async (dryRun: boolean) => {
    const productIds = selectedProductIds.length ? selectedProductIds : undefined;
    if (!dryRun && !window.confirm(productIds?.length ? `Áp dụng chuẩn hóa cho ${productIds.length} sản phẩm đã chọn?` : "Áp dụng chuẩn hóa cho toàn bộ sản phẩm?")) {
      return;
    }

    setIsQualityBusy(true);
    setError("");
    setNormalizeResult(null);
    try {
      const result = await adminService.normalizeProductData({
        productIds,
        dryRun,
        applySuggestedCategory,
      });
      setNormalizeResult(result);
      if (!dryRun) {
        await loadData();
        await loadQualityReport();
      }
    } catch (err) {
      console.error(err);
      setError("Không thể chuẩn hóa dữ liệu sản phẩm. Vui lòng kiểm tra backend hoặc quyền admin.");
    } finally {
      setIsQualityBusy(false);
    }
  };

  return (
    <AdminLayoutComponent>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-md border border-blue-100 bg-white/90 p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Quản lý dữ liệu</p>
            <h1 className="mt-2 text-3xl font-extrabold text-gray-900">Sản phẩm</h1>
            <p className="mt-2 text-gray-600">
              Tải dữ liệu thật từ database, thêm, sửa, xóa mềm, upload ảnh và xem trước card sản phẩm như ngoài website.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setExportDialogOpen(true)}
              disabled={isLoading || isExcelBusy}
              className={`${canExportProduct ? "flex" : "hidden"} h-11 items-center justify-center gap-2 rounded-md border border-blue-100 bg-white px-4 text-sm font-extrabold text-[#4169e1] shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <Download className="h-5 w-5" />
              Xuất Excel
            </button>
            <button
              type="button"
              onClick={() => downloadExcelTemplate("full")}
              disabled={isExcelBusy}
              className={`${canImportProduct ? "flex" : "hidden"} h-11 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-extrabold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <FileSpreadsheet className="h-5 w-5" />
              Tải mẫu
            </button>
            <button
              type="button"
              onClick={() => downloadExcelTemplate("minimal")}
              disabled={isExcelBusy}
              className={`${canImportProduct ? "flex" : "hidden"} h-11 items-center justify-center gap-2 rounded-md border border-blue-100 bg-blue-50 px-4 text-sm font-extrabold text-[#4169e1] shadow-sm transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60`}
              title="File mau chi gom ProductCode, Name va Price de dang san pham moi nhanh"
            >
              <Plus className="h-5 w-5" />
              Mau dang moi
            </button>
            <button
              type="button"
              onClick={() => downloadExcelTemplate("price-stock")}
              disabled={isExcelBusy}
              className={`${canImportProduct ? "flex" : "hidden"} h-11 items-center justify-center gap-2 rounded-md border border-amber-100 bg-amber-50 px-4 text-sm font-extrabold text-amber-700 shadow-sm transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              Mẫu giá/kho
            </button>
            <button
              type="button"
              onClick={() => downloadExcelTemplate("content")}
              disabled={isExcelBusy}
              className={`${canImportProduct ? "flex" : "hidden"} h-11 items-center justify-center gap-2 rounded-md border border-emerald-100 bg-emerald-50 px-4 text-sm font-extrabold text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              Mẫu nội dung
            </button>
            <input
              ref={excelFileInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) importProductsExcel(file);
              }}
            />
            <button
              type="button"
              onClick={() => excelFileInputRef.current?.click()}
              disabled={isExcelBusy}
              className={`${canImportProduct ? "flex" : "hidden"} h-11 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#3157c9] disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <UploadCloud className="h-5 w-5" />
              Nhập Excel
            </button>
          <button
            onClick={openCreateForm}
            disabled={isLoading || !categories.length || !brands.length}
            className={`${canCreateProduct ? "flex" : "hidden"} h-11 items-center justify-center gap-2 rounded-md bg-[#ff9418] px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#ea7b0b] disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <Plus className="h-5 w-5" />
            Thêm sản phẩm
          </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-md border border-gray-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2 flex-1 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm theo tên, mã sản phẩm, slug, thương hiệu, danh mục, thông số..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-11 w-full rounded-md border border-gray-300 pl-10 pr-4 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-11 rounded-md border border-gray-300 bg-white px-3 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
              >
                <option value="10">10 / trang</option>
                <option value="15">15 / trang</option>
                <option value="25">25 / trang</option>
                <option value="50">50 / trang</option>
              </select>
              <div className="rounded-md bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 whitespace-nowrap">
                {paginationData.totalItems} sản phẩm
              </div>
            </div>
          </div>
        </div>

        {(canImportProduct || canExportProduct) ? (
          <div className="rounded-md border border-blue-100 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#4169e1]">Import / Export Excel</p>
                <h2 className="mt-1 text-xl font-bold text-slate-950">Thao tác dữ liệu sản phẩm số lượng lớn</h2>
                <p className="mt-1 text-sm font-medium text-slate-500">
                  Import luôn chạy bước xem trước trước khi ghi database. File chỉ cập nhật đúng các cột có trong Excel, cột không có trong file sẽ không bị ghi đè.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setExportDialogOpen(true)}
                  disabled={!canExportProduct || isExcelBusy}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-bold text-[#4169e1] transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  Chọn cột để xuất
                </button>
                <button
                  type="button"
                  onClick={() => excelFileInputRef.current?.click()}
                  disabled={!canImportProduct || isExcelBusy}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-4 text-sm font-bold text-white transition hover:bg-[#3157c9] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UploadCloud className="h-4 w-4" />
                  Chọn file để preview
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Chế độ import</p>
              <div className="mt-3 grid gap-2 md:grid-cols-4">
                {productExcelImportModes.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setExcelImportMode(mode.value)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      excelImportMode === mode.value
                        ? "border-[#4169e1] bg-blue-50 text-[#4169e1]"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50"
                    }`}
                  >
                    <span className="block text-xs font-bold">{mode.label}</span>
                    <span className="mt-1 block text-[11px] font-semibold leading-4 text-slate-500">{mode.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              {productExcelTemplateGuides.map((guide) => (
                <div key={guide.type} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#4169e1] shadow-sm">
                      <FileSpreadsheet className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-950">{guide.title}</h3>
                      <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">{guide.description}</p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl border border-white bg-white px-3 py-2 text-xs font-bold text-slate-600">
                    Bắt buộc: {guide.required}
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadExcelTemplate(guide.type)}
                    disabled={!canImportProduct || isExcelBusy}
                    className="mt-3 h-9 w-full rounded-xl border border-blue-100 bg-white text-xs font-bold text-[#4169e1] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Tải mẫu {guide.title.toLowerCase()}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="grid gap-3 rounded-md border border-blue-100 bg-white p-4 shadow-sm lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-blue-50 p-3">
              <p className="text-xs font-bold uppercase text-blue-600">Điểm dữ liệu</p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{qualityReport?.averageQualityScore ?? "--"}/100</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-xs font-bold uppercase text-amber-700">Cần xử lý</p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{qualityReport?.needAttention ?? 0}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs font-bold uppercase text-slate-500">Tổng sản phẩm</p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{qualityReport?.total ?? products.length}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQualityFilter((current) => current === "issues" ? "all" : "issues")}
              className={`h-10 rounded-xl px-4 text-sm font-bold transition ${
                qualityFilter === "issues"
                  ? "bg-amber-100 text-amber-800"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {qualityFilter === "issues" ? "Đang lọc sản phẩm lỗi" : "Lọc sản phẩm lỗi"}
            </button>
            <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600">
              <input
                type="checkbox"
                checked={applySuggestedCategory}
                disabled={!canUpdateProduct}
                onChange={(event) => setApplySuggestedCategory(event.target.checked)}
              />
              Sửa danh mục theo gợi ý
            </label>
            <button
              type="button"
              onClick={loadQualityReport}
              disabled={isQualityBusy}
              className="h-10 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-bold text-[#4169e1] disabled:opacity-60"
            >
              {isQualityBusy ? "Đang kiểm tra..." : "Kiểm tra dữ liệu"}
            </button>
            <button
              type="button"
              onClick={() => normalizeProductData(true)}
              disabled={isQualityBusy || !canUpdateProduct}
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 disabled:opacity-60"
            >
              Xem trước chuẩn hóa
            </button>
            <button
              type="button"
              onClick={() => normalizeProductData(false)}
              disabled={isQualityBusy || !canUpdateProduct}
              className={`${canUpdateProduct ? "" : "hidden"} h-10 rounded-xl bg-[#4169e1] px-4 text-sm font-bold text-white disabled:opacity-60`}
            >
              Chuẩn hóa dữ liệu
            </button>
          </div>
          {qualityReport?.issueSummary?.length ? (
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Lọc nhanh lỗi dữ liệu: <span className="text-[#4169e1]">{activeQualityFilterLabel}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setQualityFilter("all")}
                  className="text-xs font-bold text-slate-500 underline"
                >
                  Hiển thị tất cả
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setQualityFilter((current) => current === "issues" ? "all" : "issues")}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    qualityFilter === "issues"
                      ? "bg-amber-100 text-amber-800"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-amber-200 hover:bg-amber-50"
                  }`}
                >
                  Tất cả lỗi ({qualityReport.needAttention})
                </button>
                {qualityReport.issueSummary.map((issue) => (
                  <button
                    key={issue.code}
                    type="button"
                    onClick={() => setQualityFilter((current) => current === issue.code ? "all" : issue.code)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      qualityFilter === issue.code
                        ? "bg-[#4169e1] text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50"
                    }`}
                  >
                    {issue.label} ({issue.count})
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {searchLogs.length ? (
          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#4169e1]">Từ khóa khách tìm chưa ra hàng</p>
                <p className="text-sm font-medium text-slate-500">Dùng danh sách này để bổ sung alias, mô tả, thông số hoặc danh mục sản phẩm.</p>
              </div>
              <button
                type="button"
                onClick={async () => setSearchLogs(await adminService.getProductSearchLogs(24).catch(() => []))}
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
              >
                Làm mới từ khóa
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {searchLogs.slice(0, 12).map((log) => (
                <button
                  key={`${log.scope}-${log.normalizedQuery}`}
                  type="button"
                  onClick={() => setSearchTerm(log.query)}
                  className="group rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-blue-200 hover:bg-blue-50"
                >
                  <span className="block text-sm font-bold text-slate-900 group-hover:text-[#4169e1]">{log.query}</span>
                  <span className="block text-[11px] font-semibold text-slate-500">
                    {log.count} lần · {log.scope === "public" ? "khách hàng" : "admin"}
                    {log.suggestedKeywords?.length ? ` · Gợi ý: ${log.suggestedKeywords.slice(0, 2).join(", ")}` : ""}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {normalizeResult ? (
          <div className="rounded-md border border-blue-100 bg-blue-50 p-4 text-sm font-semibold text-slate-700">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <p>
                {normalizeResult.dryRun ? "Xem trước" : "Đã chuẩn hóa"}: {normalizeResult.requested} sản phẩm, thay đổi {normalizeResult.changed}, không đổi {normalizeResult.unchanged}, không tìm thấy {normalizeResult.notFound}.
              </p>
              <button type="button" onClick={() => setNormalizeResult(null)} className="text-xs font-bold text-[#4169e1] underline">
                Ẩn kết quả
              </button>
            </div>
            {normalizeResult.items.some((item) => item.changedFields.length > 0) ? (
              <div className="mt-3 max-h-52 overflow-auto rounded-xl border border-blue-100 bg-white p-3">
                {normalizeResult.items.filter((item) => item.changedFields.length > 0).slice(0, 30).map((item) => (
                  <p key={item.id} className="py-1">
                    <span className="font-bold text-slate-950">{item.productCode || item.name}</span>: {item.changedFields.join(", ")} · điểm {item.beforeScore} → {item.afterScore}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {selectedProductIds.length ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-bold text-[#4169e1]">
            <span>Đã chọn {selectedProductIds.length} sản phẩm để xuất Excel.</span>
            <button type="button" onClick={() => setSelectedProductIds([])} className="text-xs font-extrabold underline">
              Bỏ chọn tất cả
            </button>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        {excelResult ? (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <p>
                Excel: {excelResult.totalRows} dòng, tạo mới {excelResult.created}, cập nhật {excelResult.updated}, lỗi {excelResult.skippedRows}.
              </p>
              <button type="button" onClick={() => setExcelResult(null)} className="text-xs font-extrabold text-emerald-700 underline">
                Ẩn kết quả
              </button>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-5">
              {[
                { label: "Tổng dòng", value: excelResult.totalRows, tone: "bg-white text-slate-800" },
                { label: "Hợp lệ", value: excelResult.validRows, tone: "bg-white text-emerald-700" },
                { label: "Tạo mới", value: excelResult.created, tone: "bg-white text-blue-700" },
                { label: "Cập nhật", value: excelResult.updated, tone: "bg-white text-amber-700" },
                { label: "Lỗi", value: excelResult.skippedRows, tone: excelResult.skippedRows ? "bg-red-50 text-red-700" : "bg-white text-slate-700" },
              ].map((item) => (
                <div key={item.label} className={`rounded-xl border border-white px-3 py-2 ${item.tone}`}>
                  <p className="text-[11px] font-bold uppercase tracking-wide opacity-75">{item.label}</p>
                  <p className="mt-1 text-xl font-bold">{item.value}</p>
                </div>
              ))}
            </div>
            {pendingExcelFile ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-white bg-white px-3 py-2 text-xs font-bold text-slate-600">
                <FileSpreadsheet className="h-4 w-4 text-[#4169e1]" />
                File đang preview: {pendingExcelFile.name}
                <span className="text-slate-400">({Math.max(1, Math.round(pendingExcelFile.size / 1024))} KB)</span>
              </div>
            ) : null}
            {!excelResult.errors.length && pendingExcelFile && excelResult.dryRun ? (
              <div className="mt-3 rounded-md border border-emerald-200 bg-white p-3 text-slate-700">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <p>
                    Preview hợp lệ: {excelResult.validRows} dòng. Kiểm tra nhanh bên dưới rồi bấm áp dụng để ghi database.
                  </p>
                  <button
                    type="button"
                    onClick={applyPreviewedExcelImport}
                    disabled={isExcelBusy}
                    className="h-10 rounded-xl bg-[#4169e1] px-4 text-sm font-extrabold text-white transition hover:bg-[#3157c9] disabled:opacity-60"
                  >
                    {isExcelBusy ? "Đang import..." : "Áp dụng import"}
                  </button>
                </div>
                {excelResult.items?.length ? (
                  <div className="mt-3 max-h-44 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 text-xs font-semibold">
                    {excelResult.items.slice(0, 20).map((item) => (
                      <p key={`${item.row}-${item.productCode}`} className="py-0.5">
                        Dòng {item.row}: {item.action === "create" ? "Tạo mới" : "Cập nhật"} {item.productCode} · {item.name} · {formatCurrency(item.price)} · tồn {item.stock}
                      </p>
                    ))}
                    {excelResult.items.length > 20 ? <p>... còn {excelResult.items.length - 20} dòng khác</p> : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {excelResult.errors.length ? (
              <div className="mt-3 max-h-44 overflow-auto rounded-md border border-red-100 bg-white p-3 text-red-700">
                {excelResult.errors.slice(0, 20).map((item) => (
                  <p key={`${item.row}-${item.productCode}`}>
                    Dòng {item.row} {item.productCode ? `(${item.productCode})` : ""}: {item.message}
                  </p>
                ))}
                {excelResult.errors.length > 20 ? <p>... còn {excelResult.errors.length - 20} lỗi khác</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {importHistory.length ? (
          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#4169e1]">Lịch sử import Excel</p>
                <p className="text-sm font-medium text-slate-500">Theo dõi batch import, giá/kho trước sau và rollback khi cần.</p>
              </div>
              <button
                type="button"
                onClick={async () => setImportHistory(await adminService.getProductImportHistory(10).catch(() => []))}
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
              >
                Làm mới lịch sử
              </button>
            </div>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {importHistory.slice(0, 6).map((batch) => (
                <div key={batch.batchId} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-950">{batch.batchId}</p>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        {new Date(batch.importedAt).toLocaleString("vi-VN")} · {batch.changedBy || "admin"} · {batch.updated} sản phẩm · {batch.priceChanges} thay đổi giá
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => rollbackImportBatch(batch.batchId)}
                      disabled={batch.rolledBack || isRollbackBusy}
                      className="h-9 rounded-xl border border-red-100 bg-white px-3 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {batch.rolledBack ? "Đã rollback" : "Rollback"}
                    </button>
                  </div>
                  {batch.items?.length ? (
                    <div className="mt-3 max-h-28 overflow-auto rounded-xl bg-white p-2 text-xs font-semibold text-slate-600">
                      {batch.items.slice(0, 5).map((item) => (
                        <p key={`${batch.batchId}-${item.productId}-${item.sku}`} className="py-0.5">
                          {item.sku || item.productName}: {formatCurrency(item.oldPrice)} → {formatCurrency(item.newPrice)}
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead>
                <tr className="border-b bg-slate-50 text-sm text-slate-700">
                  <th className="px-4 py-3 text-left font-bold">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleFilteredSelection}
                      aria-label="Chọn tất cả sản phẩm đang hiển thị"
                    />
                  </th>
                  <th className="px-4 py-3 text-left font-bold">Sản phẩm</th>
                  <th className="px-4 py-3 text-left font-bold">Danh mục</th>
                  <th className="px-4 py-3 text-left font-bold">Thương hiệu</th>
                  <th className="px-4 py-3 text-left font-bold">Giá</th>
                  <th className="px-4 py-3 text-left font-bold">Tồn kho</th>
                  <th className="px-4 py-3 text-left font-bold">Trạng thái</th>
                  <th className="px-4 py-3 text-right font-bold">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td className="px-4 py-8 text-center text-sm font-semibold text-slate-500" colSpan={8}>
                      Đang tải dữ liệu từ database...
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td className="px-4 py-8 text-center text-sm font-semibold text-slate-500" colSpan={8}>
                      Chưa có sản phẩm phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginationData.paginatedItems.map((product) => (
                    <tr key={product.id} className="border-b transition hover:bg-blue-50/40">
                      <td className="px-4 py-3 align-middle">
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(product.id)}
                          onChange={() => toggleProductSelection(product.id)}
                          aria-label={`Chọn ${product.name}`}
                        />
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-start gap-3">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-slate-50">
                            {product.image ? (
                              <img src={product.image} alt={product.name} className="h-full w-full object-contain p-1" />
                            ) : (
                              <ImagePlus className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 line-clamp-2">{product.name}</p>
                            {quickEditingId === product.id && quickForm ? (
                              <>
                              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                <label className="text-[11px] font-bold text-slate-500 sm:col-span-2">
                                  Tên sản phẩm
                                  <input
                                    value={quickForm.name}
                                    disabled={!canUpdateProduct}
                                    onChange={(event) => setQuickForm({ ...quickForm, name: event.target.value })}
                                    className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                                  />
                                </label>
                                <label className="text-[11px] font-bold text-slate-500">
                                  Mã sản phẩm
                                  <input
                                    value={quickForm.productCode}
                                    disabled={!canUpdateProduct}
                                    onChange={(event) => setQuickForm({ ...quickForm, productCode: event.target.value })}
                                    className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                                  />
                                </label>
                                <label className="hidden text-[11px] font-bold text-slate-500">
                                  SKU/mã bán hàng
                                  <input
                                    value={quickForm.variants[0]?.sku || ""}
                                    onChange={(event) => updateQuickVariant(0, "sku", event.target.value)}
                                    className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1]"
                                  />
                                </label>
                              </div>
                              {quickForm.variants.length ? (
                                <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/40 p-2">
                                  <div className="mb-2 flex items-center justify-between gap-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Phân loại sản phẩm</p>
                                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#4169e1]">
                                      {quickForm.variants.length} phân loại
                                    </span>
                                  </div>
                                  <div className="grid gap-2">
                                    {quickForm.variants.map((variant, variantIndex) => (
                                      <div key={variant.id || variantIndex} className="grid gap-2 rounded-lg border border-slate-200 bg-white p-2 xl:grid-cols-[minmax(120px,1fr)_minmax(180px,1.4fr)_120px_120px]">
                                        <div className="min-w-0">
                                          <p className="truncate text-xs font-bold text-slate-900">{variant.label}</p>
                                          {variant.isDefault ? <p className="text-[10px] font-bold text-emerald-600">Mặc định</p> : null}
                                        </div>
                                        <label className="text-[10px] font-bold text-slate-500">
                                          SKU/mã bán hàng
                                          <input
                                            value={variant.sku}
                                            disabled={!canUpdateProduct}
                                            onChange={(event) => updateQuickVariant(variantIndex, "sku", event.target.value)}
                                            className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                                          />
                                        </label>
                                        <label className="text-[10px] font-bold text-slate-500">
                                          Giá bán
                                          <input
                                            type="number"
                                            min={0}
                                            value={variant.price}
                                            disabled={!canUpdatePrice}
                                            onChange={(event) => updateQuickVariant(variantIndex, "price", event.target.value)}
                                            className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                                          />
                                        </label>
                                        <label className="text-[10px] font-bold text-slate-500">
                                          Giá niêm yết
                                          <input
                                            type="number"
                                            min={0}
                                            value={variant.originalPrice}
                                            disabled={!canUpdatePrice}
                                            onChange={(event) => updateQuickVariant(variantIndex, "originalPrice", event.target.value)}
                                            placeholder="Trống"
                                            className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                                          />
                                        </label>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
                                  Sản phẩm chưa có phân loại, vui lòng vào chỉnh sửa chi tiết để tạo phân loại.
                                </p>
                              )}
                              </>
                            ) : (
                              <div className="mt-1 text-xs font-bold text-[#4169e1]">
                                <p>Mã: {product.productCode || product.id}</p>
                                {getDefaultVariant(product)?.sku ? <p className="text-slate-500">SKU: {getDefaultVariant(product)?.sku}</p> : null}
                              </div>
                            )}
                            <p className="line-clamp-1 text-xs font-medium text-slate-500">
                              {getPlainTextPreview(product.specs) || product.slug}
                            </p>
                            {qualityByProductId.get(product.id) ? (
                              <div className="mt-2 flex flex-wrap gap-1">
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                  Điểm {qualityByProductId.get(product.id)?.qualityScore ?? 0}/100
                                </span>
                                {(qualityByProductId.get(product.id)?.issues || []).slice(0, 3).map((issue) => (
                                  <span key={issue} className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                    {issue}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle text-sm font-semibold text-slate-700">{product.category}</td>
                      <td className="px-4 py-3 align-middle text-sm font-semibold text-[#4169e1]">{product.brand}</td>
                      <td className="px-4 py-3 align-middle">
                        {quickEditingId === product.id && quickForm ? (
                          <div className="grid min-w-40 gap-2">
                            <label className="text-[11px] font-bold text-slate-500">
                              Giá bán
                              <input
                                type="number"
                                min={0}
                                value={quickForm.variants[0]?.price || ""}
                                disabled={!canUpdatePrice}
                                onChange={(event) => updateQuickVariant(0, "price", event.target.value)}
                                className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1]"
                              />
                            </label>
                            <label className="text-[11px] font-bold text-slate-500">
                              Giá niêm yết
                              <input
                                type="number"
                                min={0}
                                value={quickForm.variants[0]?.originalPrice || ""}
                                disabled={!canUpdatePrice}
                                onChange={(event) => updateQuickVariant(0, "originalPrice", event.target.value)}
                                placeholder="Có thể trống"
                                className="mt-1 h-9 w-full rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-slate-900 outline-none focus:border-[#4169e1]"
                              />
                            </label>
                          </div>
                        ) : (
                          <>
                            <p className="font-extrabold text-[#4169e1]">{formatCurrency(product.price)}</p>
                            {product.originalPrice ? (
                              <p className="text-xs text-slate-400 line-through">{formatCurrency(product.originalPrice)}</p>
                            ) : null}
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 align-middle text-sm font-bold">{product.stock}</td>
                      <td className="px-4 py-3 align-middle">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold inline-block ${
                            product.stock <= 0 || product.status === "out_of_stock"
                              ? "bg-red-100 text-red-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {product.stock <= 0 || product.status === "out_of_stock" ? "Hết hàng" : "Đang bán"}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-middle text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          {quickEditingId === product.id ? (
                            <>
                              <button
                                onClick={() => saveQuickEdit(product)}
                                disabled={quickSavingId === product.id}
                                className="rounded-md bg-[#4169e1] px-3 py-2 text-sm font-bold text-white hover:bg-[#3157c9] disabled:opacity-60 whitespace-nowrap"
                              >
                                <Save className="inline h-4 w-4 mr-1" /> {quickSavingId === product.id ? "Đang lưu" : "Lưu nhanh"}
                              </button>
                              <button
                                onClick={cancelQuickEdit}
                                className="rounded-md border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                              >
                                <X className="inline h-4 w-4 mr-1" /> Hủy
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => openQuickEdit(product)}
                                className={`${canQuickEditProduct ? "" : "hidden"} rounded-md border border-emerald-100 px-3 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap`}
                              >
                                Sửa nhanh
                              </button>
                              <button
                                onClick={() => openEditForm(product)}
                                className={`${canUpdateProduct ? "" : "hidden"} rounded-md border border-blue-100 px-3 py-2 text-sm font-bold text-[#4169e1] hover:bg-blue-50 whitespace-nowrap`}
                              >
                                <Edit className="inline h-4 w-4 mr-1" /> Sửa
                              </button>
                              <button
                                onClick={() => deleteProduct(product)}
                                className={`${canDeleteProduct ? "" : "hidden"} rounded-md border border-red-100 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50 whitespace-nowrap`}
                              >
                                <Trash2 className="inline h-4 w-4 mr-1" /> Xóa
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredProducts.length > 0 && (
            <div className="border-t border-gray-200 bg-white px-4 py-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-semibold text-slate-700">
                  Hiển thị <span className="font-bold text-[#4169e1]">{paginationData.startIndex + 1}</span> đến <span className="font-bold text-[#4169e1]">{paginationData.endIndex}</span> của <span className="font-bold text-[#4169e1]">{paginationData.totalItems}</span> sản phẩm
                </div>
                <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-end">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={!paginationData.hasPrevious}
                    className="h-10 w-10 rounded-md border border-slate-200 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    title="Trang đầu"
                  >
                    ⟨⟨
                  </button>
                  <button
                    onClick={() => setCurrentPage(paginationData.currentPage - 1)}
                    disabled={!paginationData.hasPrevious}
                    className="h-10 w-10 rounded-md border border-slate-200 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    title="Trang trước"
                  >
                    ⟨
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, paginationData.totalPages) }, (_, i) => {
                      const page = paginationData.totalPages <= 5
                        ? i + 1
                        : paginationData.currentPage <= 3
                        ? i + 1
                        : paginationData.currentPage >= paginationData.totalPages - 2
                        ? paginationData.totalPages - 4 + i
                        : paginationData.currentPage - 2 + i;

                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`h-10 w-10 rounded-md text-sm font-bold transition ${
                            paginationData.currentPage === page
                              ? "bg-[#4169e1] text-white"
                              : "border border-slate-200 bg-white text-slate-700 hover:bg-blue-50"
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setCurrentPage(paginationData.currentPage + 1)}
                    disabled={!paginationData.hasNext}
                    className="h-10 w-10 rounded-md border border-slate-200 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    title="Trang sau"
                  >
                    ⟩
                  </button>
                  <button
                    onClick={() => setCurrentPage(paginationData.totalPages)}
                    disabled={!paginationData.hasNext}
                    className="h-10 w-10 rounded-md border border-slate-200 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    title="Trang cuối"
                  >
                    ⟩⟩
                  </button>

                  <div className="hidden sm:block h-10 border-l border-slate-200" />

                  <div className="flex items-center gap-2">
                    <label className="text-sm font-semibold text-slate-600">
                      Trang:
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={paginationData.totalPages}
                      value={paginationData.currentPage}
                      onChange={(e) => {
                        const page = Math.max(1, Math.min(paginationData.totalPages, Number(e.target.value) || 1));
                        setCurrentPage(page);
                      }}
                      className="h-10 w-16 rounded-md border border-slate-200 px-2 text-center text-sm font-bold outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
                    />
                    <span className="text-sm font-semibold text-slate-600">
                      / {paginationData.totalPages}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {exportDialogOpen ? (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm">
            <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex flex-col gap-3 border-b border-slate-200 p-5 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-sm font-bold uppercase tracking-wide text-[#4169e1]">Xuất file Excel</p>
                  <h2 className="mt-1 text-2xl font-extrabold text-slate-950">Chọn thuộc tính muốn có trong file</h2>
                  <p className="mt-2 text-sm font-semibold text-slate-500">
                    {selectedProductIds.length
                      ? `File sẽ xuất ${selectedProductIds.length} sản phẩm đã chọn.`
                      : "Chưa chọn sản phẩm cụ thể, file sẽ xuất toàn bộ danh sách sản phẩm."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setExportDialogOpen(false)}
                  className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="max-h-[70vh] overflow-y-auto p-5">
                <div className="mb-4 grid gap-3 md:grid-cols-4">
                  {productExcelColumnPresets.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setSelectedExcelColumns(preset.columns)}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50"
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-slate-950">
                        <Layers3 className="h-4 w-4 text-[#4169e1]" />
                        {preset.label}
                      </span>
                      <span className="mt-1 block text-xs font-semibold leading-5 text-slate-500">{preset.description}</span>
                    </button>
                  ))}
                </div>

                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedExcelColumns(allProductExcelColumns)}
                    className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-extrabold text-[#4169e1]"
                  >
                    Chọn tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedExcelColumns(defaultProductExcelColumns)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-extrabold text-slate-700"
                  >
                    Cột mặc định
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedExcelColumns([])}
                    className="rounded-xl border border-red-100 px-3 py-2 text-sm font-extrabold text-red-600"
                  >
                    Bỏ chọn
                  </button>
                </div>

                {formOpen ? (
                  <div className="rounded-md border border-blue-100 bg-blue-50/60 p-3">
                    <div className="grid gap-2 sm:grid-cols-3">
                      {[
                        { label: "Tên sản phẩm", done: Boolean(form.name?.trim()) },
                        { label: "Thông số", done: Boolean(form.shortDescription?.trim() || form.specifications?.length) },
                        { label: "Mô tả", done: Boolean(form.description?.trim()) },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-700">
                          {item.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-amber-500" />}
                          {item.label}
                        </div>
                      ))}
                    </div>
                    {lastImportedUrlSummary ? (
                      <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold leading-5 text-emerald-800">
                        Đã lấy từ link: {lastImportedUrlSummary.name || "chưa có tên"} · {lastImportedUrlSummary.specCount} dòng thông số · {lastImportedUrlSummary.hasDescription ? "có mô tả" : "chưa có mô tả"}.
                      </div>
                    ) : (
                      <p className="mt-2 text-xs font-semibold text-slate-500">
                        Có link thì dán để lấy tên, thông số và mô tả. Không có link thì bỏ qua và đăng tay như bình thường.
                      </p>
                    )}
                  </div>
                ) : null}

                <div className="grid gap-4 md:grid-cols-2">
                  {productExcelColumnGroups.map((group) => (
                    <section key={group.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-extrabold text-slate-950">{group.title}</h3>
                        <button
                          type="button"
                          onClick={() => {
                            const groupKeys = group.columns.map((column) => column.key);
                            const groupSelected = groupKeys.every((key) => selectedExcelColumns.includes(key));
                            setSelectedExcelColumns((current) =>
                              groupSelected
                                ? current.filter((key) => !groupKeys.includes(key))
                                : Array.from(new Set([...current, ...groupKeys]))
                            );
                          }}
                          className="text-xs font-extrabold text-[#4169e1] underline"
                        >
                          Chọn nhóm
                        </button>
                      </div>
                      <div className="grid gap-2">
                        {group.columns.map((column) => (
                          <label key={column.key} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-700">
                            <input
                              type="checkbox"
                              checked={selectedExcelColumns.includes(column.key)}
                              onChange={() =>
                                setSelectedExcelColumns((current) =>
                                  current.includes(column.key)
                                    ? current.filter((key) => key !== column.key)
                                    : [...current, column.key]
                                )
                              }
                            />
                            {column.label}
                          </label>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-bold text-slate-500">Đã chọn {selectedExcelColumns.length}/{allProductExcelColumns.length} thuộc tính.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setExportDialogOpen(false)}
                    className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-extrabold text-slate-700 transition hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={exportProductsExcel}
                    disabled={isExcelBusy || selectedExcelColumns.length === 0}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4169e1] px-5 text-sm font-extrabold text-white transition hover:bg-[#3157c9] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Download className="h-5 w-5" />
                    {isExcelBusy ? "Đang xuất..." : "Tải file Excel"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {formOpen ? (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/55 p-4">
            <div className="my-6 grid w-full max-w-7xl min-w-0 gap-4 rounded-md bg-white p-4 shadow-2xl sm:p-5 xl:grid-cols-[minmax(0,1fr)_320px]">
              <form onSubmit={saveProduct} className="space-y-5">
                <div className="flex items-center justify-between border-b pb-4">
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900">
                      {editingProduct ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm"}
                    </h2>
                    <p className="text-sm font-medium text-slate-500">
                      Điền đủ thông tin để card sản phẩm hiển thị chuẩn trên website.
                    </p>
                  </div>
                  <button type="button" onClick={() => setFormOpen(false)} className="rounded-md p-2 hover:bg-slate-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="rounded-md border border-blue-100 bg-blue-50 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="flex items-center gap-2 text-sm font-extrabold text-[#173b91]">
                        <Sparkles className="h-4 w-4" />
                        Nhập nhanh sản phẩm
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-600">
                        Nhập tên, chọn danh mục và thương hiệu, sau đó tự điền các trường lặp để tiết kiệm thời gian.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={applyQuickFill}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white transition hover:bg-[#3157c9]"
                    >
                      <Sparkles className="h-4 w-4" />
                      Tự điền thông tin
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickProductTemplates.map((template) => (
                      <button
                        key={template.key}
                        type="button"
                        onClick={() => applyQuickTemplate(template)}
                        className="rounded-md border border-blue-100 bg-white px-3 py-1.5 text-xs font-bold text-[#4169e1] transition hover:bg-blue-100"
                      >
                        {template.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-2 rounded-md border border-blue-100 bg-white p-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                    <label className="block">
                      <span className="text-xs font-extrabold uppercase text-slate-600">Lấy thông tin từ link sản phẩm</span>
                      <input
                        value={productImportUrl}
                        onChange={(event) => setProductImportUrl(event.target.value)}
                        placeholder="Dán link website bất kỳ nếu muốn lấy tên, thông số và mô tả"
                        className="mt-1 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-semibold outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={importProductFromUrl}
                      disabled={isImportingUrl || !productImportUrl.trim()}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-blue-100 bg-blue-50 px-4 text-sm font-extrabold text-[#4169e1] transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      {isImportingUrl ? "Đang lấy..." : "Lấy dữ liệu"}
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Tên sản phẩm" required value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
                  <Field label="Mã sản phẩm" value={form.productCode} placeholder="VD: HP-HDMI-2M" onChange={(value) => {
                    const currentSku = form.variants?.[0]?.sku || "";
                    const previousDefaultSku = form.productCode?.trim() ? `${form.productCode.trim()}-DEFAULT` : "";
                    const shouldSyncSku = !form.options.length && (!currentSku || currentSku === previousDefaultSku);
                    const nextForm = { ...form, productCode: value };

                    setForm({
                      ...nextForm,
                      variants: !form.options.length
                        ? [{ ...normalizeSingleVariant(nextForm), sku: shouldSyncSku && value.trim() ? `${value.trim()}-DEFAULT` : currentSku }]
                        : form.variants,
                    });
                  }} />
                  <Field label="Slug URL" value={form.slug ?? ""} placeholder="VD: cap-hdmi-2m hoặc tự sinh nếu bỏ trống" onChange={(value) => setForm({ ...form, slug: value })} />
                  <Select
                    label="Danh mục"
                    value={form.categoryId}
                    options={(categories || []).map((item) => ({ label: item.name, value: item.id }))}
                    onChange={(value) => setForm({ ...form, categoryId: value })}
                  />
                  <Select
                    label="Thương hiệu"
                    value={form.brandId}
                    options={(selectableBrands || []).map((item) => ({ label: item.name, value: item.id }))}
                    onChange={(value) => setForm({ ...form, brandId: value })}
                  />
                  <CurrencyField label="Giá gốc (Niêm yết)" value={form.originalPrice} onChange={(value) => {
                    const nextForm = { ...form, originalPrice: value || null };
                    setForm({
                      ...nextForm,
                      variants: !form.options.length
                        ? [{ ...normalizeSingleVariant(nextForm), originalPrice: value || null }]
                        : form.variants,
                    });
                  }} />
                  <Field label="Đánh giá" type="number" value={String(form.rating ?? "")} onChange={(value) => setForm({ ...form, rating: value ? Number(value) : null })} />
                  <Field label="Lượt đánh giá" type="number" value={String(form.reviewCount)} onChange={(value) => setForm({ ...form, reviewCount: Number(value) })} />
                  <Field label="Đã bán" type="number" value={String(form.soldCount)} onChange={(value) => setForm({ ...form, soldCount: Number(value) })} />
                  <Field label="Badge" value={form.badge || ""} placeholder="Bán chạy, Hot, Có VAT..." onChange={(value) => setForm({ ...form, badge: value })} />
                  <Select
                    label="Trạng thái"
                    value={form.status}
                    options={[
                      { label: "Đang bán", value: "active" },
                      { label: "Hết hàng", value: "out_of_stock" },
                      { label: "Ẩn", value: "hidden" },
                    ]}
                    onChange={(value) => setForm({ ...form, status: value })}
                  />
                </div>

                {/* UI Quản lý Biến thể (Variants System) */}
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-700 uppercase">Phân loại & Biến thể</h3>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, options: [...form.options, { name: "Màu sắc", displayName: "Màu sắc", values: [] }] })}
                      className="text-xs font-bold text-[#4169e1] hover:underline"
                    >
                      + Thêm nhóm phân loại
                    </button>
                  </div>

                  {(form.options?.length || 0) === 0 && (
                    <div className="mt-3 grid gap-3 rounded border bg-white p-3 shadow-sm md:grid-cols-[1fr_1fr_1fr]">
                      <Field label="SKU mặc định" value={normalizeSingleVariant(form).sku} placeholder="VD: HP-HDMI-2M-DEFAULT" onChange={(value) => {
                        const nextVariant = { ...normalizeSingleVariant(form), sku: value };
                        setForm({ ...form, variants: [nextVariant] });
                      }} />
                      <CurrencyField label="Giá bán" value={normalizeSingleVariant(form).price} onChange={(value) => {
                        const nextVariant = { ...normalizeSingleVariant(form), price: value };
                        setForm({ ...form, variants: [nextVariant] });
                      }} />
                      <Field label="Tồn kho" type="number" value={String(normalizeSingleVariant(form).stock)} onChange={(value) => {
                        const nextVariant = { ...normalizeSingleVariant(form), stock: Number(value) || 0 };
                        setForm({ ...form, variants: [nextVariant] });
                      }} />
                    </div>
                  )}

                  {(form.options || []).map((option: any, optIdx: number) => (
                    <div key={optIdx} className="mt-3 grid gap-3 rounded border bg-white p-3 shadow-sm md:grid-cols-[200px_1fr_40px]">
                      <Field label="Tên thuộc tính" value={option.name} placeholder="Màu sắc, Dung lượng..." onChange={(val) => {
                        const newOpts = [...form.options];
                        newOpts[optIdx].name = val;
                        setForm({ ...form, options: newOpts });
                      }} />
                      <Field label="Giá trị (cách nhau bởi dấu phẩy)" value={(option.values || []).map((v: any) => typeof v === 'string' ? v : v.value).join(", ")} placeholder="Đỏ, Xanh, Vàng..." onChange={(val) => {
                        const newOpts = [...form.options];
                        // Cho phép gõ dấu phẩy và dấu cách tự nhiên
                        newOpts[optIdx].values = val.split(",").map(v => {
                          return { value: v.trimStart(), displayValue: v.trimStart() };
                        });
                        setForm({ ...form, options: newOpts });
                      }} />
                      <button type="button" onClick={() => {
                        const nextOptions = form.options.filter((_: any, i: number) => i !== optIdx);
                        const nextForm = { ...form, options: nextOptions };
                        setForm({
                          ...nextForm,
                          variants: nextOptions.length ? form.variants : [normalizeSingleVariant(nextForm)],
                        });
                      }} className="mt-7 text-red-500 hover:text-red-700">
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  ))}

                  {(form.options?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={generateVariants}
                      className="mt-4 w-full rounded border-2 border-dashed border-blue-200 py-2 text-xs font-bold text-[#4169e1] hover:bg-blue-50"
                    >
                      Khởi tạo danh sách biến thể dựa trên phân loại trên
                    </button>
                  )}

                  {(form.options?.length || 0) > 0 && (form.variants || []).some((variant: any) => variant.optionValues?.length) && (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-300 text-slate-500 uppercase">
                            <th className="pb-2 w-[25%]">Tên Phân Loại</th>
                            <th className="pb-2 w-[20%]">Mã SKU</th>
                            <th className="pb-2 w-[20%]">Giá (đ)</th>
                            <th className="pb-2 w-[15%]">Kho</th>
                            <th className="pb-2 text-center">Ảnh màu</th>
                            <th className="pb-2 text-center">Mặc định</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(form.variants || []).map((variant: any, vIdx: number) => (
                            <tr key={vIdx} className="border-b border-slate-100">
                              <td className="py-2 font-bold text-slate-700">{variant.name}</td>
                              <td className="py-2">
                                <input className="w-24 rounded border p-1" value={variant.sku} onChange={(e) => {
                                  const newV = [...form.variants];
                                  newV[vIdx].sku = e.target.value;
                                  setForm({ ...form, variants: newV });
                                }} />
                              </td>
                              <td className="py-2">
                                <input 
                                  className="w-full rounded border border-slate-300 p-1 font-bold text-[#4169e1] outline-none focus:border-[#4169e1]" 
                                  value={variant.price ? formatCurrency(variant.price) : ""} 
                                  onChange={(e) => {
                                    const rawValue = parseCurrencyInput(e.target.value);
                                    const newV = [...form.variants];
                                    newV[vIdx] = { ...newV[vIdx], price: rawValue };
                                    setForm({ ...form, variants: newV });
                                }} />
                              </td>
                              <td className="py-2">
                                <input type="number" className="w-16 rounded border p-1" value={variant.stock} onChange={(e) => {
                                  const newV = [...form.variants];
                                  newV[vIdx].stock = Number(e.target.value);
                                  setForm({ ...form, variants: newV });
                                }} />
                              </td>
                              <td className="py-2">
                                <div className="flex justify-center">
                                  <label className="relative h-10 w-10 cursor-pointer overflow-hidden rounded border border-dashed border-slate-400 hover:border-[#4169e1]">
                                    {variant.image ? (
                                      <img src={variant.image} className="h-full w-full object-cover" />
                                    ) : (
                                      <div className="flex h-full items-center justify-center bg-white text-[10px] text-slate-400">Ảnh</div>
                                    )}
                                    <input type="file" className="sr-only" onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) uploadVariantImage(file, vIdx);
                                    }} />
                                  </label>
                                </div>
                              </td>
                              <td className="py-2 text-center">
                                <input type="radio" name="default_variant" checked={variant.isDefault} onChange={() => {
                                  const newV = form.variants.map((v: any, i: number) => ({ ...v, isDefault: i === vIdx }));
                                  setForm({ ...form, variants: newV });
                                }} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <CkRichTextEditor label="Thông số sản phẩm" value={form.shortDescription || ""} minHeight={320} onChange={(value) => setForm({ ...form, shortDescription: value })} />
                  <div className="flex flex-wrap gap-2">
                    {productSpecTemplates.map((template) => (
                      <button
                        key={template}
                        type="button"
                        onClick={() => setForm({ ...form, shortDescription: template })}
                        className="rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#4169e1] hover:bg-blue-100"
                      >
                        {template}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="text-sm font-extrabold uppercase text-slate-700">Tổng quan ảnh + nội dung</h3>
                        <p className="mt-1 text-xs font-semibold text-slate-500">
                          Tạo các khối ảnh xen kẽ chữ để hiển thị trong mô tả sản phẩm.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setOverviewSections((current) => [...current, createOverviewSection(current.length % 2 === 1)])}
                          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          + Thêm khối
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const html = buildOverviewHtml(overviewIntro, overviewSections);
                            if (!html) {
                              setError("Vui lòng nhập ít nhất một nội dung tổng quan trước khi áp dụng.");
                              return;
                            }

                            setForm((current) => ({ ...current, description: html }));
                            setError("");
                          }}
                          className="rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#4169e1] hover:bg-blue-100"
                        >
                          Áp dụng vào mô tả chi tiết
                        </button>
                      </div>
                    </div>

                    <label className="mt-4 block">
                      <span className="text-sm font-bold text-slate-700">Đoạn giới thiệu tổng quan</span>
                      <textarea
                        value={overviewIntro}
                        onChange={(event) => setOverviewIntro(event.target.value)}
                        rows={3}
                        placeholder="Nhập đoạn mô tả tổng quan hiển thị trước các khối ảnh..."
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
                      />
                    </label>

                    <div className="mt-4 space-y-3">
                      {overviewSections.map((section, sectionIndex) => (
                        <div key={section.id} className="rounded-md border border-slate-200 bg-white p-3 shadow-sm">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-extrabold text-slate-800">Khối tổng quan {sectionIndex + 1}</p>
                            <div className="flex items-center gap-3">
                              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                                <input
                                  type="checkbox"
                                  checked={section.reverse}
                                  onChange={(event) => {
                                    const nextSections = overviewSections.map((item) =>
                                      item.id === section.id ? { ...item, reverse: event.target.checked } : item
                                    );
                                    setOverviewSections(nextSections);
                                  }}
                                />
                                Đảo ảnh sang phải
                              </label>
                              <button
                                type="button"
                                onClick={() => setOverviewSections((current) => current.filter((item) => item.id !== section.id))}
                                className="text-xs font-bold text-red-600 hover:underline"
                              >
                                Xóa
                              </button>
                            </div>
                          </div>

                          <div className="grid gap-3 md:grid-cols-2">
                            <label className="block">
                              <span className="text-sm font-bold text-slate-700">URL ảnh</span>
                              <input
                                value={section.image}
                                onChange={(event) => {
                                  const nextSections = overviewSections.map((item) =>
                                    item.id === section.id ? { ...item, image: event.target.value } : item
                                  );
                                  setOverviewSections(nextSections);
                                }}
                                placeholder="https://..."
                                className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
                              />
                              <div className="mt-2 flex flex-wrap gap-2">
                                <label className="cursor-pointer rounded border border-blue-100 bg-blue-50 px-2 py-1 text-[11px] font-bold text-[#4169e1] hover:bg-blue-100">
                                  Upload ảnh
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    onChange={(event) => {
                                      const file = event.target.files?.[0];
                                      if (file) uploadOverviewImage(file, section.id);
                                      event.target.value = "";
                                    }}
                                  />
                                </label>
                                {mainPreviewSrc ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextSections = overviewSections.map((item) =>
                                        item.id === section.id ? { ...item, image: mainPreviewSrc } : item
                                      );
                                      setOverviewSections(nextSections);
                                    }}
                                    className="rounded border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                                  >
                                    Dùng ảnh chính
                                  </button>
                                ) : null}
                                {form.galleryImages.slice(0, 4).map((image, imageIndex) => (
                                  <button
                                    key={`${section.id}-${image}`}
                                    type="button"
                                    onClick={() => {
                                      const nextSections = overviewSections.map((item) =>
                                        item.id === section.id ? { ...item, image } : item
                                      );
                                      setOverviewSections(nextSections);
                                    }}
                                    className="rounded border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                                  >
                                    Gallery {imageIndex + 1}
                                  </button>
                                ))}
                              </div>
                              {section.image ? (
                                <div
                                  className="mt-3 overflow-hidden rounded-md border border-slate-200 bg-slate-50"
                                  style={{ aspectRatio: getOverviewAspectRatio(section.imageRatio) }}
                                >
                                  <img src={section.image} alt={section.title || "Tổng quan"} className="h-full w-full object-cover" />
                                </div>
                              ) : null}
                            </label>
                            <Select
                              label="Tỉ lệ ảnh"
                              value={section.imageRatio}
                              options={overviewImageRatios}
                              onChange={(value) => {
                                const nextSections = overviewSections.map((item) =>
                                  item.id === section.id ? { ...item, imageRatio: value } : item
                                );
                                setOverviewSections(nextSections);
                              }}
                            />
                            <Field
                              label="Tiêu đề"
                              value={section.title}
                              placeholder="VD: Massive Port Density"
                              onChange={(value) => {
                                const nextSections = overviewSections.map((item) =>
                                  item.id === section.id ? { ...item, title: value } : item
                                );
                                setOverviewSections(nextSections);
                              }}
                            />
                            <label className="block md:col-span-2">
                              <span className="text-sm font-bold text-slate-700">Nội dung</span>
                              <textarea
                                value={section.content}
                                onChange={(event) => {
                                  const nextSections = overviewSections.map((item) =>
                                    item.id === section.id ? { ...item, content: event.target.value } : item
                                  );
                                  setOverviewSections(nextSections);
                                }}
                                rows={3}
                                placeholder="Nhập nội dung mô tả cho khối này..."
                                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <CkRichTextEditor label="Mô tả chi tiết" value={form.description} minHeight={420} onChange={(value) => setForm({ ...form, description: value })} />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-md border border-slate-200 p-4">
                    <label className="text-sm font-bold text-slate-700">Ảnh chính</label>
                    <input ref={mainFileInputRef} type="file" accept="image/*" className="sr-only" onChange={handleMainFileChange} />
                    <button
                      type="button"
                      onClick={() => mainFileInputRef.current?.click()}
                      className="mt-3 flex min-h-28 w-full flex-col items-center justify-center rounded-md border border-dashed border-blue-200 bg-blue-50 px-4 py-5 text-center text-sm font-semibold text-[#4169e1] transition hover:bg-blue-100"
                    >
                      <UploadCloud className="mb-2 h-6 w-6" />
                      Tải ảnh từ máy
                      <span className="mt-1 text-xs text-slate-500">Hỗ trợ JPG, PNG, WEBP và tự điền URL sau khi upload</span>
                    </button>
                    <ImagePreview src={mainPreviewSrc} label="Ảnh chính đang chọn" />
                    <Field label="URL ảnh chính" value={form.image} onChange={(value) => {
                      const nextForm = { ...form, image: value };
                      setForm({
                        ...nextForm,
                        variants: !form.options.length
                          ? [{ ...normalizeSingleVariant(nextForm), image: value }]
                          : form.variants,
                      });
                    }} />
                  </div>
                  <div className="rounded-md border border-slate-200 p-4">
                    <label className="text-sm font-bold text-slate-700">Gallery ảnh</label>
                    <input ref={galleryFileInputRef} type="file" accept="image/*" multiple className="sr-only" onChange={handleGalleryFilesChange} />
                    <button
                      type="button"
                      onClick={() => galleryFileInputRef.current?.click()}
                      className="mt-3 flex min-h-28 w-full flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                    >
                      <ImagePlus className="mb-2 h-6 w-6 text-[#4169e1]" />
                      Tải nhiều ảnh gallery từ máy
                      <span className="mt-1 text-xs text-slate-500">Có thể chọn nhiều file cùng lúc</span>
                    </button>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {galleryPreviewItems.map((item) => (
                        <button
                          key={item.url}
                          type="button"
                          disabled={item.local}
                          onClick={() => setForm({ ...form, galleryImages: form.galleryImages.filter((url) => url !== item.url) })}
                          className="group relative h-16 w-16 overflow-hidden rounded-md border bg-slate-50 disabled:cursor-wait"
                        >
                          <img src={item.url} alt="" className="h-full w-full object-contain p-1" />
                          <span className="absolute inset-x-0 bottom-0 bg-slate-950/70 py-0.5 text-[10px] font-bold text-white">
                            {item.local ? "Đang tải" : "Xóa"}
                          </span>
                          {!item.local ? (
                            <span className="absolute inset-0 hidden items-center justify-center bg-red-600/80 text-xs font-bold text-white group-hover:flex">Xóa</span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 border-t pt-4">
                  <button type="button" onClick={() => setFormOpen(false)} className="rounded-md border px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                    Hủy
                  </button>
                  <button disabled={isSaving} className="flex items-center gap-2 rounded-md bg-[#4169e1] px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#3157c9] disabled:opacity-60">
                    <Save className="h-4 w-4" />
                    {isSaving ? "Đang lưu..." : "Lưu sản phẩm"}
                  </button>
                </div>
              </form>

              <aside className="min-w-0 rounded-md border border-slate-200 bg-slate-50 p-4 xl:sticky xl:top-4 xl:max-h-[calc(100vh-4rem)] xl:overflow-y-auto">
                <p className="mb-3 text-sm font-extrabold text-slate-700">Xem trước card</p>
                <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-md">
                  <div className="origin-top scale-[0.92] sm:scale-100">
                <ProductCard
                  id={editingProduct?.slug || form.slug || "preview"}
                  name={form.name || "Tên sản phẩm"}
                  brand={selectedBrand?.name}
                  specs={getPlainTextPreview(form.shortDescription || "")}
                  image={mainPreviewSrc || "/images/hp-electronics-logo-transparent.png"}
                  price={form.variants?.find(v => v.isDefault)?.price || form.variants?.[0]?.price || 0}
                  originalPrice={form.variants?.find(v => v.isDefault)?.originalPrice || form.variants?.[0]?.originalPrice || undefined}
                  rating={form.rating || 0}
                  reviewCount={form.reviewCount}
                  soldCount={form.soldCount}
                  badge={form.badge}
                  isSale={Boolean(form.variants?.[0]?.originalPrice && form.variants?.[0]?.originalPrice > (form.variants?.find(v => v.isDefault)?.price || form.variants?.[0]?.price))}
                  discountPercent={form.variants?.[0]?.originalPrice && (form.variants?.find(v => v.isDefault)?.price || form.variants?.[0]?.price) ? Math.round((((form.variants?.[0]?.originalPrice) - (form.variants?.find(v => v.isDefault)?.price || form.variants?.[0]?.price)) / (form.variants?.[0]?.originalPrice)) * 100) : 0}
                />
                  </div>
                </div>
                <div className="mt-4 rounded-md bg-white p-3 text-xs font-semibold text-slate-600">
                  <p>{`Danh mục: ${selectedCategory?.name || "Chưa chọn"}`}</p>
                  <p>{`Kho: ${previewStockTotal} sản phẩm`}</p>
                </div>
              </aside>
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayoutComponent>
  );
}

function buildImportedSpecificationsHtml(specifications: ProductSpecification[]) {
  const rows = (specifications || [])
    .filter((spec) => spec.name?.trim() && spec.value?.trim())
    .slice(0, 18)
    .map((spec) => `    <tr>
            <td><strong>${escapeHtml(spec.name.trim())}</strong></td>
            <td>${escapeHtml(spec.value.trim())}</td>
        </tr>`);

  if (!rows.length) return "";

  return `<p><strong>THÔNG SỐ KỸ THUẬT</strong></p>
<table><tbody>
${rows.join("\n")}
</tbody></table>`;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        required={required}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm font-medium outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100"
      />
    </label>
  );
}

function CurrencyField({ 
  label, 
  value, 
  onChange, 
  readOnly 
}: { label: string; value?: number | null; onChange: (value: number) => void; readOnly?: boolean }) {
  const displayValue = value ? formatCurrency(value) : "";

  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        inputMode="numeric"
        readOnly={readOnly}
        value={displayValue}
        placeholder="VD: 1.500.000 ₫"
        onChange={(event) => onChange(parseCurrencyInput(event.target.value))}
        onFocus={(event) => event.currentTarget.select()}
        className={`mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm font-bold outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100 ${readOnly ? "bg-slate-100 text-slate-500 cursor-not-allowed" : "text-slate-900"}`}
      />
    </label>
  );
}

function ImagePreview({ src, label }: { src: string; label: string }) {
  return (
    <div className="mt-3 rounded-md border border-dashed border-slate-300 bg-slate-50 p-3">
      <div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-500">
        <Eye className="h-4 w-4" />
        {label}
      </div>
      {src ? (
        <div className="flex h-40 items-center justify-center overflow-hidden rounded-md bg-white">
          <img src={src} alt={label} className="h-full w-full object-contain p-3" />
        </div>
      ) : (
        <div className="flex h-40 items-center justify-center rounded-md bg-white text-sm font-semibold text-slate-400">
          Chưa có ảnh xem trước
        </div>
      )}
    </div>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: Array<{ label: string; value: string }>; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm font-bold outline-none transition focus:border-[#4169e1] focus:ring-2 focus:ring-blue-100">
        {(options || []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
