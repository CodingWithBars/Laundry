import type { RoleName } from "@/lib/types";

export type NavItem = {
  href: string;
  label: string;
  group: string;
  roles: RoleName[];
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    group: "Overview",
    roles: ["admin", "manager", "cashier", "attendant", "driver", "customer"],
  },
  {
    href: "/payments",
    label: "Payments",
    group: "Payment and Inventory",
    roles: ["admin", "manager", "cashier", "customer"],
  },
  {
    href: "/inventory",
    label: "Inventory",
    group: "Payment and Inventory",
    roles: ["admin", "manager", "attendant"],
  },
  {
    href: "/orders",
    label: "Orders",
    group: "Laundry Order and Service",
    roles: ["admin", "manager", "cashier", "attendant", "driver", "customer"],
  },
  {
    href: "/orders/new",
    label: "New order",
    group: "Laundry Order and Service",
    roles: ["admin", "manager", "cashier", "attendant"],
  },
  {
    href: "/appointments",
    label: "Appointments",
    group: "Laundry Order and Service",
    roles: ["admin", "manager", "cashier", "attendant", "customer"],
  },
  {
    href: "/services",
    label: "Services",
    group: "Laundry Order and Service",
    roles: ["admin", "manager", "cashier", "attendant", "customer"],
  },
  {
    href: "/customers",
    label: "Customers",
    group: "Customer Management",
    roles: ["admin", "manager", "cashier"],
  },
  {
    href: "/users",
    label: "Users",
    group: "Admin",
    roles: ["admin", "manager"],
  },
  {
    href: "/shops",
    label: "Shop",
    group: "Admin",
    roles: ["admin", "manager"],
  },
];

export function navForRole(role: RoleName) {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function canAccess(role: RoleName, href: string) {
  if (href === "/orders/new") {
    return NAV_ITEMS.find((item) => item.href === "/orders/new")?.roles.includes(
      role,
    );
  }
  const match = NAV_ITEMS.find(
    (item) => href === item.href || href.startsWith(`${item.href}/`),
  );
  return match ? match.roles.includes(role) : false;
}
