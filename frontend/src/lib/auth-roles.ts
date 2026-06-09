const adminRoles = new Set(["SuperAdmin", "Admin", "Director", "Manager", "Marketing", "Sales", "Accountant", "Warehouse"]);

export function isAdminRole(role?: string | null) {
  return Boolean(role && adminRoles.has(role));
}

export function isCustomerRole(role?: string | null) {
  return !role || role === "Customer";
}
