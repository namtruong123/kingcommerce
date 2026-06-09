import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { productService, Product, ProductsResponse, ProductsQueryParams } from "@/services/product.service";

/**
 * Hook to fetch products with pagination and filters
 */
export const useProducts = (
  params?: ProductsQueryParams
): UseQueryResult<ProductsResponse, Error> => {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => productService.getProducts(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
  });
};

/**
 * Hook to fetch single product by ID
 */
export const useProduct = (id: string): UseQueryResult<Product, Error> => {
  return useQuery({
    queryKey: ["products", id],
    queryFn: () => productService.getProductById(id),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10,
    enabled: !!id, // Only fetch if id is provided
  });
};

/**
 * Hook to search products
 */
export const useSearchProducts = (
  searchTerm: string,
  params?: ProductsQueryParams
): UseQueryResult<ProductsResponse, Error> => {
  return useQuery({
    queryKey: ["products", "search", searchTerm, params],
    queryFn: () => productService.searchProducts(searchTerm, params),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    enabled: searchTerm.length > 0, // Only fetch if search term has content
  });
};

/**
 * Hook to fetch featured products
 */
export const useFeaturedProducts = (limit: number = 8): UseQueryResult<Product[], Error> => {
  return useQuery({
    queryKey: ["products", "featured", limit],
    queryFn: () => productService.getFeaturedProducts(limit),
    staleTime: 1000 * 60 * 10, // 10 minutes
    gcTime: 1000 * 60 * 15,
  });
};

/**
 * Hook to fetch products by category
 */
export const useProductsByCategory = (
  categoryId: string,
  params?: ProductsQueryParams
): UseQueryResult<ProductsResponse, Error> => {
  return useQuery({
    queryKey: ["products", "category", categoryId, params],
    queryFn: () => productService.getProductsByCategory(categoryId, params),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    enabled: !!categoryId,
  });
};

/**
 * Hook to fetch sale products
 */
export const useSaleProducts = (params?: ProductsQueryParams): UseQueryResult<ProductsResponse, Error> => {
  return useQuery({
    queryKey: ["products", "sale", params],
    queryFn: () => productService.getSaleProducts(params),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

/**
 * Hook to fetch related products
 */
export const useRelatedProducts = (
  productId: string,
  limit: number = 8
): UseQueryResult<Product[], Error> => {
  return useQuery({
    queryKey: ["products", "related", productId, limit],
    queryFn: () => productService.getRelatedProducts(productId, limit),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    enabled: !!productId,
  });
};

/**
 * Hook to fetch product filters
 */
export const useProductFilters = () => {
  return useQuery({
    queryKey: ["products", "filters"],
    queryFn: () => productService.getProductFilters(),
    staleTime: 1000 * 60 * 60, // 1 hour - filters don't change often
    gcTime: 1000 * 60 * 120, // 2 hours
  });
};
