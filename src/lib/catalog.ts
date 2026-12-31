import type { RowDataPacket } from "mysql2/promise";
import { isCustomerOnlyMode } from "@/lib/app-mode";
import { emptyCatalog, type Catalog } from "@/lib/catalog-types";
import { queryRows } from "@/lib/db";
import { serviceMedia } from "@/lib/service-media";
import type { RoleName, SessionUser } from "@/lib/types";

export type { Catalog };

function asBool(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function asText(value: unknown) {
  return value == null ? "" : String(value);
}

function asNumber(value: unknown) {
  return Number(value ?? 0);
}

function asNullableNumber(value: unknown) {
  return value == null ? null : Number(value);
}

function mapShops(rows: RowDataPacket[]) {
  return rows.map((row) => ({
    shop_id: asNumber(row.shop_id),
    shop_code: asText(row.shop_code),
    shop_name: asText(row.shop_name),
    phone: asText(row.phone),
    address: asText(row.address),
    is_active: asBool(row.is_active),
    open_time: asText(row.open_time || "08:00:00"),
    close_time: asText(row.close_time || "17:00:00"),
    slot_minutes: asNumber(row.slot_minutes || 60),
    slot_capacity: asNumber(row.slot_capacity || 4),
  }));
}

function mapServices(rows: RowDataPacket[]) {
  return rows.map((row) => {
    const media = serviceMedia(asText(row.service_name));
    return {
      service_id: asNumber(row.service_id),
      service_name: asText(row.service_name),
      pricing_unit: row.pricing_unit,
      turnaround_hours: asNumber(row.turnaround_hours),
      is_active: asBool(row.is_active),
      image: media.image,
      summary: media.summary,
    };
  });
}

function mapShopServices(rows: RowDataPacket[]) {
  return rows.map((row) => ({
    shop_id: asNumber(row.shop_id),
    service_id: asNumber(row.service_id),
    unit_price: asNumber(row.unit_price),
    is_active: asBool(row.is_active),
  }));
}

function mapBookedSlots(rows: RowDataPacket[]) {
  return rows.map((row) => ({
    shop_id: asNumber(row.shop_id),
    scheduled_at: asText(row.scheduled_at),
    booked: asNumber(row.booked),
  }));
}

export async function loadSessionByUserId(
  userId: number,
): Promise<SessionUser | null> {
  const rows = await queryRows<RowDataPacket>(
    `SELECT ua.user_id, ua.username, ua.employee_id, ua.customer_id, ua.is_active,
            r.role_name, e.name AS employee_name, c.name AS customer_name
     FROM user_account ua
     JOIN role r ON r.role_id = ua.role_id
     LEFT JOIN employee e ON e.employee_id = ua.employee_id
     LEFT JOIN customer c ON c.customer_id = ua.customer_id
     WHERE ua.user_id = ?`,
    [userId],
  );
  const account = rows[0];
  if (!account || !asBool(account.is_active)) return null;

  const role = account.role_name as RoleName;
  let shopIds: number[] = [];
  if (account.employee_id) {
    const shops = await queryRows<RowDataPacket>(
      "SELECT shop_id FROM employee_shop WHERE employee_id = ?",
      [account.employee_id],
    );
    shopIds = shops.map((row) => Number(row.shop_id));
  } else {
    const shops = await queryRows<RowDataPacket>("SELECT shop_id FROM shop");
    shopIds = shops.map((row) => Number(row.shop_id));
  }

  return {
    user_id: Number(account.user_id),
    username: String(account.username),
    role,
    displayName: String(
      account.employee_name ?? account.customer_name ?? account.username,
    ),
    employee_id:
      account.employee_id == null ? null : Number(account.employee_id),
    customer_id:
      account.customer_id == null ? null : Number(account.customer_id),
    shop_ids: shopIds,
  };
}

export async function hasAnyUserAccount(): Promise<boolean> {
  const rows = await queryRows<RowDataPacket>(
    "SELECT 1 AS found FROM user_account LIMIT 1",
  );
  return rows.length > 0;
}

export async function loadCatalog(
  session: SessionUser | null = null,
): Promise<Catalog> {
  const [shops, services, shopServices] = await Promise.all([
    queryRows<RowDataPacket>(
      "SELECT * FROM shop WHERE is_active = 1 ORDER BY shop_id",
    ),
    queryRows<RowDataPacket>(
      "SELECT * FROM service WHERE is_active = 1 ORDER BY service_id",
    ),
    queryRows<RowDataPacket>("SELECT * FROM shop_service WHERE is_active = 1"),
  ]);

  const effectiveSession =
    session && isCustomerOnlyMode() && session.role !== "customer"
      ? null
      : session;

  if (!effectiveSession) {
    return {
      ...emptyCatalog(),
      shops: mapShops(shops),
      services: mapServices(services),
      shopServices: mapShopServices(shopServices),
    };
  }

  if (effectiveSession.role === "customer") {
    const customerId = effectiveSession.customer_id;
    if (!customerId) {
      return {
        ...emptyCatalog(),
        shops: mapShops(shops),
        services: mapServices(services),
        shopServices: mapShopServices(shopServices),
      };
    }

    const [
      roles,
      customers,
      orders,
      orderServices,
      payments,
      allocations,
      refunds,
      appointments,
      bookedSlots,
    ] = await Promise.all([
      queryRows<RowDataPacket>(
        "SELECT * FROM role WHERE role_name = 'customer' ORDER BY role_id",
      ),
      queryRows<RowDataPacket>(
        "SELECT * FROM customer WHERE customer_id = ?",
        [customerId],
      ),
      queryRows<RowDataPacket>(
        "SELECT * FROM laundry_order WHERE customer_id = ? ORDER BY order_date DESC, order_id DESC",
        [customerId],
      ),
      queryRows<RowDataPacket>(
        `SELECT os.*
         FROM order_service os
         JOIN laundry_order o ON o.order_id = os.order_id
         WHERE o.customer_id = ?
         ORDER BY os.order_service_id`,
        [customerId],
      ),
      queryRows<RowDataPacket>(
        "SELECT * FROM payment WHERE customer_id = ? ORDER BY payment_date DESC, payment_id DESC",
        [customerId],
      ),
      queryRows<RowDataPacket>(
        `SELECT DISTINCT pa.*
         FROM payment_allocation pa
         LEFT JOIN payment p ON p.payment_id = pa.payment_id
         LEFT JOIN laundry_order o ON o.order_id = pa.order_id
         WHERE p.customer_id = ? OR o.customer_id = ?`,
        [customerId, customerId],
      ),
      queryRows<RowDataPacket>(
        `SELECT DISTINCT r.*
         FROM refund r
         LEFT JOIN payment p ON p.payment_id = r.payment_id
         LEFT JOIN laundry_order o ON o.order_id = r.order_id
         WHERE p.customer_id = ? OR o.customer_id = ?`,
        [customerId, customerId],
      ),
      queryRows<RowDataPacket>(
        "SELECT * FROM appointment WHERE customer_id = ? ORDER BY scheduled_at DESC, appointment_id DESC",
        [customerId],
      ),
      queryRows<RowDataPacket>(
        `SELECT shop_id,
                DATE_FORMAT(scheduled_at, '%Y-%m-%d %H:%i:00') AS scheduled_at,
                COUNT(*) AS booked
         FROM appointment
         WHERE status = 'booked' AND scheduled_at >= CURDATE()
         GROUP BY shop_id, DATE_FORMAT(scheduled_at, '%Y-%m-%d %H:%i:00')`,
      ),
    ]);

    return {
      ...emptyCatalog(),
      shops: mapShops(shops),
      roles: roles.map((row) => ({
        role_id: asNumber(row.role_id),
        role_name: row.role_name,
        description: asText(row.description),
      })),
      customers: customers.map((row) => ({
        customer_id: asNumber(row.customer_id),
        name: asText(row.name),
        phone: asText(row.phone),
        email: asText(row.email),
        address: asText(row.address),
        notes: asText(row.notes),
        is_active: asBool(row.is_active),
        created_at: asText(row.created_at),
      })),
      services: mapServices(services),
      shopServices: mapShopServices(shopServices),
      orders: orders.map((row) => ({
        order_id: asNumber(row.order_id),
        order_no: asText(row.order_no),
        shop_id: asNumber(row.shop_id),
        customer_id: asNumber(row.customer_id),
        received_by_employee_id: asNumber(row.received_by_employee_id),
        discount_approved_by_employee_id: asNullableNumber(
          row.discount_approved_by_employee_id,
        ),
        fulfillment_type: row.fulfillment_type,
        order_date: asText(row.order_date),
        due_at: asText(row.due_at),
        weight_kg: asNullableNumber(row.weight_kg),
        subtotal: asNumber(row.subtotal),
        discount_amount: asNumber(row.discount_amount),
        total_amount: asNumber(row.total_amount),
        status: row.status,
      })),
      orderServices: orderServices.map((row) => ({
        order_service_id: asNumber(row.order_service_id),
        order_id: asNumber(row.order_id),
        service_id: asNumber(row.service_id),
        weight_kg: asNullableNumber(row.weight_kg),
        quantity: asNumber(row.quantity),
        unit_price: asNumber(row.unit_price),
        subtotal: asNumber(row.subtotal),
      })),
      payments: payments.map((row) => ({
        payment_id: asNumber(row.payment_id),
        receipt_no: asText(row.receipt_no),
        shop_id: asNumber(row.shop_id),
        customer_id: asNumber(row.customer_id),
        shift_id: asNumber(row.shift_id),
        received_by_employee_id: asNumber(row.received_by_employee_id),
        payment_date: asText(row.payment_date),
        amount_paid: asNumber(row.amount_paid),
        payment_method: row.payment_method,
        reference_no: row.reference_no ? asText(row.reference_no) : null,
        status: row.status,
      })),
      allocations: allocations.map((row) => ({
        allocation_id: asNumber(row.allocation_id),
        payment_id: asNumber(row.payment_id),
        order_id: asNumber(row.order_id),
        amount_applied: asNumber(row.amount_applied),
      })),
      refunds: refunds.map((row) => ({
        refund_id: asNumber(row.refund_id),
        payment_id: asNumber(row.payment_id),
        order_id: asNullableNumber(row.order_id),
        shift_id: asNumber(row.shift_id),
        processed_by_employee_id: asNumber(row.processed_by_employee_id),
        refund_date: asText(row.refund_date),
        refund_amount: asNumber(row.refund_amount),
        reason: asText(row.reason),
        status: row.status,
      })),
      appointments: appointments.map((row) => ({
        appointment_id: asNumber(row.appointment_id),
        appointment_no: asText(row.appointment_no),
        shop_id: asNumber(row.shop_id),
        customer_id: asNumber(row.customer_id),
        service_id: asNumber(row.service_id),
        fulfillment_type: (row.fulfillment_type || "counter") as "counter" | "pickup" | "delivery",
        scheduled_at: asText(row.scheduled_at),
        quantity: asNullableNumber(row.quantity),
        notes: asText(row.notes),
        status: row.status,
        order_id: asNullableNumber(row.order_id),
        created_at: asText(row.created_at),
      })),
      bookedSlots: mapBookedSlots(bookedSlots),
    };
  }

  const [
    allShops,
    roles,
    employees,
    employeeShops,
    customers,
    userAccounts,
    allServices,
    allShopServices,
    orders,
    orderServices,
    payments,
    allocations,
    refunds,
    inventoryItems,
    shopStock,
    appointments,
    bookedSlots,
    cashierShifts,
  ] = await Promise.all([
    queryRows<RowDataPacket>("SELECT * FROM shop ORDER BY shop_id"),
    queryRows<RowDataPacket>("SELECT * FROM role ORDER BY role_id"),
    queryRows<RowDataPacket>("SELECT * FROM employee ORDER BY employee_id"),
    queryRows<RowDataPacket>("SELECT * FROM employee_shop"),
    queryRows<RowDataPacket>("SELECT * FROM customer ORDER BY customer_id"),
    queryRows<RowDataPacket>(
      "SELECT user_id, role_id, employee_id, customer_id, username, is_active, last_login FROM user_account ORDER BY user_id",
    ),
    queryRows<RowDataPacket>("SELECT * FROM service ORDER BY service_id"),
    queryRows<RowDataPacket>("SELECT * FROM shop_service"),
    queryRows<RowDataPacket>(
      "SELECT * FROM laundry_order ORDER BY order_date DESC, order_id DESC",
    ),
    queryRows<RowDataPacket>(
      "SELECT * FROM order_service ORDER BY order_service_id",
    ),
    queryRows<RowDataPacket>(
      "SELECT * FROM payment ORDER BY payment_date DESC, payment_id DESC",
    ),
    queryRows<RowDataPacket>("SELECT * FROM payment_allocation"),
    queryRows<RowDataPacket>("SELECT * FROM refund"),
    queryRows<RowDataPacket>(
      "SELECT * FROM inventory_item ORDER BY item_id",
    ),
    queryRows<RowDataPacket>("SELECT * FROM shop_stock"),
    queryRows<RowDataPacket>(
      "SELECT * FROM appointment ORDER BY scheduled_at DESC, appointment_id DESC",
    ),
    queryRows<RowDataPacket>(
      `SELECT shop_id,
              DATE_FORMAT(scheduled_at, '%Y-%m-%d %H:%i:00') AS scheduled_at,
              COUNT(*) AS booked
       FROM appointment
       WHERE status = 'booked' AND scheduled_at >= CURDATE()
       GROUP BY shop_id, DATE_FORMAT(scheduled_at, '%Y-%m-%d %H:%i:00')`,
    ),
    queryRows<RowDataPacket>(
      "SELECT * FROM cashier_shift ORDER BY opened_at DESC, shift_id DESC",
    ),
  ]);

  return {
    shops: mapShops(allShops),
    roles: roles.map((row) => ({
      role_id: asNumber(row.role_id),
      role_name: row.role_name,
      description: asText(row.description),
    })),
    employees: employees.map((row) => ({
      employee_id: asNumber(row.employee_id),
      name: asText(row.name),
      position: asText(row.position),
      phone: asText(row.phone),
      is_active: asBool(row.is_active),
    })),
    employeeShops: employeeShops.map((row) => ({
      employee_id: asNumber(row.employee_id),
      shop_id: asNumber(row.shop_id),
      is_primary: asBool(row.is_primary),
    })),
    customers: customers.map((row) => ({
      customer_id: asNumber(row.customer_id),
      name: asText(row.name),
      phone: asText(row.phone),
      email: asText(row.email),
      address: asText(row.address),
      notes: asText(row.notes),
      is_active: asBool(row.is_active),
      created_at: asText(row.created_at),
    })),
    userAccounts: userAccounts.map((row) => ({
      user_id: asNumber(row.user_id),
      role_id: asNumber(row.role_id),
      employee_id: asNullableNumber(row.employee_id),
      customer_id: asNullableNumber(row.customer_id),
      username: asText(row.username),
      password_hash: "",
      is_active: asBool(row.is_active),
      last_login: row.last_login ? asText(row.last_login) : null,
    })),
    services: mapServices(allServices),
    shopServices: mapShopServices(allShopServices),
    orders: orders.map((row) => ({
      order_id: asNumber(row.order_id),
      order_no: asText(row.order_no),
      shop_id: asNumber(row.shop_id),
      customer_id: asNumber(row.customer_id),
      received_by_employee_id: asNumber(row.received_by_employee_id),
      discount_approved_by_employee_id: asNullableNumber(
        row.discount_approved_by_employee_id,
      ),
      fulfillment_type: row.fulfillment_type,
      order_date: asText(row.order_date),
      due_at: asText(row.due_at),
      weight_kg: asNullableNumber(row.weight_kg),
      subtotal: asNumber(row.subtotal),
      discount_amount: asNumber(row.discount_amount),
      total_amount: asNumber(row.total_amount),
      status: row.status,
    })),
    orderServices: orderServices.map((row) => ({
      order_service_id: asNumber(row.order_service_id),
      order_id: asNumber(row.order_id),
      service_id: asNumber(row.service_id),
      weight_kg: asNullableNumber(row.weight_kg),
      quantity: asNumber(row.quantity),
      unit_price: asNumber(row.unit_price),
      subtotal: asNumber(row.subtotal),
    })),
    payments: payments.map((row) => ({
      payment_id: asNumber(row.payment_id),
      receipt_no: asText(row.receipt_no),
      shop_id: asNumber(row.shop_id),
      customer_id: asNumber(row.customer_id),
      shift_id: asNumber(row.shift_id),
      received_by_employee_id: asNumber(row.received_by_employee_id),
      payment_date: asText(row.payment_date),
      amount_paid: asNumber(row.amount_paid),
      payment_method: row.payment_method,
      reference_no: row.reference_no ? asText(row.reference_no) : null,
      status: row.status,
    })),
    allocations: allocations.map((row) => ({
      allocation_id: asNumber(row.allocation_id),
      payment_id: asNumber(row.payment_id),
      order_id: asNumber(row.order_id),
      amount_applied: asNumber(row.amount_applied),
    })),
    refunds: refunds.map((row) => ({
      refund_id: asNumber(row.refund_id),
      payment_id: asNumber(row.payment_id),
      order_id: asNullableNumber(row.order_id),
      shift_id: asNumber(row.shift_id),
      processed_by_employee_id: asNumber(row.processed_by_employee_id),
      refund_date: asText(row.refund_date),
      refund_amount: asNumber(row.refund_amount),
      reason: asText(row.reason),
      status: row.status,
    })),
    inventoryItems: inventoryItems.map((row) => ({
      item_id: asNumber(row.item_id),
      sku: asText(row.sku),
      item_name: asText(row.item_name),
      category: asText(row.category),
      unit: asText(row.unit),
      is_active: asBool(row.is_active),
    })),
    shopStock: shopStock.map((row) => ({
      shop_id: asNumber(row.shop_id),
      item_id: asNumber(row.item_id),
      qty_on_hand: asNumber(row.qty_on_hand),
      reorder_level: asNumber(row.reorder_level),
      unit_cost: asNumber(row.unit_cost),
    })),
    appointments: appointments.map((row) => ({
      appointment_id: asNumber(row.appointment_id),
      appointment_no: asText(row.appointment_no),
      shop_id: asNumber(row.shop_id),
      customer_id: asNumber(row.customer_id),
      service_id: asNumber(row.service_id),
      fulfillment_type: (row.fulfillment_type || "counter") as "counter" | "pickup" | "delivery",
      scheduled_at: asText(row.scheduled_at),
      quantity: asNullableNumber(row.quantity),
      notes: asText(row.notes),
      status: row.status,
      order_id: asNullableNumber(row.order_id),
      created_at: asText(row.created_at),
    })),
    bookedSlots: mapBookedSlots(bookedSlots),
    cashierShifts: cashierShifts.map((row) => ({
      shift_id: asNumber(row.shift_id),
      shop_id: asNumber(row.shop_id),
      employee_id: asNumber(row.employee_id),
      opened_at: asText(row.opened_at),
      closed_at: row.closed_at ? asText(row.closed_at) : null,
      opening_cash: asNumber(row.opening_cash),
      counted_cash: asNullableNumber(row.counted_cash),
      status: row.status,
    })),
  };
}
