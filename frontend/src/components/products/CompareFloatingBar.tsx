"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { GitCompare, ShoppingCart, Trash2, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { getProductPageHref } from "@/lib/product-routes";
import { productService, type Product } from "@/services/product.service";
import { useCompareStore } from "@/stores/compare.store";
import { useLocalization } from "@/lib/i18n/useLocalization";

export function CompareFloatingBar() {
  const items = useCompareStore((state) => state.items);
  const hydrate = useCompareStore((state) => state.hydrate);
  const isReady = useCompareStore((state) => state.isReady);
  const removeFromCompare = useCompareStore((state) => state.removeFromCompare);
  const clearCompare = useCompareStore((state) => state.clearCompare);
  const { addItem } = useCart();
  const { formatCurrency } = useLocalization();
  const [isOpen, setIsOpen] = React.useState(false);
  const [detailMap, setDetailMap] = React.useState<Record<string, Product>>({});

  React.useEffect(() => {
    if (!isReady) hydrate();
  }, [hydrate, isReady]);

  React.useEffect(() => {
    if (!items.length) return;
    let ignore = false;

    Promise.all(
      items.map((item) =>
        productService
          .getProductById(item.id)
          .then((product) => [item.id, product] as const)
          .catch(() => [item.id, item] as const)
      )
    ).then((entries) => {
      if (!ignore) setDetailMap(Object.fromEntries(entries));
    });

    return () => {
      ignore = true;
    };
  }, [items]);

  const compareItems = React.useMemo(() => items.map((item) => detailMap[item.id] || item), [detailMap, items]);
  const compareRows = React.useMemo(() => buildCompareRows(compareItems, formatCurrency), [compareItems, formatCurrency]);
  const differentRowCount = React.useMemo(() => compareRows.filter((row) => hasDifferentValues(row.values)).length, [compareRows]);
  const compatibility = React.useMemo(() => getCompareCompatibility(compareItems), [compareItems]);

  if (!items.length) return null;

  return (
    <div className="fixed bottom-[88px] left-2 right-2 z-[60] mx-auto max-w-6xl md:bottom-4 md:left-3 md:right-3">
      <div className="overflow-hidden rounded-md border border-blue-200 bg-white shadow-2xl shadow-blue-950/15">
        <div className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" onClick={() => setIsOpen((value) => !value)} className="flex min-w-0 items-center gap-2 text-left">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-blue-50 text-[#4169e1]">
              <GitCompare className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-black text-slate-950">So sánh sản phẩm ({items.length}/4)</span>
              <span className="block truncate text-xs font-semibold text-slate-500">{items.map((item) => item.name).join(" | ")}</span>
            </span>
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={() => setIsOpen((value) => !value)} className="h-10 rounded-md bg-[#4169e1] px-4 text-sm font-black text-white">
              {isOpen ? "Thu gọn" : "Xem bảng so sánh"}
            </button>
            <button type="button" onClick={clearCompare} className="grid h-10 w-10 place-items-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Xóa so sánh">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {isOpen ? (
          <div className="max-h-[72vh] overflow-y-auto border-t border-slate-200 p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-bold text-slate-700">
              <span>{compareItems.length} sản phẩm đang so sánh</span>
              <span>{compareRows.length} tiêu chí, {differentRowCount} điểm khác nhau</span>
            </div>
            {!compatibility.sameType ? (
              <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold leading-5 text-amber-800">
                Nen so sanh san pham cung nhom. Hien tai bang dang co: {compatibility.labels.join(" / ")}.
              </div>
            ) : null}
            <div className="overflow-x-auto rounded-md border border-slate-200">
              <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="sticky left-0 top-0 z-20 w-44 border-b border-r border-slate-200 bg-slate-50 px-3 py-3 text-left font-black text-slate-900">
                      Tiêu chí
                    </th>
                    {compareItems.map((product) => (
                      <th key={product.id} className="sticky top-0 z-10 w-64 border-b border-r border-slate-200 bg-white px-3 py-3 align-top last:border-r-0">
                        <div className="relative mx-auto h-28 w-28 rounded-md bg-slate-50">
                          <Image src={product.image || product.thumbnail || "/placeholder.png"} alt={product.name} fill sizes="112px" className="object-contain p-2" />
                        </div>
                        <Link href={getProductPageHref(product)} className="mt-2 line-clamp-2 block min-h-10 text-left font-black leading-5 text-slate-950 hover:text-[#4169e1]">
                          {product.name}
                        </Link>
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            onClick={() => addItem(product.id, 1, undefined, product)}
                            className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-md bg-[#ff9418] text-xs font-black text-white hover:bg-[#ea7b0b]"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Giỏ
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCompare(product.id)}
                            className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 text-slate-500 hover:text-[#d70018]"
                            aria-label="Bỏ khỏi so sánh"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compareRows.map((row, index) => {
                    const different = hasDifferentValues(row.values);
                    const showGroup = index === 0 || compareRows[index - 1].group !== row.group;
                    return (
                      <React.Fragment key={`${row.group}-${row.label}`}>
                        {showGroup ? (
                          <tr>
                            <td colSpan={compareItems.length + 1} className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs font-black uppercase tracking-wide text-slate-600">
                              {row.group}
                            </td>
                          </tr>
                        ) : null}
                        <tr className={different ? "bg-amber-50/45" : "bg-white"}>
                          <td className="sticky left-0 z-10 border-b border-r border-slate-200 bg-inherit px-3 py-3 align-top font-black text-slate-800">
                            {row.label}
                          </td>
                          {compareItems.map((product) => (
                            <td key={product.id} className="border-b border-r border-slate-200 px-3 py-3 align-top font-semibold leading-6 text-slate-700 last:border-r-0">
                              {row.values[product.id] || <span className="text-slate-400">Chưa có thông tin</span>}
                            </td>
                          ))}
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs font-bold leading-5 text-slate-500">
              Hệ thống tự gom giá, mô tả và thông số kỹ thuật từ dữ liệu chi tiết sản phẩm. Các dòng nền vàng là điểm khác nhau để dễ đối chiếu.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

type CompareRow = {
  label: string;
  group: "Tổng quan" | "Thông số kỹ thuật";
  values: Record<string, React.ReactNode>;
};

type ComparableSpecMap = {
  labels: Map<string, string>;
  values: Map<string, string>;
};

function buildCompareRows(products: Product[], formatPrice: (value: number) => string): CompareRow[] {
  const specMaps = products.map((product) => ({ product, specs: extractComparableSpecs(product) }));
  const getSpecValue = (product: Product, aliases: string[]) => {
    const entry = specMaps.find((item) => item.product.id === product.id);
    if (!entry) return "";

    return aliases.map((alias) => entry.specs.values.get(alias)).find((value) => value && value.trim()) || "";
  };

  const baseRows: CompareRow[] = [
    createRow("Giá bán", products, (product) => formatPrice(product.price)),
    createRow("Giá niêm yết", products, (product) => product.originalPrice && product.originalPrice > product.price ? formatPrice(product.originalPrice) : "Không có"),
    createRow("Thương hiệu", products, (product) => product.brand || getSpecValue(product, ["thuong-hieu", "hang-san-xuat", "brand"]) || "Chưa có thông tin"),
    createRow("Danh mục", products, (product) => product.category || getSpecValue(product, ["danh-muc", "dong-san-pham", "loai-san-pham"]) || "Chưa phân loại"),
    createRow("Mã sản phẩm", products, (product) => product.productCode || getSpecValue(product, ["ma-san-pham", "ma-sp", "ma-hang", "model", "sku", "part-number"]) || product.id),
    createRow("Tồn kho", products, (product) => product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Tạm hết hàng"),
    createRow("Đánh giá", products, (product) => `${Number(product.rating || 0).toFixed(1)}/5 (${product.reviewCount || 0} đánh giá)`),
    createRow("Mô tả", products, (product) => cleanText((product as Product & { shortDescription?: string }).shortDescription || product.description || "").slice(0, 260)),
  ];

  const labels = Array.from(new Set(specMaps.flatMap((entry) => Array.from(entry.specs.values.keys())))).filter((label) => !isBaseCompareSpec(label));
  const specRows = labels.map((label) => ({
    group: "Thông số kỹ thuật" as const,
    label: getDisplaySpecLabel(label, specMaps),
    values: Object.fromEntries(specMaps.map(({ product, specs }) => [product.id, specs.values.get(label) || ""])) as Record<string, React.ReactNode>,
  })).sort((a, b) => getSpecPriority(a.label) - getSpecPriority(b.label) || countFilledValues(b.values) - countFilledValues(a.values) || a.label.localeCompare(b.label, "vi"));

  return [...baseRows, ...specRows].filter((row) => Object.values(row.values).some((value) => String(value || "").trim()));
}

function createRow(label: string, products: Product[], getValue: (product: Product) => React.ReactNode): CompareRow {
  return {
    label,
    group: "Tổng quan",
    values: Object.fromEntries(products.map((product) => [product.id, getValue(product)])) as Record<string, React.ReactNode>,
  };
}

function extractComparableSpecs(product: Product): ComparableSpecMap {
  const specs: ComparableSpecMap = {
    labels: new Map<string, string>(),
    values: new Map<string, string>(),
  };
  const setSpec = (rawLabel: string | undefined, rawValue: string | undefined, overwrite = false) => {
    const label = normalizeSpecLabel(rawLabel);
    const value = cleanText(rawValue || "");
    if (!label || !value || (!overwrite && specs.values.has(label))) return;

    specs.labels.set(label, cleanText(rawLabel || ""));
    specs.values.set(label, value);
  };

  product.specifications?.forEach((item) => {
    setSpec(item.name || item.groupName, item.value, true);
  });

  product.attributes?.forEach((item) => {
    setSpec(item.name, item.value);
  });

  parseSpecsText(product.specs || "").forEach((row) => {
    setSpec(row.label, row.value);
  });

  product.options?.forEach((option) => {
    const value = option.values?.map((item) => item.displayValue || item.value).filter(Boolean).join(", ");
    setSpec(option.displayName || option.name, value);
  });

  return specs;
}

function parseSpecsText(specs: string) {
  const rows = new Map<string, { label: string; value: string }>();
  if (!specs.trim()) return rows;

  const htmlRows = Array.from(specs.matchAll(/<tr[\s\S]*?<\/tr>/gi));
  if (htmlRows.length) {
    htmlRows.forEach((rowMatch) => {
      const cells = Array.from(rowMatch[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi))
        .map((cellMatch) => cleanText(cellMatch[1]))
        .filter(Boolean);
      if (cells.length >= 2) rows.set(normalizeSpecLabel(cells[0]), { label: cells[0], value: cells.slice(1).join(" ") });
    });
    return rows;
  }

  specs
    .split(/\n|\|/)
    .map((item) => cleanText(item))
    .filter(Boolean)
    .forEach((item, index) => {
      const separatorIndex = item.search(/[:：]/);
      if (separatorIndex > 0) {
        const label = item.slice(0, separatorIndex).trim();
        rows.set(normalizeSpecLabel(label), { label, value: item.slice(separatorIndex + 1).trim() });
      } else {
        const label = `Thông số ${index + 1}`;
        rows.set(normalizeSpecLabel(label), { label, value: item });
      }
    });

  return rows;
}

function hasDifferentValues(values: Record<string, React.ReactNode>) {
  const normalized = Object.values(values)
    .map((value) => String(value || "").trim().toLowerCase())
    .filter(Boolean);
  return new Set(normalized).size > 1;
}

function countFilledValues(values: Record<string, React.ReactNode>) {
  return Object.values(values).filter((value) => String(value || "").trim()).length;
}

function getCompareCompatibility(products: Product[]) {
  const keys = products
    .map((product) => normalizeSpecLabel(product.categorySlug || product.category || product.brand || ""))
    .filter(Boolean);
  const labels = Array.from(new Set(products.map((product) => product.category || product.brand || "Khac").filter(Boolean)));
  return {
    sameType: keys.length <= 1 || new Set(keys).size <= 1,
    labels,
  };
}

function getSpecPriority(label: string) {
  const normalized = normalizeSpecLabel(label);
  const priority = [
    "kieu-ket-noi",
    "ket-noi",
    "giao-dien-ket-noi",
    "che-do-ket-noi",
    "cong-ket-noi",
    "dpi-toi-da",
    "do-phan-giai",
    "chieu-dai-cap",
    "kich-thuoc",
    "kich-thuoc-hop",
    "layout",
    "switch",
    "pin",
    "trong-luong",
    "mau-sac",
    "bao-hanh",
  ];
  const index = priority.findIndex((item) => normalized.includes(item));
  return index >= 0 ? index : 999;
}

function normalizeSpecLabel(value?: string) {
  return removeVietnameseTone(cleanText(value || ""))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getDisplaySpecLabel(label: string, specMaps: Array<{ product: Product; specs: ComparableSpecMap }>) {
  const originalLabel = specMaps
    .map((entry) => entry.specs.labels.get(label))
    .filter((value): value is string => Boolean(value && value.trim()))
    .sort((a, b) => b.length - a.length)[0];

  if (originalLabel) return originalLabel;

  const displayLabels: Record<string, string> = {
    "pin": "Pin",
    "trong-luong": "Trọng lượng",
    "kich-thuoc-hop": "Kích thước hộp",
    "mau-sac": "Màu sắc",
    "kich-thuoc": "Kích thước",
    "do-phan-giai": "Độ phân giải",
    "dong-san-pham": "Dòng sản phẩm",
    "loai-san-pham": "Loại sản phẩm",
    "loai-chuot": "Loại chuột",
    "loai-ban-phim": "Loại bàn phím",
    "kieu-ket-noi": "Kiểu kết nối",
    "ket-noi": "Kết nối",
    "giao-dien-ket-noi": "Giao diện kết nối",
    "che-do-ket-noi": "Chế độ kết nối",
    "dpi-toi-da": "DPI tối đa",
    "so-phim": "Số phím",
    "switch": "Switch",
    "layout": "Layout",
    "den-led": "Đèn LED",
    "bao-hanh": "Bảo hành",
  };

  return displayLabels[label] || label.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

function isBaseCompareSpec(label: string) {
  return new Set(["thuong-hieu", "hang-san-xuat", "brand", "ma-san-pham", "ma-sp", "ma-hang", "model", "sku", "part-number", "danh-muc", "category"]).has(label);
}

function removeVietnameseTone(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

function cleanText(value: string) {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}
