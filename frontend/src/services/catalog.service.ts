import axios from "axios";
import { HomepageSection } from "@/services/admin.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

const publicClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  children?: CatalogCategory[];
}

export interface CatalogBrand {
  id: string;
  name: string;
  slug: string;
  logo: string;
}

export const catalogService = {
  async getCategories() {
    const response = await publicClient.get<CatalogCategory[]>("/categories");
    return response.data;
  },

  async getFlatCategories() {
    const categories = await this.getCategories();
    return flattenCategories(categories);
  },

  async getBrands() {
    const response = await publicClient.get<CatalogBrand[]>("/brands");
    return response.data;
  },

  async getHomepageSections() {
    const response = await publicClient.get<HomepageSection[]>("/homepage-sections");
    return response.data;
  },
};

function flattenCategories(categories: CatalogCategory[], level = 0): CatalogCategory[] {
  return categories.flatMap((category) => {
    const item = {
      ...category,
      name: category.name,
    };

    return [item, ...flattenCategories(category.children ?? [], level + 1)];
  });
}
