import apiClient from "@/lib/api";

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatar?: string;
  role: string;
  permissions?: string[];
}

export interface AuthResponse {
  data?: AuthPayload;
  userId?: string;
  fullName?: string;
  email?: string;
  role?: string;
  permissions?: string[];
  accessToken?: string;
  refreshToken?: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

class AuthService {
  /**
   * Register new user
   */
  async register(payload: RegisterPayload) {
    try {
      const response = await apiClient.post<AuthResponse>("/auth/register", payload);
      const { accessToken, refreshToken, user } = this.normalizeAuthResponse(response.data);

      // Store tokens
      this.storeAuthSession(accessToken, refreshToken, user);

      return { accessToken, refreshToken, user };
    } catch (error) {
      console.error("Registration error:", error);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(payload: LoginPayload) {
    try {
      const response = await apiClient.post<AuthResponse>("/auth/login", payload);
      const { accessToken, refreshToken, user } = this.normalizeAuthResponse(response.data);

      // Store tokens
      this.storeAuthSession(accessToken, refreshToken, user);

      return { accessToken, refreshToken, user };
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string) {
    try {
      const response = await apiClient.post<AuthResponse>("/auth/refresh-token", {
        refreshToken,
      });
      const { accessToken, refreshToken: nextRefreshToken, user } = this.normalizeAuthResponse(response.data);

      this.storeAuthSession(accessToken, nextRefreshToken, user);

      return { accessToken, refreshToken: nextRefreshToken, user };
    } catch (error) {
      console.error("Refresh token error:", error);
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      await apiClient.post("/auth/logout");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // Clear local storage
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
      clearAuthCookies();
    }
  }

  /**
   * Get current user from localStorage
   */
  getCurrentUser(): User | null {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!(localStorage.getItem("accessToken") || localStorage.getItem("access_token"));
  }

  /**
   * Get access token
   */
  getAccessToken(): string | null {
    return localStorage.getItem("accessToken") || localStorage.getItem("access_token");
  }

  private storeAuthSession(accessToken: string, refreshToken: string, user: User) {
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("refreshToken", refreshToken);
    localStorage.setItem("access_token", accessToken);
    localStorage.setItem("refresh_token", refreshToken);
    localStorage.setItem("user", JSON.stringify(user));
    setAuthCookie("admin_access_token", accessToken);
    setAuthCookie("admin_user_role", user.role || "");
  }

  private normalizeAuthResponse(response: AuthResponse): AuthPayload {
    if (response.data?.user) {
      return response.data;
    }

    const user = {
      id: response.userId ?? "",
      email: response.email ?? "",
      fullName: response.fullName ?? "",
      role: response.role ?? "",
      permissions: response.permissions ?? [],
    };

    return {
      user,
      accessToken: response.accessToken ?? "",
      refreshToken: response.refreshToken ?? "",
    };
  }
}

export const authService = new AuthService();

function setAuthCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function clearAuthCookies() {
  if (typeof document === "undefined") return;
  document.cookie = "admin_access_token=; Path=/; Max-Age=0; SameSite=Lax";
  document.cookie = "admin_user_role=; Path=/; Max-Age=0; SameSite=Lax";
}
