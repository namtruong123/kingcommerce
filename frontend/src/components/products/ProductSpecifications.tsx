"use client";

import React, { useMemo } from "react";
import { Product } from "@/services/product.service";
import { ChevronRight } from "lucide-react";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogHtml, localizeCatalogText } from "@/lib/i18n/catalog-localization";

interface ProductSpecificationsProps {
  product: Product;
}

type SpecificationRow = {
  label: string;
  value: string;
  groupName?: string;
};

export const ProductSpecifications: React.FC<ProductSpecificationsProps> = ({ product }) => {
  const { language, t } = useLocalization();
  const structuredRows = useMemo<SpecificationRow[]>(() => {
    const specificationRows = product.specifications
      ?.filter((item) => item.name || item.value || item.groupName)
      .map((item) => ({
        label: item.name || item.groupName || "Thông số",
        value: item.value,
        groupName: item.groupName,
      })) || [];

    if (specificationRows.length) return specificationRows;

    const attributeRows = product.attributes?.map((item) => ({ label: item.name, value: item.value, groupName: "" })) || [];
    if (attributeRows.length) return attributeRows;

    const optionLabels = product.options?.length
      ? product.options.map((option) => option.displayName || option.name).join(", ")
      : "";
    const optionValues = product.options?.length
      ? product.options.flatMap((option) => option.values.map((value) => value.displayValue || value.value))
      : Array.from(new Set((product.variants || []).flatMap((variant) => variant.optionValues || [])));

    const fallbackRows: Array<SpecificationRow | null> = [
      product.productCode ? { label: t("product.code", "Product code"), value: product.productCode, groupName: "" } : null,
      product.brand ? { label: t("product.brand", "Brand"), value: product.brand, groupName: "" } : null,
      product.category ? { label: t("product.category", "Category"), value: localizeCatalogText(product.category, language), groupName: "" } : null,
      optionValues.length
        ? {
            label: localizeCatalogText(optionLabels || t("product.option", "Option"), language),
            value: localizeCatalogText(optionValues.join(", "), language),
            groupName: t("product.variant", "Variant"),
          }
        : null,
      product.stock > 0 ? { label: t("product.status", "Status"), value: t("product.stockCount", "In stock: {count} products", { count: product.stock }), groupName: "" } : null,
    ];

    return fallbackRows.filter((row): row is SpecificationRow => Boolean(row?.label && row.value));
  }, [language, product.attributes, product.brand, product.category, product.options, product.productCode, product.specifications, product.stock, product.variants, t]);
  const rawSpecs = product.specs || "";
  const containsHtml = useMemo(() => /<\/?[a-z][\s\S]*>/i.test(rawSpecs), [rawSpecs]);
  const htmlTable = useMemo(() => parseHtmlSpecificationTable(rawSpecs), [rawSpecs]);
  const rows = useMemo(() => {
    if (containsHtml) return [];

    if (structuredRows.length) {
      return structuredRows;
    }

    return parseSpecificationRows(rawSpecs);
  }, [containsHtml, rawSpecs, structuredRows]);

  if (!containsHtml && !rows.length) {
    return null;
  }

  return (
    <section id="product-specifications" className="cps-block-technicalInfo rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="box-title mb-3 flex items-center justify-between gap-3">
        <h2 className="title text-lg font-extrabold text-slate-950">{t("product.technicalSpecs", "Technical specifications")}</h2>
        <button
          type="button"
          className="button button__show-modal-technical flex h-9 items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-3 text-sm font-extrabold text-[#4169e1] transition hover:border-blue-200 hover:bg-blue-50"
        >
          {t("common.viewAll", "View all")}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {containsHtml && htmlTable.rows.length ? (
        <div className="overflow-hidden rounded-md border border-slate-200">
          {htmlTable.title ? (
            <div className="border-b border-slate-200 bg-white px-3 py-3 text-sm font-extrabold uppercase text-slate-900">
              {localizeCatalogText(htmlTable.title, language)}
            </div>
          ) : null}
          <table className="technical-content w-full border-collapse text-sm">
            <tbody>
              {htmlTable.rows.map((row, index) => (
                <tr key={`${row.label}-${row.value}-${index}`} className={index % 2 === 0 ? "bg-slate-50" : "bg-white"}>
                  <td className="w-2/5 border border-slate-200 px-3 py-3 align-top font-extrabold text-slate-700">
                    {localizeCatalogText(row.label, language)}
                  </td>
                  <td className="border border-slate-200 px-3 py-3 align-top font-semibold text-slate-900">
                    {localizeCatalogText(row.value, language)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : containsHtml ? (
        <div
          className="technical-html-content rounded-md border border-slate-200 p-3 text-sm leading-7 text-slate-700"
          dangerouslySetInnerHTML={{ __html: localizeCatalogHtml(sanitizeRichHtml(rawSpecs), language) }}
        />
      ) : (
      <div className="overflow-hidden rounded-md border border-slate-200">
        <table className="technical-content w-full text-sm">
          <tbody>
            {rows.slice(0, 12).map((row, index) => (
              <tr key={`${row.label}-${row.value}`} className={`technical-content-item ${index % 2 === 0 ? "bg-slate-50" : "bg-white"}`}>
                <td className="w-2/5 border-b border-slate-200 px-3 py-3 font-bold text-slate-700 last:border-b-0">
                  {row.groupName ? `${localizeCatalogText(row.groupName, language)} - ${localizeCatalogText(row.label, language)}` : localizeCatalogText(row.label, language)}
                </td>
                <td className="whitespace-pre-line border-b border-slate-200 px-3 py-3 font-semibold text-slate-900 last:border-b-0">
                  {localizeCatalogText(row.value, language)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      <p className="mt-3 text-xs font-semibold text-slate-500">
        {t("product.specNote", "Specifications may vary by batch. Huy Phat will confirm before delivery or quotation.")}
      </p>
    </section>
  );
};

function parseHtmlSpecificationTable(html: string) {
  const title = cleanHtmlText(html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "");
  const rows = Array.from(html.matchAll(/<tr[\s\S]*?<\/tr>/gi))
    .map((rowMatch) => {
      const cells = Array.from(rowMatch[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi))
        .map((cellMatch) => cleanHtmlText(cellMatch[1]))
        .filter(Boolean);

      if (cells.length < 2) return null;

      return {
        label: cells[0],
        value: cells.slice(1).join(" "),
      };
    })
    .filter((row): row is { label: string; value: string } => Boolean(row));

  return { title, rows };
}

function cleanHtmlText(value: string) {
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
    .replace(/&Ocirc;/g, "Ô")
    .replace(/&ocirc;/g, "ô")
    .replace(/&Atilde;/g, "Ã")
    .replace(/&atilde;/g, "ã")
    .replace(/&iacute;/g, "í")
    .replace(/&agrave;/g, "à")
    .replace(/&aacute;/g, "á")
    .replace(/&acirc;/g, "â")
    .replace(/&eacute;/g, "é")
    .replace(/&ecirc;/g, "ê")
    .replace(/\s+/g, " ")
    .trim();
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

function parseSpecificationRows(specs: string): SpecificationRow[] {
  return specs
    .split(/\n|\|/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item, index) => {
      const separatorIndex = item.search(/[:：]/);
      if (separatorIndex > 0) {
        return {
          label: item.slice(0, separatorIndex).trim(),
          value: item.slice(separatorIndex + 1).trim(),
        };
      }

      return { label: `Thông số ${index + 1}`, value: item };
    })
    .filter((row) => row.label && row.value);
}
