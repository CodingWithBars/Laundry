export type RoleName =
  | "admin"
  | "manager"
  | "cashier"
  | "attendant"
  | "driver"
  | "customer";

export type OrderStatus =
  | "received"
  | "washing"
  | "drying"
  | "folding"
  | "ready"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export type FulfillmentType = "counter" | "pickup" | "delivery";
export type PricingUnit = "kg" | "piece" | "load";
export type PaymentMethod = "cash" | "card" | "ewallet" | "transfer";
export type PaymentStatus = "posted" | "void";

export type AppointmentStatus = "booked" | "arrived" | "cancelled" | "no_show";

export type Shop = {
  shop_id: number;
  shop_code: string;
  shop_name: string;
  phone: string;
  address: string;
  is_active: boolean;
  open_time: string;
  close_time: string;
  slot_minutes: number;
  slot_capacity: number;
};

export type Role = {
  role_id: number;
  role_name: RoleName;
  description: string;
};

export type Employee = {
  employee_id: number;
  name: string;
  position: string;
  phone: string;
  is_active: boolean;
};

export type EmployeeShop = {
  employee_id: number;
  shop_id: number;
  is_primary: boolean;
};

export type Customer = {
  customer_id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  is_active: boolean;
  created_at: string;
};

export type UserAccount = {
  user_id: number;
  role_id: number;
  employee_id: number | null;
  customer_id: number | null;
  username: string;
  password_hash: string;
  is_active: boolean;
  last_login: string | null;
};

export type Service = {
  service_id: number;
  service_name: string;
  pricing_unit: PricingUnit;
  turnaround_hours: number;
  is_active: boolean;
  image: string;
  summary: string;
};

export type ShopService = {
  shop_id: number;
  service_id: number;
  unit_price: number;
  is_active: boolean;
};

export type LaundryOrder = {
  order_id: number;
  order_no: string;
  shop_id: number;
  customer_id: number;
  received_by_employee_id: number;
  discount_approved_by_employee_id: number | null;
  fulfillment_type: FulfillmentType;
  order_date: string;
  due_at: string;
  weight_kg: number | null;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  status: OrderStatus;
};

export type OrderService = {
  order_service_id: number;
  order_id: number;
  service_id: number;
  weight_kg: number | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
};

export type Payment = {
  payment_id: number;
  receipt_no: string;
  shop_id: number;
  customer_id: number;
  shift_id: number;
  received_by_employee_id: number;
  payment_date: string;
  amount_paid: number;
  payment_method: PaymentMethod;
  reference_no: string | null;
  status: PaymentStatus;
};

export type PaymentAllocation = {
  allocation_id: number;
  payment_id: number;
  order_id: number;
  amount_applied: number;
};

export type Refund = {
  refund_id: number;
  payment_id: number;
  order_id: number | null;
  shift_id: number;
  processed_by_employee_id: number;
  refund_date: string;
  refund_amount: number;
  reason: string;
  status: "pending" | "posted" | "rejected";
};

export type InventoryItem = {
  item_id: number;
  sku: string;
  item_name: string;
  category: string;
  unit: string;
  is_active: boolean;
};

export type ShopStock = {
  shop_id: number;
  item_id: number;
  qty_on_hand: number;
  reorder_level: number;
  unit_cost: number;
};

export type Appointment = {
  appointment_id: number;
  appointment_no: string;
  shop_id: number;
  customer_id: number;
  service_id: number;
  fulfillment_type: FulfillmentType;
  scheduled_at: string;
  quantity: number | null;
  notes: string;
  status: AppointmentStatus;
  order_id: number | null;
  created_at: string;
};

export type BookedSlot = {
  shop_id: number;
  scheduled_at: string;
  booked: number;
};

export type CashierShift = {
  shift_id: number;
  shop_id: number;
  employee_id: number;
  opened_at: string;
  closed_at: string | null;
  opening_cash: number;
  counted_cash: number | null;
  status: "open" | "closed";
};

export type SessionUser = {
  user_id: number;
  username: string;
  role: RoleName;
  displayName: string;
  employee_id: number | null;
  customer_id: number | null;
  shop_ids: number[];
};
