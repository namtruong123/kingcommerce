import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth.store";

/**
 * Hook to manage authentication
 */
export const useAuth = () => {
  const auth = useAuthStore();

  // Check auth status on mount
  useEffect(() => {
    auth.checkAuth();
  }, [auth]);

  return auth;
};
