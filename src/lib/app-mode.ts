export type AppMode = "customer" | "local";

export const CUSTOMER_ONLY_BLOCKED_PATHS = [
  "/staff",
  "/users",
  "/shops",
  "/customers",
  "/inventory",
  "/orders/new",
] as const;

export function getAppMode(): AppMode {
  const raw = (
    process.env.NEXT_PUBLIC_APP_MODE ??
    process.env.APP_MODE ??
    "local"
  )
    .trim()
    .toLowerCase();
  return raw === "customer" ? "customer" : "local";
}

export function isCustomerOnlyMode(mode: AppMode = getAppMode()): boolean {
  return mode === "customer";
}

export function isPathAllowedInMode(
  pathname: string,
  mode: AppMode = getAppMode(),
): boolean {
  if (mode !== "customer") return true;
  return !CUSTOMER_ONLY_BLOCKED_PATHS.some(
    (blocked) => pathname === blocked || pathname.startsWith(`${blocked}/`),
  );
}
