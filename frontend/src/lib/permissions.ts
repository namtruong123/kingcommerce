import type { User } from "@/services/auth.service";

export function hasPermission(user: User | null | undefined, permission: string) {
  if (!user) return false;

  const role = user.role?.toLowerCase();
  if (role === "admin" || role === "superadmin") return true;

  return Boolean(user.permissions?.some((item) => item.toLowerCase() === permission.toLowerCase()));
}
