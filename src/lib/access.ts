import type { OrderStatus, RoleName } from "@/lib/types";

export type SystemId = "payments-inventory" | "orders-services" | "customers";

export const SYSTEMS: Array<{
  id: SystemId;
  title: string;
  href: string;
  detail: string;
  roles: RoleName[];
}> = [
  {
    id: "payments-inventory",
    title: "Payment and Inventory",
    href: "/payments",
    detail: "Collections, receipts, stock levels, and low-stock alerts.",
    roles: ["admin", "manager", "cashier", "attendant"],
  },
  {
    id: "orders-services",
    title: "Laundry Order and Service",
    href: "/orders",
    detail: "Tickets, wash progress, delivery, and shop service prices.",
    roles: ["admin", "manager", "cashier", "attendant", "driver"],
  },
  {
    id: "customers",
    title: "Customer Management",
    href: "/customers",
    detail: "Customer records, phones, notes, and customer logins.",
    roles: ["admin", "manager", "cashier"],
  },
];

export function systemsForRole(role: RoleName) {
  return SYSTEMS.filter((system) => system.roles.includes(role));
}

export function systemHref(
  system: (typeof SYSTEMS)[number],
  role: RoleName,
) {
  if (system.id === "payments-inventory" && role === "attendant") {
    return "/inventory";
  }
  return system.href;
}

export function canOpenSystem(role: RoleName, systemId: SystemId) {
  return SYSTEMS.some((system) => system.id === systemId && system.roles.includes(role));
}

export function statusesForRole(role: RoleName): OrderStatus[] {
  if (role === "driver") {
    return ["received", "ready", "out_for_delivery", "completed"];
  }
  if (role === "attendant") {
    return ["received", "washing", "drying", "folding", "ready"];
  }
  if (role === "customer") return [];
  return [
    "received",
    "washing",
    "drying",
    "folding",
    "ready",
    "out_for_delivery",
    "completed",
    "cancelled",
  ];
}

export function canUpdateOrderStatus(role: RoleName) {
  return statusesForRole(role).length > 0;
}
