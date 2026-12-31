"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  bookAppointment,
  cancelAppointment,
  closeCashierShift,
  createCustomer,
  createCustomerLogin,
  createInventoryItem,
  createLaundryOrder,
  createService,
  createShop,
  createStaffUser,
  findExistingPerson,
  loginWithDatabase,
  logoutSession,
  markAppointmentNoShow,
  receiveAppointment,
  recordPayment,
  refreshCatalog,
  registerCustomerAccount,
  resetAccountPassword,
  saveShopStock,
  setAccountActive,
  setupFirstAdmin,
  updateCustomer,
  updateOrderStatus,
  updateService,
  updateShop,
} from "@/lib/actions";
import type { AppMode } from "@/lib/app-mode";
import { emptyCatalog, type Catalog } from "@/lib/catalog-types";
import type {
  FulfillmentType,
  OrderStatus,
  PaymentMethod,
  PricingUnit,
  RoleName,
  SessionUser,
} from "@/lib/types";

type LoginAudience = "customer" | "staff";
type Theme = "light" | "dark";

const THEME_KEY = "freshfold.theme";
const LOGOUT_KEY = "freshfold.afterLogout";

const themeListeners = new Set<() => void>();

function subscribeTheme(callback: () => void) {
  themeListeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function getThemeServerSnapshot(): Theme {
  return "light";
}

function writeTheme(next: Theme) {
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore storage write failures.
  }
  for (const listener of themeListeners) listener();
}

type StoreValue = {
  ready: boolean;
  user: SessionUser | null;
  hasAccounts: boolean;
  appMode: AppMode;
  isCustomerOnly: boolean;
  theme: Theme;
  shopId: number | "all";
  catalog: Catalog;
  dbError: string | null;
  orders: Catalog["orders"];
  orderServices: Catalog["orderServices"];
  login: (
    username: string,
    password: string,
    audience?: LoginAudience,
  ) => Promise<SessionUser | null>;
  checkPerson: (input: { name?: string; username?: string }) => Promise<{
    nameExists: boolean;
    usernameExists: boolean;
  }>;
  setupAdmin: (input: {
    name: string;
    username: string;
    password: string;
  }) => Promise<void>;
  registerCustomer: (input: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    username: string;
    password: string;
  }) => Promise<SessionUser>;
  logout: () => Promise<void>;
  logoutTarget: () => string;
  setTheme: (theme: Theme) => void;
  setShopId: (shopId: number | "all") => void;
  addOrder: (input: {
    shopId: number;
    customerId: number;
    serviceId: number;
    quantity: number;
    fulfillment: FulfillmentType;
  }) => Promise<void>;
  saveShop: (input: {
    shopId?: number;
    shopCode: string;
    shopName: string;
    phone: string;
    address: string;
    isActive?: boolean;
    openTime?: string;
    closeTime?: string;
    slotMinutes?: number;
    slotCapacity?: number;
  }) => Promise<void>;
  bookVisit: (input: {
    serviceId: number;
    fulfillment?: FulfillmentType;
    scheduledAt: string;
    quantity?: number;
    notes?: string;
  }) => Promise<string>;
  cancelVisit: (appointmentId: number) => Promise<void>;
  markVisitNoShow: (appointmentId: number) => Promise<void>;
  receiveVisit: (
    appointmentId: number,
    quantity: number,
    fulfillment?: FulfillmentType,
  ) => Promise<string>;
  saveCustomer: (input: {
    customerId?: number;
    name: string;
    phone: string;
    email: string;
    address: string;
    notes: string;
    isActive?: boolean;
  }) => Promise<void>;
  saveService: (input: {
    serviceId?: number;
    serviceName: string;
    pricingUnit: PricingUnit;
    turnaroundHours: number;
    isActive?: boolean;
    prices: Array<{ shopId: number; unitPrice: number }>;
  }) => Promise<void>;
  addStaffUser: (input: {
    name: string;
    phone: string;
    username: string;
    password: string;
    role: RoleName;
    shopIds: number[];
  }) => Promise<void>;
  addCustomerLogin: (input: {
    customerId: number;
    username: string;
    password: string;
  }) => Promise<void>;
  toggleAccount: (accountId: number, isActive: boolean) => Promise<void>;
  changeAccountPassword: (accountId: number, password: string) => Promise<void>;
  addInventoryItem: (input: {
    sku: string;
    itemName: string;
    category: string;
    unit: string;
    shopId: number;
    qtyOnHand: number;
    reorderLevel: number;
    unitCost: number;
  }) => Promise<void>;
  updateStock: (input: {
    shopId: number;
    itemId: number;
    qtyOnHand: number;
    reorderLevel: number;
    unitCost: number;
  }) => Promise<void>;
  changeOrderStatus: (orderId: number, status: OrderStatus) => Promise<void>;
  takePayment: (input: {
    orderId: number;
    amount: number;
    method: PaymentMethod;
    referenceNo: string;
  }) => Promise<void>;
  closeShift: (shiftId: number, countedCash: number) => Promise<void>;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({
  children,
  initialUser,
  initialCatalog,
  hasAccounts: initialHasAccounts,
  appMode,
  dbError,
}: {
  children: ReactNode;
  initialUser: SessionUser | null;
  initialCatalog: Catalog;
  hasAccounts: boolean;
  appMode: AppMode;
  dbError: string | null;
}) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [hasAccounts, setHasAccounts] = useState(initialHasAccounts);
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const [shopId, setShopState] = useState<number | "all">("all");
  const [catalog, setCatalog] = useState<Catalog>(initialCatalog ?? emptyCatalog());
  const catalogEpoch = useRef(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    async function pull() {
      const epoch = catalogEpoch.current;
      try {
        const next = await refreshCatalog();
        if (!cancelled && epoch === catalogEpoch.current) {
          setCatalog(next);
        }
      } catch {
        // Keep the last loaded catalog if a poll fails.
      }
    }

    const timer = window.setInterval(() => {
      void pull();
    }, 9000);

    function onVisible() {
      if (document.visibilityState === "visible") void pull();
    }

    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user]);

  const value: StoreValue = useMemo(() => {
    const isCustomerOnly = appMode === "customer";

    async function apply(next: Catalog) {
      catalogEpoch.current += 1;
      setCatalog(next);
    }

    return {
      ready: true,
      user,
      hasAccounts,
      appMode,
      isCustomerOnly,
      theme,
      shopId,
      catalog,
      dbError,
      orders: catalog.orders,
      orderServices: catalog.orderServices,
      async checkPerson(input) {
        return findExistingPerson(input);
      },
      async login(username, password, audience) {
        const result = await loginWithDatabase(username, password, audience);
        if (!result) return null;
        setUser(result.session);
        setHasAccounts(true);
        await apply(result.catalog);
        return result.session;
      },
      async setupAdmin(input) {
        const result = await setupFirstAdmin(input);
        setUser(result.session);
        setHasAccounts(true);
        await apply(result.catalog);
      },
      async registerCustomer(input) {
        const result = await registerCustomerAccount(input);
        setUser(result.session);
        setHasAccounts(true);
        await apply(result.catalog);
        return result.session;
      },
      async logout() {
        try {
          sessionStorage.setItem(
            LOGOUT_KEY,
            isCustomerOnly || user?.role === "customer" ? "/" : "/staff",
          );
        } catch {
          // Ignore storage failures.
        }
        setUser(null);
        try {
          const next = await logoutSession();
          await apply(next);
        } catch {
          await apply(emptyCatalog());
        }
      },
      logoutTarget() {
        try {
          const next = sessionStorage.getItem(LOGOUT_KEY) || "/";
          sessionStorage.removeItem(LOGOUT_KEY);
          return next;
        } catch {
          return "/";
        }
      },
      setTheme(next) {
        writeTheme(next);
      },
      setShopId(next) {
        setShopState(next);
      },
      async addOrder(input) {
        await apply(await createLaundryOrder(input));
      },
      async saveShop(input) {
        if (!input.shopId) {
          await apply(
            await createShop({
              shopCode: input.shopCode,
              shopName: input.shopName,
              phone: input.phone,
              address: input.address,
              openTime: input.openTime,
              closeTime: input.closeTime,
              slotMinutes: input.slotMinutes,
              slotCapacity: input.slotCapacity,
            }),
          );
          return;
        }
        await apply(
          await updateShop({
            shopId: input.shopId,
            shopCode: input.shopCode,
            shopName: input.shopName,
            phone: input.phone,
            address: input.address,
            isActive: input.isActive ?? true,
            openTime: input.openTime,
            closeTime: input.closeTime,
            slotMinutes: input.slotMinutes,
            slotCapacity: input.slotCapacity,
          }),
        );
      },
      async bookVisit(input) {
        if (!user) throw new Error("Sign in first.");
        const before = new Set(
          catalog.appointments.map((row) => row.appointment_id),
        );
        const next = await bookAppointment(input);
        await apply(next);
        return (
          next.appointments.find(
            (row) =>
              row.customer_id === user.customer_id &&
              row.status === "booked" &&
              !before.has(row.appointment_id),
          )?.appointment_no ?? ""
        );
      },
      async cancelVisit(appointmentId) {
        await apply(await cancelAppointment({ appointmentId }));
      },
      async markVisitNoShow(appointmentId) {
        await apply(await markAppointmentNoShow({ appointmentId }));
      },
      async receiveVisit(appointmentId, quantity, fulfillment) {
        const next = await receiveAppointment({
          appointmentId,
          quantity,
          fulfillment,
        });
        await apply(next);
        const appointment = next.appointments.find(
          (row) => row.appointment_id === appointmentId,
        );
        return (
          next.orders.find((order) => order.order_id === appointment?.order_id)
            ?.order_no ?? ""
        );
      },
      async saveCustomer(input) {
        if (input.customerId) {
          await apply(
            await updateCustomer({
              customerId: input.customerId,
              name: input.name,
              phone: input.phone,
              email: input.email,
              address: input.address,
              notes: input.notes,
              isActive: input.isActive ?? true,
            }),
          );
          return;
        }
        await apply(
          await createCustomer({
            name: input.name,
            phone: input.phone,
            email: input.email,
            address: input.address,
            notes: input.notes,
          }),
        );
      },
      async saveService(input) {
        if (input.serviceId) {
          await apply(
            await updateService({
              serviceId: input.serviceId,
              serviceName: input.serviceName,
              pricingUnit: input.pricingUnit,
              turnaroundHours: input.turnaroundHours,
              isActive: input.isActive ?? true,
              prices: input.prices,
            }),
          );
          return;
        }
        await apply(
          await createService({
            serviceName: input.serviceName,
            pricingUnit: input.pricingUnit,
            turnaroundHours: input.turnaroundHours,
            prices: input.prices,
          }),
        );
      },
      async addStaffUser(input) {
        await apply(await createStaffUser(input));
      },
      async addCustomerLogin(input) {
        await apply(await createCustomerLogin(input));
      },
      async toggleAccount(accountId, isActive) {
        await apply(await setAccountActive({ accountId, isActive }));
      },
      async changeAccountPassword(accountId, password) {
        await apply(await resetAccountPassword({ accountId, password }));
      },
      async addInventoryItem(input) {
        await apply(await createInventoryItem(input));
      },
      async updateStock(input) {
        await apply(await saveShopStock(input));
      },
      async changeOrderStatus(orderId, status) {
        await apply(await updateOrderStatus({ orderId, status }));
      },
      async takePayment(input) {
        await apply(await recordPayment(input));
      },
      async closeShift(shiftId, countedCash) {
        await apply(await closeCashierShift({ shiftId, countedCash }));
      },
    };
  }, [appMode, user, hasAccounts, theme, shopId, catalog, dbError]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used within StoreProvider");
  return value;
}
