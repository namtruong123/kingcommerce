"use client";

import React, { useEffect, useState } from "react";
import { SlidersHorizontal, Star, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CatalogBrand, CatalogCategory, catalogService } from "@/services/catalog.service";
import { useLocalization } from "@/lib/i18n/useLocalization";
import { localizeCatalogText } from "@/lib/i18n/catalog-localization";

export interface ProductFilters {
  categories: string[];
  brands: string[];
  priceRange: [number, number];
  rating: number;
  availability: boolean;
}

interface ProductFilterSidebarProps {
  onFiltersChange: (filters: ProductFilters) => void;
  onMobileClose?: () => void;
  initialCategories?: string[];
  initialBrands?: string[];
}

const pricePresets: Array<{ label: string; value: [number, number] }> = [
  { label: "Dưới 500 nghìn", value: [0, 500000] },
  { label: "500 nghìn - 1 triệu", value: [500000, 1000000] },
  { label: "1 - 3 triệu", value: [1000000, 3000000] },
  { label: "3 - 10 triệu", value: [3000000, 10000000] },
  { label: "Trên 10 triệu", value: [10000000, 50000000] },
];

export const ProductFilterSidebar: React.FC<ProductFilterSidebarProps> = ({ onFiltersChange, onMobileClose, initialCategories = [], initialBrands = [] }) => {
  const { language, t } = useLocalization();
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [brands, setBrands] = useState<CatalogBrand[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialCategories);
  const [selectedBrands, setSelectedBrands] = useState<string[]>(initialBrands);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000000]);
  const [selectedRating, setSelectedRating] = useState(0);
  const [inStock, setInStock] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      const [nextCategories, nextBrands] = await Promise.all([
        catalogService.getFlatCategories(),
        catalogService.getBrands(),
      ]);

      if (!isMounted) return;
      setCategories(nextCategories);
      setBrands(nextBrands);
    }

    loadCatalog().catch(() => {
      if (!isMounted) return;
      setCategories([]);
      setBrands([]);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setSelectedCategories(initialCategories);
    setSelectedBrands(initialBrands);
  }, [initialCategories, initialBrands]);

  const updateFilters = (
    nextCategories = selectedCategories,
    nextBrands = selectedBrands,
    nextPrice = priceRange,
    nextRating = selectedRating,
    nextAvailability = inStock
  ) => {
    onFiltersChange({
      categories: nextCategories,
      brands: nextBrands,
      priceRange: nextPrice,
      rating: nextRating,
      availability: nextAvailability,
    });
  };

  const toggleCategory = (categorySlug: string) => {
    const next = selectedCategories.includes(categorySlug)
      ? selectedCategories.filter((item) => item !== categorySlug)
      : [...selectedCategories, categorySlug];
    setSelectedCategories(next);
    updateFilters(next);
  };

  const toggleBrand = (brandSlug: string) => {
    const next = selectedBrands.includes(brandSlug) ? selectedBrands.filter((item) => item !== brandSlug) : [...selectedBrands, brandSlug];
    setSelectedBrands(next);
    updateFilters(selectedCategories, next);
  };

  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedBrands([]);
    setPriceRange([0, 50000000]);
    setSelectedRating(0);
    setInStock(false);
    onFiltersChange({ categories: [], brands: [], priceRange: [0, 50000000], rating: 0, availability: false });
  };

  return (
    <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <SlidersHorizontal className="h-4 w-4 text-[#4169e1]" />
          {t("common.filter", "Filter")}
        </h2>
        {onMobileClose ? (
          <button onClick={onMobileClose} className="md:hidden" aria-label="Đóng bộ lọc">
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <FilterSection title={t("nav.categories")}>
        {categories.map((category) => (
          <label key={category.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm font-semibold text-slate-700 hover:bg-blue-50">
            <input
              type="checkbox"
              checked={selectedCategories.includes(category.slug)}
              onChange={() => toggleCategory(category.slug)}
              className="h-4 w-4 rounded border-slate-300 accent-[#4169e1]"
            />
            {localizeCatalogText(category.name, language)}
          </label>
        ))}
        {categories.length === 0 ? <p className="text-sm font-semibold text-slate-400">Chưa có danh mục.</p> : null}
      </FilterSection>

      <FilterSection title={t("product.brand", "Brand")}>
        <div className="flex flex-wrap gap-2">
          {brands.map((brand) => (
            <button
              key={brand.id}
              onClick={() => toggleBrand(brand.slug)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-extrabold ${
                selectedBrands.includes(brand.slug)
                  ? "border-[#4169e1] bg-blue-50 text-[#4169e1]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
              }`}
            >
              {brand.name}
            </button>
          ))}
          {brands.length === 0 ? <p className="text-sm font-semibold text-slate-400">Chưa có thương hiệu.</p> : null}
        </div>
      </FilterSection>

      <FilterSection title="Khoảng giá">
        <div className="space-y-2">
          {pricePresets.map((preset) => (
            <button
              key={preset.label}
              onClick={() => {
                setPriceRange(preset.value);
                updateFilters(selectedCategories, selectedBrands, preset.value);
              }}
              className={`w-full rounded-md border px-3 py-2 text-left text-sm font-bold ${
                priceRange[0] === preset.value[0] && priceRange[1] === preset.value[1]
                  ? "border-[#4169e1] bg-blue-50 text-[#4169e1]"
                  : "border-slate-200 text-slate-700 hover:border-blue-200"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title={t("product.reviews", "Reviews")}>
        <div className="space-y-2">
          {[5, 4, 3].map((rating) => (
            <button
              key={rating}
              onClick={() => {
                const next = selectedRating === rating ? 0 : rating;
                setSelectedRating(next);
                updateFilters(selectedCategories, selectedBrands, priceRange, next);
              }}
              className={`flex w-full items-center gap-2 rounded-md border px-3 py-2 text-sm font-bold ${
                selectedRating === rating ? "border-[#4169e1] bg-blue-50 text-[#4169e1]" : "border-slate-200 text-slate-700"
              }`}
            >
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} className={`h-3.5 w-3.5 ${index < rating ? "fill-yellow-400 text-yellow-400" : "text-slate-300"}`} />
              ))}
              {t("filter.andUp", "and up")}
            </button>
          ))}
        </div>
      </FilterSection>

      <label className="mb-4 flex cursor-pointer items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(event) => {
            setInStock(event.target.checked);
            updateFilters(selectedCategories, selectedBrands, priceRange, selectedRating, event.target.checked);
          }}
          className="h-4 w-4 rounded border-slate-300 accent-[#4169e1]"
        />
        Chỉ hiện sản phẩm còn hàng
      </label>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="primary" className="h-10">
          Áp dụng
        </Button>
        <Button variant="outline" className="h-10" onClick={resetFilters}>
          Xóa lọc
        </Button>
      </div>
    </div>
  );
};

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5 border-b border-slate-100 pb-5 last:border-b-0">
      <h3 className="mb-3 text-sm font-extrabold text-slate-900">{title}</h3>
      {children}
    </section>
  );
}
