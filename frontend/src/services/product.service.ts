import apiClient from "@/lib/api";
import { slugifyProductName } from "@/lib/product-routes";

// Type definitions
export interface Product {
  id: string;
  name: string;
  slug?: string;
  productCode?: string;
  brand: string;
  brandId?: string;
  brandSlug?: string;
  categorySlug?: string;
  description: string;
  overviewHtml?: string;
  overviewJson?: string;
  specs?: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  discountPercent?: number;
  rating: number;
  reviewCount: number;
  soldCount?: number;
  badge?: string;
  image: string;
  thumbnail?: string;
  images?: string[];
  galleryImages?: string[];
  categoryId: string;
  category?: string;
  stock: number;
  isHot?: boolean;
  isSale?: boolean;
  badges?: string[];
  attributes?: ProductAttribute[];
  specifications?: ProductSpecification[];
  options?: ProductOption[];
  variants?: ProductVariant[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductAttribute {
  id: string;
  name: string;
  value: string;
}

export interface ProductSpecification {
  groupName: string;
  name: string;
  value: string;
}

export interface ProductOption {
  id?: string;
  name: string;
  displayName: string;
  values: ProductOptionValue[];
}

export interface ProductOptionValue {
  id?: string;
  value: string;
  displayValue: string;
  colorCode?: string | null;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku?: string;
  price: number;
  originalPrice?: number | null;
  stock: number;
  image?: string | null;
  isDefault?: boolean;
  optionValues?: string[];
}

export interface ProductsResponse {
  data: Product[];
  totalCount: number;
  pageCount: number;
  pageNumber: number;
  pageSize: number;
}

export interface ProductSuggestionResponse {
  data: Product[];
  suggestedKeywords?: string[];
}

export interface ProductsQueryParams {
  pageNumber?: number;
  page?: number;
  pageSize?: number;
  searchTerm?: string;
  search?: string;
  categoryId?: string;
  category?: string;
  brandId?: string;
  brand?: string;
  brandIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sortBy?: "newest" | "price-asc" | "price-desc" | "rating" | "popularity";
}

class ProductService {
  /**
   * Get all products with pagination and filters
   */
  async getProducts(params?: ProductsQueryParams) {
    try {
      const response = await apiClient.get<ProductsResponse>("/products", {
        params: {
          page: params?.page || params?.pageNumber || 1,
          pageSize: params?.pageSize || 12,
          search: params?.search || params?.searchTerm || undefined,
          categoryId: params?.categoryId || undefined,
          category: params?.category || undefined,
          brandId: params?.brandId || params?.brandIds?.[0] || undefined,
          brand: params?.brand || undefined,
          minPrice: params?.minPrice || undefined,
          maxPrice: params?.maxPrice || undefined,
          minRating: params?.minRating || undefined,
          sortBy: params?.sortBy?.replace("-", "_") || "newest",
        },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching products:", error);
      throw error;
    }
  }

  /**
   * Get single product by ID
   */
  async getProductById(id: string) {
    try {
      const response = await apiClient.get<{ data?: Product } | Product>(`/products/${encodeURIComponent(id)}`);
      return "data" in response.data && response.data.data ? response.data.data : (response.data as Product);
    } catch (error) {
      const fallbackProduct = await this.findProductByRouteParam(id).catch(() => null);
      if (fallbackProduct) return fallbackProduct;

      console.error(`Error fetching product ${id}:`, error);
      throw error;
    }
  }

  private async findProductByRouteParam(value: string) {
    const routeParam = decodeURIComponent(value || "").trim();
    if (!routeParam) return null;

    const normalizedRouteParam = slugifyProductName(routeParam);
    const response = await this.getProducts({
      search: routeParam.replace(/-/g, " "),
      page: 1,
      pageSize: 48,
    });

    return response.data.find((product) => {
      const candidates = [
        product.id,
        product.slug,
        product.productCode,
        slugifyProductName(product.name),
      ].filter(Boolean);

      return candidates.some((candidate) => {
        const normalizedCandidate = slugifyProductName(String(candidate));
        return normalizedCandidate === normalizedRouteParam || String(candidate) === routeParam;
      });
    }) ?? null;
  }

  /**
   * Search products
   */
  async searchProducts(searchTerm: string, params?: ProductsQueryParams) {
    return this.getProducts({
      ...params,
      searchTerm,
    });
  }

  async getSuggestions(search: string, limit = 8, category?: string) {
    const response = await apiClient.get<ProductSuggestionResponse>("/products/suggestions", {
      params: {
        search,
        category,
        limit,
      },
    });
    return response.data;
  }

  /**
   * Get featured products
   */
  async getFeaturedProducts(limit: number = 8) {
    try {
      const response = await apiClient.get<ProductsResponse>("/products", {
        params: {
          pageNumber: 1,
          pageSize: limit,
          sortBy: "popularity",
        },
      });
      return response.data.data;
    } catch (error) {
      console.error("Error fetching featured products:", error);
      throw error;
    }
  }

  /**
   * Get products by category
   */
  async getProductsByCategory(categoryId: string, params?: ProductsQueryParams) {
    return this.getProducts({
      ...params,
      categoryId,
    });
  }

  /**
   * Get sale products
   */
  async getSaleProducts(params?: ProductsQueryParams) {
    try {
      const response = await apiClient.get<ProductsResponse>("/products", {
        params: {
          ...params,
          pageNumber: params?.pageNumber || 1,
          pageSize: params?.pageSize || 12,
          sortBy: "newest",
        },
      });
      // Filter for sale products
      return {
        ...response.data,
        data: response.data.data.filter((p) => p.isSale),
      };
    } catch (error) {
      console.error("Error fetching sale products:", error);
      throw error;
    }
  }

  /**
   * Get related products
   */
  async getRelatedProducts(productId: string, limit: number = 8) {
    try {
      const product = await this.getProductById(productId);
      const response = await apiClient.get<ProductsResponse>("/products", {
        params: {
          pageNumber: 1,
          pageSize: limit,
          categoryId: product.categoryId,
        },
      });
      return response.data.data.filter((p) => p.id !== product.id);
    } catch (error) {
      console.error("Error fetching related products:", error);
      throw error;
    }
  }

  /**
   * Get product filters (categories, brands, price range)
   */
  async getProductFilters() {
    try {
      const response = await apiClient.get("/products/filters");
      return response.data.data;
    } catch (error) {
      console.error("Error fetching product filters:", error);
      throw error;
    }
  }
}

export const productService = new ProductService();
