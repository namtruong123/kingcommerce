import axios, { AxiosInstance, AxiosError } from "axios";

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";
let lastApiErrorLogAt = 0;

function logApiError(error: AxiosError) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (now - lastApiErrorLogAt < 5000) return;
  lastApiErrorLogAt = now;

  const status = error.response?.status;
  if (status && status < 500) return;

  const payload = {
    message: `API error ${status || "timeout"}: ${error.config?.method?.toUpperCase() || "GET"} ${error.config?.url || ""}`,
    stack: error.message,
    source: "api",
    component: "apiClient",
    url: window.location.href,
  };

  fetch(`${API_BASE_URL}/client-errors`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined);
}

function getLoginRedirectPath() {
  if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
    return `/admin/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  }

  return "/login";
}

function setAuthCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

function clearAuthCookies() {
  if (typeof document === "undefined") return;
  document.cookie = "admin_access_token=; Path=/; Max-Age=0; SameSite=Lax";
  document.cookie = "admin_user_role=; Path=/; Max-Age=0; SameSite=Lax";
}

// Create Axios Instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Add JWT token if available
    const token = localStorage.getItem("accessToken") || localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      if (typeof config.headers.delete === "function") {
        config.headers.delete("Content-Type");
      } else {
        delete (config.headers as Record<string, unknown>)["Content-Type"];
      }
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as any;
    logApiError(error);

    // Handle 401 - Token Expired
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Try to refresh token
        const currentRefreshToken = localStorage.getItem("refreshToken") || localStorage.getItem("refresh_token");
        if (currentRefreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
            refreshToken: currentRefreshToken,
          });

          const payload = response.data.data ?? response.data;
          const { accessToken, refreshToken: nextRefreshToken } = payload;
          const currentUser = payload.user || JSON.parse(localStorage.getItem("user") || "null");
          localStorage.setItem("accessToken", accessToken);
          localStorage.setItem("refreshToken", nextRefreshToken);
          localStorage.setItem("access_token", accessToken);
          localStorage.setItem("refresh_token", nextRefreshToken);
          if (payload.user) {
            localStorage.setItem("user", JSON.stringify(payload.user));
          }
          setAuthCookie("admin_access_token", accessToken);
          setAuthCookie("admin_user_role", currentUser?.role || "");

          // Retry original request
          apiClient.defaults.headers.Authorization = `Bearer ${accessToken}`;
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        }

        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");
        clearAuthCookies();
        window.location.href = getLoginRedirectPath();
      } catch (refreshError) {
        // Refresh failed - logout user
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");
        clearAuthCookies();
        window.location.href = getLoginRedirectPath();
      }
    }

    // Handle other errors
    if (error.response?.status === 403) {
      console.error("Forbidden: You don't have permission to access this resource");
    }

    return Promise.reject(error);
  }
);

export default apiClient;
