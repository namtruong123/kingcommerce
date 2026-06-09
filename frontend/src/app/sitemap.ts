import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

async function fetchJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${apiUrl}${path}`, { next: { revalidate: 3600 } });
    if (!response.ok) return fallback;
    return await response.json();
  } catch {
    return fallback;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await fetchJson<{ data: Array<{ slug?: string; id: string; updatedAt?: string }> }>("/products?pageSize=100", { data: [] });
  const categories = await fetchJson<Array<{ slug: string; children?: Array<{ slug: string }> }>>("/categories", []);
  const brands = await fetchJson<Array<{ slug: string }>>("/brands", []);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, priority: 1 },
    { url: `${siteUrl}/san-pham`, priority: 0.9 },
    { url: `${siteUrl}/tin-tuc`, priority: 0.6 },
    { url: `${siteUrl}/landing-pages/unitek`, priority: 0.8 },
    { url: `${siteUrl}/landing-pages/redragon`, priority: 0.8 },
  ];

  const categoryRoutes = categories.flatMap((category) => [
    { url: `${siteUrl}/${category.slug}`, priority: 0.75 },
    ...(category.children || []).map((child) => ({ url: `${siteUrl}/${child.slug}`, priority: 0.7 })),
  ]);

  const brandRoutes = brands.map((brand) => ({
    url: `${siteUrl}/brands/${brand.slug}`,
    priority: 0.65,
  }));

  const productRoutes = products.data.map((product) => ({
    url: `${siteUrl}/san-pham/${product.slug || product.id}`,
    lastModified: product.updatedAt ? new Date(product.updatedAt) : undefined,
    priority: 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...brandRoutes, ...productRoutes];
}
