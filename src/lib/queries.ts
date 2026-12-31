import type { Catalog } from "@/lib/catalog-types";
import type {
  Appointment,
  LaundryOrder,
  OrderService,
  RoleName,
  SessionUser,
} from "@/lib/types";

export function shopName(catalog: Catalog, shopId: number) {
  return catalog.shops.find((shop) => shop.shop_id === shopId)?.shop_name ?? "Shop";
}

export function customerName(catalog: Catalog, customerId: number) {
  return (
    catalog.customers.find((customer) => customer.customer_id === customerId)
      ?.name ?? "Customer"
  );
}

export function customerById(catalog: Catalog, customerId: number) {
  return (
    catalog.customers.find((customer) => customer.customer_id === customerId) ??
    null
  );
}

export function employeeName(catalog: Catalog, employeeId: number) {
  return (
    catalog.employees.find((employee) => employee.employee_id === employeeId)
      ?.name ?? "Staff"
  );
}

export function serviceName(catalog: Catalog, serviceId: number) {
  return (
    catalog.services.find((service) => service.service_id === serviceId)
      ?.service_name ?? "Service"
  );
}

export function roleName(catalog: Catalog, roleId: number): RoleName {
  return (
    catalog.roles.find((role) => role.role_id === roleId)?.role_name ??
    "customer"
  );
}

export function postedPaid(catalog: Catalog, orderId: number) {
  const { allocations, payments } = catalog;
  return allocations
    .filter((row) => row.order_id === orderId)
    .filter((row) => {
      const payment = payments.find((item) => item.payment_id === row.payment_id);
      return payment?.status === "posted";
    })
    .reduce((sum, row) => sum + row.amount_applied, 0);
}

export function postedRefunds(catalog: Catalog, orderId: number) {
  return catalog.refunds
    .filter((row) => row.order_id === orderId && row.status === "posted")
    .reduce((sum, row) => sum + row.refund_amount, 0);
}

export function orderBalance(catalog: Catalog, order: LaundryOrder) {
  if (order.status === "cancelled") return 0;
  return Math.max(
    0,
    order.total_amount -
      postedPaid(catalog, order.order_id) +
      postedRefunds(catalog, order.order_id),
  );
}

export function currentShop(catalog: Catalog) {
  return catalog.shops[0] ?? null;
}

export function shopsForUser(catalog: Catalog) {
  const shop = currentShop(catalog);
  return shop ? [shop] : [];
}

export function visibleOrders(
  user: SessionUser,
  orders: LaundryOrder[],
  shopId: number | "all",
) {
  let rows = orders;
  if (user.role === "customer" && user.customer_id) {
    rows = rows.filter((order) => order.customer_id === user.customer_id);
  }
  if (shopId !== "all") {
    rows = rows.filter((order) => order.shop_id === shopId);
  }
  if (user.role === "driver") {
    rows = rows.filter((order) => {
      if (order.fulfillment_type === "counter") return false;
      if (order.fulfillment_type === "pickup" && order.status === "received") {
        return true;
      }
      return ["ready", "out_for_delivery", "completed"].includes(order.status);
    });
  }
  return rows;
}

export function startingPrice(catalog: Catalog, serviceId: number) {
  const shop = currentShop(catalog);
  return shop ? unitPrice(catalog, shop.shop_id, serviceId) : 0;
}

export function visiblePayments(
  catalog: Catalog,
  user: SessionUser,
  shopId: number | "all",
) {
  let rows = catalog.payments;
  if (user.role === "customer" && user.customer_id) {
    rows = rows.filter((payment) => payment.customer_id === user.customer_id);
  }
  if (shopId !== "all") {
    rows = rows.filter((payment) => payment.shop_id === shopId);
  }
  return rows;
}

export function visibleStock(catalog: Catalog, shopId: number | "all") {
  const { shopStock, inventoryItems } = catalog;
  let rows = shopStock.map((stock) => {
    const item = inventoryItems.find((entry) => entry.item_id === stock.item_id);
    return { ...stock, item };
  });
  if (shopId !== "all") {
    rows = rows.filter((row) => row.shop_id === shopId);
  }
  return rows;
}

export function lowStockRows(catalog: Catalog, shopId: number | "all") {
  return visibleStock(catalog, shopId).filter(
    (row) => row.qty_on_hand <= row.reorder_level,
  );
}

export function orderLines(orderId: number, lines: OrderService[]) {
  return lines.filter((line) => line.order_id === orderId);
}

export function customerOrderCount(customerId: number, orders: LaundryOrder[]) {
  return orders.filter((order) => order.customer_id === customerId).length;
}

export function customerSpent(
  catalog: Catalog,
  customerId: number,
  orders: LaundryOrder[],
) {
  return orders
    .filter(
      (order) =>
        order.customer_id === customerId && order.status !== "cancelled",
    )
    .reduce((sum, order) => sum + postedPaid(catalog, order.order_id), 0);
}

export function unitPrice(
  catalog: Catalog,
  shopId: number,
  serviceId: number,
) {
  return (
    catalog.shopServices.find(
      (row) => row.shop_id === shopId && row.service_id === serviceId,
    )?.unit_price ?? 0
  );
}

export function orderAppointment(catalog: Catalog, orderId: number) {
  return catalog.appointments.find((row) => row.order_id === orderId) ?? null;
}

export function orderDropOffAt(catalog: Catalog, order: LaundryOrder) {
  return orderAppointment(catalog, order.order_id)?.scheduled_at ?? order.order_date;
}

export function orderPaymentStatus(catalog: Catalog, order: LaundryOrder) {
  if (order.status === "cancelled") return "cancelled";
  const balance = orderBalance(catalog, order);
  if (balance <= 0) return "paid";
  return postedPaid(catalog, order.order_id) > 0 ? "partial" : "unpaid";
}

export function appointmentTicket(catalog: Catalog, appointment: Appointment) {
  if (!appointment.order_id) return null;
  const order = catalog.orders.find(
    (row) => row.order_id === appointment.order_id,
  );
  if (!order) return null;
  return {
    orderNo: order.order_no,
    status: order.status,
    balance: orderBalance(catalog, order),
    paymentStatus: orderPaymentStatus(catalog, order),
    dropOffAt: appointment.scheduled_at,
  };
}
