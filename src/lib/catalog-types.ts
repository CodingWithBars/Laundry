import type {
  Appointment,
  BookedSlot,
  Customer,
  Employee,
  EmployeeShop,
  InventoryItem,
  LaundryOrder,
  OrderService,
  Payment,
  PaymentAllocation,
  Refund,
  Role,
  Service,
  Shop,
  ShopService,
  ShopStock,
  UserAccount,
} from "@/lib/types";

export type Catalog = {
  shops: Shop[];
  roles: Role[];
  employees: Employee[];
  employeeShops: EmployeeShop[];
  customers: Customer[];
  userAccounts: UserAccount[];
  services: Service[];
  shopServices: ShopService[];
  orders: LaundryOrder[];
  orderServices: OrderService[];
  payments: Payment[];
  allocations: PaymentAllocation[];
  refunds: Refund[];
  inventoryItems: InventoryItem[];
  shopStock: ShopStock[];
  appointments: Appointment[];
  bookedSlots: BookedSlot[];
};

export function emptyCatalog(): Catalog {
  return {
    shops: [],
    roles: [],
    employees: [],
    employeeShops: [],
    customers: [],
    userAccounts: [],
    services: [],
    shopServices: [],
    orders: [],
    orderServices: [],
    payments: [],
    allocations: [],
    refunds: [],
    inventoryItems: [],
    shopStock: [],
    appointments: [],
    bookedSlots: [],
  };
}
