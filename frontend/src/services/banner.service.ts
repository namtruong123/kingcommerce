import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

const publicClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface WebsiteBanner {
  id: string;
  title: string;
  subtitle: string;
  position: string;
  imageUrl: string;
  linkUrl: string;
  buttonText: string;
  sortOrder: number;
  isActive: boolean;
  openInNewTab: boolean;
}

export const bannerService = {
  async getBanners(position?: string) {
    const response = await publicClient.get<WebsiteBanner[]>("/banners", {
      params: position ? { position } : undefined,
    });
    return response.data;
  },
};
