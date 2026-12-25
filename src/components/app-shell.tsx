"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { ShopNotices } from "@/components/shop-notices";
import {
  Boxes,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Users,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { isPathAllowedInMode } from "@/lib/app-mode";
import { canAccess, navForRole } from "@/lib/nav";
import { useStore } from "@/lib/store";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { initials } from "@/lib/format";

const ICONS: Record<string, typeof LayoutDashboard> = {
  "/dashboard": LayoutDashboard,
  "/orders": ClipboardList,
  "/orders/new": Plus,
  "/appointments": CalendarClock,
  "/services": Sparkles,
  "/customers": Users,
  "/payments": CreditCard,
  "/inventory": Boxes,
  "/users": UserRound,
  "/shops": Building2,
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    ready,
    user,
    appMode,
    logout,
    logoutTarget,
    theme,
    setTheme,
    catalog,
    orders,
  } = useStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const items = useMemo(() => (user ? navForRole(user.role) : []), [user]);
  const groups = useMemo(() => {
    const map = new Map<string, typeof items>();
    for (const item of items) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return [...map.entries()];
  }, [items]);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace(logoutTarget());
      return;
    }
    if (
      (!canAccess(user.role, pathname) || !isPathAllowedInMode(pathname, appMode)) &&
      pathname !== "/dashboard"
    ) {
      router.replace("/dashboard");
    }
  }, [ready, user, appMode, pathname, router, logoutTarget]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading shop…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Redirecting to sign in…
      </div>
    );
  }

  if (
    (!canAccess(user.role, pathname) || !isPathAllowedInMode(pathname, appMode)) &&
    pathname !== "/dashboard"
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Opening dashboard…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-border bg-sidebar transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-3 px-5">
          <BrandLogo size={36} />
          <div>
            <p className="text-sm font-semibold">{BRAND_NAME}</p>
            <p className="text-xs text-muted-foreground">{BRAND_TAGLINE}</p>
          </div>
          <button
            type="button"
            className="ml-auto rounded-lg p-1 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {groups.map(([group, groupItems]) => (
            <div key={group}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {group}
              </p>
              <div className="space-y-1">
                {groupItems.map((item) => {
                  const Icon = ICONS[item.href] ?? LayoutDashboard;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/orders/new" &&
                      item.href !== "/dashboard" &&
                      pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                        active
                          ? "bg-[color-mix(in_oklch,var(--primary)_12%,transparent)] font-medium text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3">
            <div className="brand-mark flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-white">
              {initials(user.displayName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.displayName}</p>
              <p className="text-xs capitalize text-muted-foreground">{user.role}</p>
            </div>
          </div>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close overlay"
        />
      ) : null}

      <div className="lg:pl-[260px]">
        <header className="frosted sticky top-0 z-20 border-b border-border">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              className="rounded-xl border border-border p-2 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <label className="relative hidden min-w-0 flex-1 md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && query.trim()) {
                    router.push(`/orders?q=${encodeURIComponent(query.trim())}`);
                  }
                }}
                placeholder="Search orders, customers, receipts…"
                className="h-10 w-full max-w-md rounded-xl border border-border bg-card/70 pl-9 pr-3 text-sm outline-none ring-ring focus:ring-2"
              />
            </label>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card"
                aria-label="Toggle theme"
              >
                {theme === "light" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
              {canAccess(user.role, "/orders/new") ? (
                <Link
                  href="/orders/new"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground"
                >
                  <Plus className="h-4 w-4" />
                  New Order
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <ShopNotices
            user={user}
            catalog={catalog}
            appointments={
              user.role === "customer" && user.customer_id
                ? catalog.appointments.filter(
                    (row) => row.customer_id === user.customer_id,
                  )
                : catalog.appointments
            }
            orders={
              user.role === "customer" && user.customer_id
                ? orders.filter((order) => order.customer_id === user.customer_id)
                : orders
            }
          />
          {children}
        </main>
      </div>
    </div>
  );
}
