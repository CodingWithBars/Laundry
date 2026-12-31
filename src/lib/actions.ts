"use server";

import { randomBytes } from "crypto";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { isCustomerOnlyMode } from "@/lib/app-mode";
import {
  hasAnyUserAccount,
  loadCatalog,
  loadSessionByUserId,
} from "@/lib/catalog";
import type { Catalog } from "@/lib/catalog-types";
import { executeSql, getPool, queryRows } from "@/lib/db";
import { statusesForRole } from "@/lib/access";
import { hashPassword, verifyPassword } from "@/lib/password";
import { optionalPhone, requiredPhone } from "@/lib/phone";
import {
  clearSessionCookie,
  readSessionUserId,
  setSessionCookie,
} from "@/lib/session";
import type {
  FulfillmentType,
  OrderStatus,
  PaymentMethod,
  PricingUnit,
  RoleName,
  SessionUser,
} from "@/lib/types";

function asBool(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function requiredText(value: string, label: string) {
  const text = value.trim();
  if (!text) throw new Error(`${label} is required.`);
  return text;
}

function optionalText(value: string | null | undefined) {
  const text = value?.trim() ?? "";
  return text ? text : null;
}

function assertLocalMode() {
  if (isCustomerOnlyMode()) {
    throw new Error("Staff operations are available only on the local shop system.");
  }
}

async function writeAuditLog(
  conn: PoolConnection | null,
  entry: {
    userId: number;
    shopId: number | null;
    action: string;
    tableName: string;
    rowId: number | null;
    detail: string;
  },
) {
  const sql = `INSERT INTO audit_log (user_id, shop_id, action, table_name, row_id, detail)
               VALUES (?, ?, ?, ?, ?, ?)`;
  const params = [
    entry.userId,
    entry.shopId,
    entry.action,
    entry.tableName,
    entry.rowId,
    entry.detail,
  ];
  if (conn) {
    await conn.query(sql, params);
  } else {
    await executeSql(sql, params);
  }
}

function failDuplicate(error: unknown, message: string): never {
  const code = (error as { code?: string }).code;
  const sqlMessage = String((error as { sqlMessage?: string }).sqlMessage ?? "");
  if (code === "ER_DUP_ENTRY") throw new Error(message);
  if (error instanceof Error && !code) throw error;
  if (/chk_user_identity|exactly one of employee or customer/i.test(sqlMessage)) {
    throw new Error("A login must belong to either a staff member or a customer.");
  }
  throw new Error("We could not save that. Check the details and try again.");
}

async function currentSession(): Promise<SessionUser | null> {
  const userId = await readSessionUserId();
  if (!userId) return null;
  const session = await loadSessionByUserId(userId);
  if (!session) return null;
  if (isCustomerOnlyMode() && session.role !== "customer") return null;
  return session;
}

async function requireSession(): Promise<SessionUser> {
  const session = await currentSession();
  if (!session) throw new Error("Sign in first.");
  return session;
}

async function requireRole(roles: RoleName[]): Promise<SessionUser> {
  const session = await requireSession();
  if (!roles.includes(session.role)) {
    throw new Error("This role cannot change that record.");
  }
  return session;
}

function requireShopAccess(session: SessionUser, shopId: number) {
  if (session.role === "admin") return;
  if (!session.shop_ids.includes(shopId)) {
    throw new Error("This shop is outside the signed-in staff assignment.");
  }
}

async function roleIdFor(roleName: RoleName) {
  const rows = await queryRows<RowDataPacket>(
    "SELECT role_id FROM role WHERE role_name = ?",
    [roleName],
  );
  if (!rows[0]) throw new Error("Role is not set up in the database.");
  return Number(rows[0].role_id);
}

async function catalogAfterWrite(session: SessionUser | null): Promise<Catalog> {
  revalidatePath("/", "layout");
  return loadCatalog(session);
}

export async function refreshCatalog(): Promise<Catalog> {
  const session = await currentSession();
  return loadCatalog(session);
}

export async function findExistingPerson(input: { name?: string; username?: string }) {
  assertLocalMode();
  const anyAccount = await hasAnyUserAccount();
  if (anyAccount) {
    await requireRole(["admin", "manager", "cashier"]);
  }

  const name = input.name?.trim() ?? "";
  const username = input.username?.trim() ?? "";
  let nameExists = false;
  let usernameExists = false;

  if (name) {
    const rows = await queryRows<RowDataPacket>(
      `SELECT 1 AS found FROM employee WHERE LOWER(name) = LOWER(?)
       UNION
       SELECT 1 AS found FROM customer WHERE LOWER(name) = LOWER(?)
       LIMIT 1`,
      [name, name],
    );
    nameExists = rows.length > 0;
  }

  if (username) {
    const rows = await queryRows<RowDataPacket>(
      "SELECT 1 AS found FROM user_account WHERE LOWER(username) = LOWER(?) LIMIT 1",
      [username],
    );
    usernameExists = rows.length > 0;
  }

  return { nameExists, usernameExists };
}

export async function loginWithDatabase(
  username: string,
  password: string,
  audience?: "customer" | "staff",
) {
  const cleanUsername = username.trim();
  if (!cleanUsername || !password) return null;
  const rows = await queryRows<RowDataPacket>(
    "SELECT user_id, password_hash, is_active FROM user_account WHERE username = ?",
    [cleanUsername],
  );
  const account = rows[0];
  if (!account || !asBool(account.is_active)) return null;
  if (!(await verifyPassword(password, String(account.password_hash)))) return null;

  const session = await loadSessionByUserId(Number(account.user_id));
  if (!session) return null;

  if (isCustomerOnlyMode() && session.role !== "customer") {
    throw new Error("Staff accounts sign in on the local shop system.");
  }
  if (audience === "customer" && session.role !== "customer") {
    throw new Error("Staff accounts sign in from Staff sign in.");
  }
  if (audience === "staff" && session.role === "customer") {
    throw new Error("Customer accounts sign in from Customer sign in.");
  }

  await executeSql("UPDATE user_account SET last_login = NOW() WHERE user_id = ?", [
    account.user_id,
  ]);
  await setSessionCookie(session.user_id);
  revalidatePath("/", "layout");
  return { session, catalog: await loadCatalog(session) };
}

export async function logoutSession(): Promise<Catalog> {
  await clearSessionCookie();
  revalidatePath("/", "layout");
  return loadCatalog(null);
}

export async function registerCustomerAccount(input: {
  name: string;
  phone: string;
  email?: string;
  address: string;
  username: string;
  password: string;
}) {
  const name = requiredText(input.name, "Full name");
  const phone = requiredPhone(input.phone);
  const email = optionalText(input.email);
  const address = requiredText(input.address, "Pickup / delivery address");
  const username = requiredText(input.username, "Username");
  if (input.password.trim().length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }

  const passwordHash = await hashPassword(input.password);
  const roleId = await roleIdFor("customer");
  const connection = await getPool().getConnection();
  let userId = 0;

  try {
    await connection.beginTransaction();
    const [existingPhone] = await connection.query<RowDataPacket[]>(
      "SELECT customer_id FROM customer WHERE phone = ? LIMIT 1",
      [phone],
    );
    if (existingPhone[0]) {
      throw new Error("That phone number is already registered. Sign in instead.");
    }
    const [existingUser] = await connection.query<RowDataPacket[]>(
      "SELECT user_id FROM user_account WHERE LOWER(username) = LOWER(?) LIMIT 1",
      [username],
    );
    if (existingUser[0]) {
      throw new Error("That username is already taken. Choose another one.");
    }

    const [customerResult] = await connection.query(
      `INSERT INTO customer (name, phone, email, address, notes, is_active)
       VALUES (?, ?, ?, ?, 'Self-registered online', 1)`,
      [name, phone, email, address],
    );
    const customerId = Number((customerResult as { insertId: number }).insertId);

    const [userResult] = await connection.query(
      `INSERT INTO user_account (role_id, employee_id, customer_id, username, password_hash, is_active)
       VALUES (?, NULL, ?, ?, ?, 1)`,
      [roleId, customerId, username, passwordHash],
    );
    userId = Number((userResult as { insertId: number }).insertId);

    const [shops] = await connection.query<RowDataPacket[]>(
      "SELECT shop_id FROM shop WHERE is_active = 1 ORDER BY shop_id LIMIT 1",
    );
    const shopId = shops[0] ? Number(shops[0].shop_id) : null;

    await writeAuditLog(connection, {
      userId,
      shopId,
      action: "customer.register",
      tableName: "user_account",
      rowId: userId,
      detail: `Customer ${username} (${name}) registered online`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error instanceof Error && !("code" in error)) throw error;
    failDuplicate(error, "That username or phone number is already registered.");
  } finally {
    connection.release();
  }

  const session = await loadSessionByUserId(userId);
  if (!session) throw new Error("Could not sign in after registration.");
  await setSessionCookie(session.user_id);
  return { session, catalog: await catalogAfterWrite(session) };
}

export async function setupFirstAdmin(input: {
  name: string;
  username: string;
  password: string;
}) {
  assertLocalMode();
  const existing = await queryRows<RowDataPacket>(
    "SELECT COUNT(*) AS total FROM user_account",
  );
  if (Number(existing[0]?.total ?? 0) > 0) {
    throw new Error("An account already exists. Sign in instead.");
  }

  const name = requiredText(input.name, "Name");
  const username = requiredText(input.username, "Username");
  if (input.password.trim().length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }

  const passwordHash = await hashPassword(input.password);
  const roleId = await roleIdFor("admin");
  const connection = await getPool().getConnection();
  let userId = 0;
  try {
    await connection.beginTransaction();
    const [employeeResult] = await connection.query(
      "INSERT INTO employee (name, position, phone, is_active) VALUES (?, 'Admin', NULL, 1)",
      [name],
    );
    const employeeId = Number((employeeResult as { insertId: number }).insertId);
    const [userResult] = await connection.query(
      `INSERT INTO user_account (role_id, employee_id, customer_id, username, password_hash, is_active)
       VALUES (?, ?, NULL, ?, ?, 1)`,
      [roleId, employeeId, username, passwordHash],
    );
    userId = Number((userResult as { insertId: number }).insertId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That username is already taken.");
  } finally {
    connection.release();
  }

  const session = await loadSessionByUserId(userId);
  if (!session) throw new Error("Could not create the first admin.");
  await setSessionCookie(session.user_id);
  return { session, catalog: await catalogAfterWrite(session) };
}

function minutesOf(value: string) {
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  return (hours || 0) * 60 + (minutes || 0);
}

function normalizeTime(value: string, label: string) {
  const match = value.trim().match(/^(\d{2}):(\d{2})(?::\d{2})?$/);
  if (!match) throw new Error(`${label} must use HH:MM.`);
  return `${match[1]}:${match[2]}:00`;
}

function validateShopHours(input: {
  openTime?: string;
  closeTime?: string;
  slotMinutes?: number;
  slotCapacity?: number;
}) {
  const openTime = normalizeTime(input.openTime ?? "08:00", "Opening time");
  const closeTime = normalizeTime(input.closeTime ?? "17:00", "Closing time");
  const slotMinutes = Math.round(Number(input.slotMinutes ?? 60));
  const slotCapacity = Math.round(Number(input.slotCapacity ?? 4));
  if (minutesOf(closeTime) <= minutesOf(openTime)) {
    throw new Error("Closing time must be after opening time.");
  }
  if (slotMinutes < 15 || slotMinutes > 180) {
    throw new Error("Drop-off slots must be between 15 and 180 minutes.");
  }
  if (slotCapacity < 1 || slotCapacity > 20) {
    throw new Error("Each time slot can take between 1 and 20 appointments.");
  }
  return { openTime, closeTime, slotMinutes, slotCapacity };
}

function normalizeSlot(value: string) {
  const match = value.trim().replace("T", " ").match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/);
  if (!match) throw new Error("Choose a valid drop-off time.");
  return `${match[1]} ${match[2]}:00`;
}

export async function createShop(input: {
  shopCode: string;
  shopName: string;
  phone: string;
  address: string;
  openTime?: string;
  closeTime?: string;
  slotMinutes?: number;
  slotCapacity?: number;
}): Promise<Catalog> {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  const { openTime, closeTime, slotMinutes, slotCapacity } =
    validateShopHours(input);

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [countRows] = await connection.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM shop FOR UPDATE",
    );
    if (Number(countRows[0]?.total ?? 0) >= 1) {
      throw new Error("This system uses one laundry shop.");
    }
    const [shopResult] = await connection.query(
      `INSERT INTO shop
         (shop_code, shop_name, phone, address, is_active, open_time, close_time, slot_minutes, slot_capacity)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)`,
      [
        requiredText(input.shopCode, "Shop code"),
        requiredText(input.shopName, "Shop name"),
        optionalPhone(input.phone),
        optionalText(input.address),
        openTime,
        closeTime,
        slotMinutes,
        slotCapacity,
      ],
    );
    const shopId = Number((shopResult as { insertId: number }).insertId);
    await connection.query(
      `INSERT INTO employee_shop (employee_id, shop_id, is_primary)
       SELECT e.employee_id, ?, 1
       FROM employee e
       WHERE e.is_active = 1
         AND NOT EXISTS (
           SELECT 1 FROM employee_shop es WHERE es.employee_id = e.employee_id AND es.shop_id = ?
         )`,
      [shopId, shopId],
    );
    await writeAuditLog(connection, {
      userId: actor.user_id,
      shopId,
      action: "shop.create",
      tableName: "shop",
      rowId: shopId,
      detail: `Created shop ${input.shopCode.trim()} (${input.shopName.trim()})`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That shop code is already in use.");
  } finally {
    connection.release();
  }

  const refreshed = await loadSessionByUserId(actor.user_id);
  return catalogAfterWrite(refreshed);
}

export async function updateShop(input: {
  shopId: number;
  shopCode: string;
  shopName: string;
  phone: string;
  address: string;
  isActive: boolean;
  openTime?: string;
  closeTime?: string;
  slotMinutes?: number;
  slotCapacity?: number;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  const { openTime, closeTime, slotMinutes, slotCapacity } =
    validateShopHours(input);
  try {
    await executeSql(
      `UPDATE shop
       SET shop_code = ?, shop_name = ?, phone = ?, address = ?, is_active = ?,
           open_time = ?, close_time = ?, slot_minutes = ?, slot_capacity = ?
       WHERE shop_id = ?`,
      [
        requiredText(input.shopCode, "Shop code"),
        requiredText(input.shopName, "Shop name"),
        optionalPhone(input.phone),
        optionalText(input.address),
        input.isActive ? 1 : 0,
        openTime,
        closeTime,
        slotMinutes,
        slotCapacity,
        input.shopId,
      ],
    );
    await writeAuditLog(null, {
      userId: actor.user_id,
      shopId: input.shopId,
      action: "shop.update",
      tableName: "shop",
      rowId: input.shopId,
      detail: `Updated shop ${input.shopCode.trim()} (${input.shopName.trim()})`,
    });
  } catch (error) {
    failDuplicate(error, "That shop code is already in use.");
  }
  return catalogAfterWrite(actor);
}

export async function createCustomer(input: {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager", "cashier"]);
  try {
    const result = await executeSql(
      `INSERT INTO customer (name, phone, email, address, notes, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [
        requiredText(input.name, "Name"),
        requiredPhone(input.phone),
        optionalText(input.email),
        optionalText(input.address),
        optionalText(input.notes),
      ],
    );
    await writeAuditLog(null, {
      userId: actor.user_id,
      shopId: actor.shop_ids[0] ?? null,
      action: "customer.create",
      tableName: "customer",
      rowId: result.insertId,
      detail: `Created customer ${input.name.trim()}`,
    });
  } catch (error) {
    failDuplicate(error, "That phone number is already on file.");
  }
  return catalogAfterWrite(actor);
}

export async function updateCustomer(input: {
  customerId: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  isActive: boolean;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager", "cashier"]);
  try {
    await executeSql(
      `UPDATE customer
       SET name = ?, phone = ?, email = ?, address = ?, notes = ?, is_active = ?
       WHERE customer_id = ?`,
      [
        requiredText(input.name, "Name"),
        requiredPhone(input.phone),
        optionalText(input.email),
        optionalText(input.address),
        optionalText(input.notes),
        input.isActive ? 1 : 0,
        input.customerId,
      ],
    );
    await writeAuditLog(null, {
      userId: actor.user_id,
      shopId: actor.shop_ids[0] ?? null,
      action: "customer.update",
      tableName: "customer",
      rowId: input.customerId,
      detail: `Updated customer ${input.name.trim()}`,
    });
  } catch (error) {
    failDuplicate(error, "That phone number is already on file.");
  }
  return catalogAfterWrite(actor);
}

export async function createService(input: {
  serviceName: string;
  pricingUnit: PricingUnit;
  turnaroundHours: number;
  prices: Array<{ shopId: number; unitPrice: number }>;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  const serviceName = requiredText(input.serviceName, "Service name");
  const turnaround = Math.max(1, Math.round(Number(input.turnaroundHours) || 0));
  if (!["kg", "piece", "load"].includes(input.pricingUnit)) {
    throw new Error("Choose a pricing unit.");
  }

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [serviceResult] = await connection.query(
      `INSERT INTO service (service_name, pricing_unit, turnaround_hours, is_active)
       VALUES (?, ?, ?, 1)`,
      [serviceName, input.pricingUnit, turnaround],
    );
    const serviceId = Number((serviceResult as { insertId: number }).insertId);
    const [shops] = await connection.query<RowDataPacket[]>(
      "SELECT shop_id FROM shop",
    );
    for (const shop of shops) {
      const shopId = Number(shop.shop_id);
      const price = input.prices.find((row) => row.shopId === shopId);
      const unitPrice = Number(price?.unitPrice ?? 0);
      if (unitPrice < 0) throw new Error("Price cannot be negative.");
      await connection.query(
        `INSERT INTO shop_service (shop_id, service_id, unit_price, is_active)
         VALUES (?, ?, ?, ?)`,
        [shopId, serviceId, unitPrice, unitPrice > 0 ? 1 : 0],
      );
    }
    await writeAuditLog(connection, {
      userId: actor.user_id,
      shopId: actor.shop_ids[0] ?? null,
      action: "service.create",
      tableName: "service",
      rowId: serviceId,
      detail: `Created service ${serviceName}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That service name is already in use.");
  } finally {
    connection.release();
  }
  return catalogAfterWrite(actor);
}

export async function updateService(input: {
  serviceId: number;
  serviceName: string;
  pricingUnit: PricingUnit;
  turnaroundHours: number;
  isActive: boolean;
  prices: Array<{ shopId: number; unitPrice: number }>;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `UPDATE service
       SET service_name = ?, pricing_unit = ?, turnaround_hours = ?, is_active = ?
       WHERE service_id = ?`,
      [
        requiredText(input.serviceName, "Service name"),
        input.pricingUnit,
        Math.max(1, Math.round(Number(input.turnaroundHours) || 0)),
        input.isActive ? 1 : 0,
        input.serviceId,
      ],
    );
    for (const price of input.prices) {
      const unitPrice = Number(price.unitPrice);
      if (unitPrice < 0) throw new Error("Price cannot be negative.");
      await connection.query(
        `INSERT INTO shop_service (shop_id, service_id, unit_price, is_active)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE unit_price = VALUES(unit_price), is_active = VALUES(is_active)`,
        [price.shopId, input.serviceId, unitPrice, unitPrice > 0 ? 1 : 0],
      );
    }
    await writeAuditLog(connection, {
      userId: actor.user_id,
      shopId: actor.shop_ids[0] ?? null,
      action: "service.update",
      tableName: "service",
      rowId: input.serviceId,
      detail: `Updated service ${input.serviceName.trim()}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That service name is already in use.");
  } finally {
    connection.release();
  }
  return catalogAfterWrite(actor);
}

export async function createStaffUser(input: {
  name: string;
  phone: string;
  username: string;
  password: string;
  role: RoleName;
  shopIds: number[];
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  if (input.role === "customer") throw new Error("Use a customer login for customers.");
  if (actor.role === "manager" && input.role === "admin") {
    throw new Error("Only an admin can create another admin.");
  }
  if (input.password.trim().length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }
  const shops = await queryRows<RowDataPacket>(
    "SELECT shop_id FROM shop ORDER BY shop_id LIMIT 1",
  );
  const shopId = Number(shops[0]?.shop_id ?? 0);
  if (!shopId) throw new Error("Add the laundry shop before creating staff.");
  const shopIds = [shopId];

  const passwordHash = await hashPassword(input.password);
  const roleId = await roleIdFor(input.role);
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [employeeResult] = await connection.query(
      "INSERT INTO employee (name, position, phone, is_active) VALUES (?, ?, ?, 1)",
      [requiredText(input.name, "Name"), input.role, optionalPhone(input.phone)],
    );
    const employeeId = Number((employeeResult as { insertId: number }).insertId);
    for (const [index, assignedShopId] of shopIds.entries()) {
      await connection.query(
        "INSERT INTO employee_shop (employee_id, shop_id, is_primary) VALUES (?, ?, ?)",
        [employeeId, assignedShopId, index === 0 ? 1 : 0],
      );
    }
    const [userResult] = await connection.query(
      `INSERT INTO user_account (role_id, employee_id, customer_id, username, password_hash, is_active)
       VALUES (?, ?, NULL, ?, ?, 1)`,
      [roleId, employeeId, requiredText(input.username, "Username"), passwordHash],
    );
    const createdUserId = Number((userResult as { insertId: number }).insertId);
    await writeAuditLog(connection, {
      userId: actor.user_id,
      shopId,
      action: "user.create_staff",
      tableName: "user_account",
      rowId: createdUserId,
      detail: `Created ${input.role} login ${input.username.trim()}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That username is already taken.");
  } finally {
    connection.release();
  }
  return catalogAfterWrite(actor);
}

export async function createCustomerLogin(input: {
  customerId: number;
  username: string;
  password: string;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  if (input.password.trim().length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }
  const customers = await queryRows<RowDataPacket>(
    "SELECT customer_id FROM customer WHERE customer_id = ?",
    [input.customerId],
  );
  if (!customers[0]) throw new Error("Customer not found.");
  const existing = await queryRows<RowDataPacket>(
    "SELECT user_id FROM user_account WHERE customer_id = ?",
    [input.customerId],
  );
  if (existing[0]) throw new Error("That customer already has a login.");

  try {
    const result = await executeSql(
      `INSERT INTO user_account (role_id, employee_id, customer_id, username, password_hash, is_active)
       VALUES (?, NULL, ?, ?, ?, 1)`,
      [
        await roleIdFor("customer"),
        input.customerId,
        requiredText(input.username, "Username"),
        await hashPassword(input.password),
      ],
    );
    await writeAuditLog(null, {
      userId: actor.user_id,
      shopId: actor.shop_ids[0] ?? null,
      action: "user.create_customer",
      tableName: "user_account",
      rowId: result.insertId,
      detail: `Created customer login ${input.username.trim()} for customer #${input.customerId}`,
    });
  } catch (error) {
    failDuplicate(error, "That username is already taken.");
  }
  return catalogAfterWrite(actor);
}

async function assertCanManageTargetAccount(actor: SessionUser, accountId: number) {
  const rows = await queryRows<RowDataPacket>(
    `SELECT r.role_name
     FROM user_account ua
     JOIN role r ON r.role_id = ua.role_id
     WHERE ua.user_id = ?`,
    [accountId],
  );
  if (!rows[0]) throw new Error("Account not found.");
  if (actor.role === "manager" && String(rows[0].role_name) === "admin") {
    throw new Error("Only an admin can update an admin account.");
  }
}

export async function setAccountActive(input: {
  accountId: number;
  isActive: boolean;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  if (actor.user_id === input.accountId && !input.isActive) {
    throw new Error("You cannot deactivate your own login.");
  }
  await assertCanManageTargetAccount(actor, input.accountId);
  await executeSql("UPDATE user_account SET is_active = ? WHERE user_id = ?", [
    input.isActive ? 1 : 0,
    input.accountId,
  ]);
  await writeAuditLog(null, {
    userId: actor.user_id,
    shopId: actor.shop_ids[0] ?? null,
    action: "user.toggle",
    tableName: "user_account",
    rowId: input.accountId,
    detail: `${input.isActive ? "Activated" : "Deactivated"} account #${input.accountId}`,
  });
  return catalogAfterWrite(actor);
}

export async function resetAccountPassword(input: {
  accountId: number;
  password: string;
}) {
  assertLocalMode();
  const actor = await requireRole(["admin", "manager"]);
  if (input.password.trim().length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }
  await assertCanManageTargetAccount(actor, input.accountId);
  await executeSql("UPDATE user_account SET password_hash = ? WHERE user_id = ?", [
    await hashPassword(input.password),
    input.accountId,
  ]);
  await writeAuditLog(null, {
    userId: actor.user_id,
    shopId: actor.shop_ids[0] ?? null,
    action: "user.reset_password",
    tableName: "user_account",
    rowId: input.accountId,
    detail: `Reset password for account #${input.accountId}`,
  });
  return catalogAfterWrite(actor);
}

export async function createInventoryItem(input: {
  sku: string;
  itemName: string;
  category: string;
  unit: string;
  shopId: number;
  qtyOnHand: number;
  reorderLevel: number;
  unitCost: number;
}) {
  assertLocalMode();
  const session = await requireRole(["admin", "manager", "attendant"]);
  if (!session.employee_id) {
    throw new Error("Only staff can update inventory.");
  }
  requireShopAccess(session, input.shopId);
  if (input.qtyOnHand < 0 || input.reorderLevel < 0 || input.unitCost < 0) {
    throw new Error("Quantity, reorder level, and cost cannot be negative.");
  }
  const sku = requiredText(input.sku, "SKU");
  const itemName = requiredText(input.itemName, "Item name");
  const category = requiredText(input.category, "Category");
  const unit = requiredText(input.unit, "Unit");

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [itemResult] = await connection.query(
      `INSERT INTO inventory_item (sku, item_name, category, unit, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [sku, itemName, category, unit],
    );
    const itemId = Number((itemResult as { insertId: number }).insertId);
    await connection.query(
      `INSERT INTO shop_stock (shop_id, item_id, qty_on_hand, reorder_level, unit_cost)
       VALUES (?, ?, 0, ?, ?)`,
      [input.shopId, itemId, input.reorderLevel, input.unitCost],
    );
    if (input.qtyOnHand > 0) {
      await connection.query(
        `INSERT INTO stock_movement
           (shop_id, item_id, employee_id, approved_by_employee_id, movement_type, quantity, moved_at, notes)
         VALUES (?, ?, ?, NULL, 'receipt', ?, NOW(), 'Initial stock')`,
        [input.shopId, itemId, session.employee_id, input.qtyOnHand],
      );
    }
    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId: input.shopId,
      action: "inventory.create",
      tableName: "inventory_item",
      rowId: itemId,
      detail: `Created item ${sku} (${itemName}) with initial qty ${input.qtyOnHand}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That SKU is already in use.");
  } finally {
    connection.release();
  }
  return catalogAfterWrite(session);
}

export async function saveShopStock(input: {
  shopId: number;
  itemId: number;
  qtyOnHand: number;
  reorderLevel: number;
  unitCost: number;
}) {
  assertLocalMode();
  const session = await requireRole(["admin", "manager", "attendant"]);
  if (!session.employee_id) {
    throw new Error("Only staff can update inventory.");
  }
  requireShopAccess(session, input.shopId);
  if (input.qtyOnHand < 0 || input.reorderLevel < 0 || input.unitCost < 0) {
    throw new Error("Quantity, reorder level, and cost cannot be negative.");
  }

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO shop_stock (shop_id, item_id, qty_on_hand, reorder_level, unit_cost)
       VALUES (?, ?, 0, ?, ?)
       ON DUPLICATE KEY UPDATE reorder_level = VALUES(reorder_level), unit_cost = VALUES(unit_cost)`,
      [input.shopId, input.itemId, input.reorderLevel, input.unitCost],
    );
    const [stockRows] = await connection.query<RowDataPacket[]>(
      "SELECT qty_on_hand FROM shop_stock WHERE shop_id = ? AND item_id = ? FOR UPDATE",
      [input.shopId, input.itemId],
    );
    const currentQty = Number(stockRows[0]?.qty_on_hand ?? 0);
    const delta = Number((input.qtyOnHand - currentQty).toFixed(3));
    if (delta !== 0) {
      await connection.query(
        `INSERT INTO stock_movement
           (shop_id, item_id, employee_id, approved_by_employee_id, movement_type, quantity, moved_at, notes)
         VALUES (?, ?, ?, ?, 'adjust', ?, NOW(), 'Stock level update')`,
        [
          input.shopId,
          input.itemId,
          session.employee_id,
          session.employee_id,
          delta,
        ],
      );
    }
    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId: input.shopId,
      action: "inventory.adjust",
      tableName: "shop_stock",
      rowId: input.itemId,
      detail: `Updated item #${input.itemId} qty ${currentQty} -> ${input.qtyOnHand} (delta ${delta})`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "Could not update stock level.");
  } finally {
    connection.release();
  }
  return catalogAfterWrite(session);
}

export async function createLaundryOrder(input: {
  shopId: number;
  customerId: number;
  serviceId: number;
  quantity: number;
  fulfillment: FulfillmentType;
}) {
  assertLocalMode();
  const session = await requireRole(["admin", "manager", "cashier", "attendant"]);
  if (!session.employee_id) {
    throw new Error("Only staff can create orders.");
  }
  requireShopAccess(session, input.shopId);
  if (!(input.quantity > 0)) {
    throw new Error("Quantity must be greater than zero.");
  }

  const shops = await queryRows<RowDataPacket>(
    "SELECT shop_id, shop_code FROM shop WHERE shop_id = ? AND is_active = 1",
    [input.shopId],
  );
  const shop = shops[0];
  if (!shop) throw new Error("Shop not found.");

  const prices = await queryRows<RowDataPacket>(
    `SELECT ss.unit_price, s.pricing_unit, s.turnaround_hours
     FROM shop_service ss
     JOIN service s ON s.service_id = ss.service_id
     WHERE ss.shop_id = ? AND ss.service_id = ? AND ss.is_active = 1 AND s.is_active = 1`,
    [input.shopId, input.serviceId],
  );
  const priceRow = prices[0];
  if (!priceRow) throw new Error("That service is not offered at this shop.");
  if (!(Number(priceRow.unit_price) > 0)) {
    throw new Error("Set a shop price for that service before taking orders.");
  }

  const customers = await queryRows<RowDataPacket>(
    "SELECT customer_id FROM customer WHERE customer_id = ? AND is_active = 1",
    [input.customerId],
  );
  if (!customers[0]) throw new Error("Customer not found.");

  const unitPrice = Number(priceRow.unit_price);
  const quantity = Number(input.quantity);
  const subtotal = Number((unitPrice * quantity).toFixed(2));
  const weightKg = priceRow.pricing_unit === "kg" ? quantity : null;
  const turnaround = Math.max(1, Math.round(Number(priceRow.turnaround_hours ?? 24)));
  const prefix = String(shop.shop_code).split("-")[0] || "ORD";

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("SELECT shop_id FROM shop WHERE shop_id = ? FOR UPDATE", [
      input.shopId,
    ]);
    const [maxRows] = await connection.query<RowDataPacket[]>(
      "SELECT COALESCE(MAX(order_id), 0) AS max_id FROM laundry_order",
    );
    const nextNumber = 1000 + Number(maxRows[0]?.max_id ?? 0) + 1;
    const orderNo = `${prefix}-${nextNumber}`;

    const [orderResult] = await connection.query(
      `INSERT INTO laundry_order (
         order_no, shop_id, customer_id, received_by_employee_id,
         fulfillment_type, order_date, due_at, weight_kg,
         subtotal, discount_amount, total_amount, status
       ) VALUES (?, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? HOUR), ?, ?, 0, ?, 'received')`,
      [
        orderNo,
        input.shopId,
        input.customerId,
        session.employee_id,
        input.fulfillment,
        turnaround,
        weightKg,
        subtotal,
        subtotal,
      ],
    );
    const orderId = Number((orderResult as { insertId: number }).insertId);

    await connection.query(
      `INSERT INTO order_service (
         order_id, service_id, weight_kg, quantity, unit_price, subtotal
       ) VALUES (?, ?, ?, ?, ?, ?)`,
      [orderId, input.serviceId, weightKg, quantity, unitPrice, subtotal],
    );
    await connection.query(
      `INSERT INTO order_status_log (order_id, employee_id, status, changed_at)
       VALUES (?, ?, 'received', NOW())`,
      [orderId, session.employee_id],
    );
    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId: input.shopId,
      action: "order.create",
      tableName: "laundry_order",
      rowId: orderId,
      detail: `Created order ${orderNo}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That order number is already in use.");
  } finally {
    connection.release();
  }

  return catalogAfterWrite(session);
}

export async function updateOrderStatus(input: {
  orderId: number;
  status: OrderStatus;
}) {
  assertLocalMode();
  const session = await requireRole([
    "admin",
    "manager",
    "cashier",
    "attendant",
    "driver",
  ]);
  if (!session.employee_id) throw new Error("Only staff can update orders.");

  const allowed = statusesForRole(session.role);
  if (!allowed.includes(input.status)) {
    throw new Error("This role cannot set that order status.");
  }

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.query<RowDataPacket[]>(
      `SELECT o.order_id, o.order_no, o.shop_id, o.customer_id, o.fulfillment_type, o.status, c.address AS customer_address
       FROM laundry_order o
       JOIN customer c ON c.customer_id = o.customer_id
       WHERE o.order_id = ? FOR UPDATE`,
      [input.orderId],
    );
    const order = orders[0];
    if (!order) throw new Error("Order not found.");
    requireShopAccess(session, Number(order.shop_id));

    const current = String(order.status) as OrderStatus;
    const fulfillmentType = String(order.fulfillment_type) as FulfillmentType;
    if (session.role === "driver") {
      if (fulfillmentType === "counter") {
        throw new Error("Drivers can update pickup or delivery tickets only.");
      }
      const canHandleCurrent =
        (fulfillmentType === "pickup" && current === "received") ||
        ["ready", "out_for_delivery", "completed"].includes(current);
      if (!canHandleCurrent) {
        throw new Error("Drivers can update pickup and delivery tickets only.");
      }
    }
    if (
      session.role === "attendant" &&
      !["received", "washing", "drying", "folding", "ready"].includes(current)
    ) {
      throw new Error(
        "Attendants can update wash, dry, fold, and ready tickets only.",
      );
    }

    await connection.query(
      "UPDATE laundry_order SET status = ? WHERE order_id = ?",
      [input.status, input.orderId],
    );
    await connection.query(
      "INSERT INTO order_status_log (order_id, employee_id, status, changed_at) VALUES (?, ?, ?, NOW())",
      [input.orderId, session.employee_id, input.status],
    );

    if (
      fulfillmentType !== "counter" &&
      (input.status === "out_for_delivery" || input.status === "completed")
    ) {
      const deliveryStatus =
        input.status === "completed" ? "completed" : "assigned";
      const [existingDelivery] = await connection.query<RowDataPacket[]>(
        "SELECT delivery_id FROM delivery WHERE order_id = ? ORDER BY delivery_id DESC LIMIT 1",
        [input.orderId],
      );
      if (existingDelivery[0]) {
        await connection.query(
          `UPDATE delivery
           SET employee_id = ?, delivery_status = ?,
               completed_at = CASE WHEN ? = 'completed' THEN COALESCE(completed_at, NOW()) ELSE completed_at END
           WHERE delivery_id = ?`,
          [
            session.employee_id,
            deliveryStatus,
            deliveryStatus,
            existingDelivery[0].delivery_id,
          ],
        );
      } else {
        const [vehicles] = await connection.query<RowDataPacket[]>(
          "SELECT vehicle_id FROM vehicle WHERE shop_id = ? AND status = 'available' ORDER BY vehicle_id LIMIT 1",
          [order.shop_id],
        );
        const vehicleId = vehicles[0] ? Number(vehicles[0].vehicle_id) : null;
        const deliveryType =
          fulfillmentType === "pickup" ? "pickup" : "dropoff";
        const address = String(order.customer_address || "Shop delivery");
        await connection.query(
          `INSERT INTO delivery
             (order_id, employee_id, vehicle_id, delivery_type, scheduled_at, completed_at, delivery_status, address)
           VALUES (?, ?, ?, ?, NOW(), ${deliveryStatus === "completed" ? "NOW()" : "NULL"}, ?, ?)`,
          [
            input.orderId,
            session.employee_id,
            vehicleId,
            deliveryType,
            deliveryStatus,
            address,
          ],
        );
      }
    }

    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId: Number(order.shop_id),
      action: "order.update_status",
      tableName: "laundry_order",
      rowId: input.orderId,
      detail: `Order ${String(order.order_no)} status ${current} -> ${input.status}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error instanceof Error && !("code" in error)) throw error;
    failDuplicate(error, "We could not update this order status.");
  } finally {
    connection.release();
  }

  return catalogAfterWrite(session);
}

export async function closeCashierShift(input: {
  shiftId: number;
  countedCash: number;
}) {
  assertLocalMode();
  const session = await requireRole(["admin", "manager", "cashier"]);
  if (Number.isNaN(input.countedCash) || input.countedCash < 0) {
    throw new Error("Counted cash cannot be negative.");
  }

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<RowDataPacket[]>(
      "SELECT shift_id, shop_id, employee_id, status FROM cashier_shift WHERE shift_id = ? FOR UPDATE",
      [input.shiftId],
    );
    const shift = rows[0];
    if (!shift) throw new Error("Cashier shift not found.");
    requireShopAccess(session, Number(shift.shop_id));
    if (String(shift.status) !== "open") {
      throw new Error("This cashier shift is already closed.");
    }
    if (
      session.role === "cashier" &&
      session.employee_id !== Number(shift.employee_id)
    ) {
      throw new Error("Cashiers can close only their own shift.");
    }

    await connection.query(
      `UPDATE cashier_shift
       SET counted_cash = ?, closed_at = NOW(), status = 'closed'
       WHERE shift_id = ?`,
      [Number(input.countedCash.toFixed(2)), input.shiftId],
    );
    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId: Number(shift.shop_id),
      action: "shift.close",
      tableName: "cashier_shift",
      rowId: input.shiftId,
      detail: `Closed shift #${input.shiftId} with counted cash ${input.countedCash.toFixed(2)}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error instanceof Error && !("code" in error)) throw error;
    failDuplicate(error, "Could not close this shift.");
  } finally {
    connection.release();
  }

  return catalogAfterWrite(session);
}

export async function recordPayment(input: {
  orderId: number;
  amount: number;
  method: PaymentMethod;
  referenceNo: string;
}) {
  assertLocalMode();
  const session = await requireRole(["admin", "manager", "cashier"]);
  if (!session.employee_id) throw new Error("Only staff can record payments.");
  if (!(input.amount > 0)) throw new Error("Amount must be greater than zero.");
  if (!["cash", "card", "ewallet", "transfer"].includes(input.method)) {
    throw new Error("Choose a payment method.");
  }

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [orderRows] = await connection.query<RowDataPacket[]>(
      `SELECT order_id, shop_id, customer_id, total_amount, status
       FROM laundry_order WHERE order_id = ? FOR UPDATE`,
      [input.orderId],
    );
    const order = orderRows[0];
    if (!order) throw new Error("Order not found.");
    if (order.status === "cancelled") {
      throw new Error("A cancelled order cannot take payment.");
    }
    requireShopAccess(session, Number(order.shop_id));

    const [paidRows] = await connection.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(a.amount_applied), 0) AS paid
       FROM payment_allocation a
       JOIN payment p ON p.payment_id = a.payment_id
       WHERE a.order_id = ? AND p.status = 'posted'`,
      [input.orderId],
    );
    const [refundRows] = await connection.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(refund_amount), 0) AS refunded
       FROM refund WHERE order_id = ? AND status = 'posted'`,
      [input.orderId],
    );
    const balance = Number(
      (
        Number(order.total_amount) -
        Number(paidRows[0]?.paid ?? 0) +
        Number(refundRows[0]?.refunded ?? 0)
      ).toFixed(2),
    );
    if (input.amount - balance > 0.001) {
      throw new Error("Amount cannot be more than the unpaid balance.");
    }

    const [shiftRows] = await connection.query<RowDataPacket[]>(
      `SELECT shift_id FROM cashier_shift
       WHERE shop_id = ? AND employee_id = ? AND status = 'open'
       ORDER BY shift_id DESC LIMIT 1`,
      [order.shop_id, session.employee_id],
    );
    let shiftId = Number(shiftRows[0]?.shift_id ?? 0);
    if (!shiftId) {
      const [shiftResult] = await connection.query(
        `INSERT INTO cashier_shift
           (shop_id, employee_id, opened_at, closed_at, opening_cash, counted_cash, status)
         VALUES (?, ?, NOW(), NULL, 0, NULL, 'open')`,
        [order.shop_id, session.employee_id],
      );
      shiftId = Number((shiftResult as { insertId: number }).insertId);
    }

    const receiptNo = `RCP-${Date.now()}-${randomBytes(2).toString("hex").toUpperCase()}`;
    const [paymentResult] = await connection.query(
      `INSERT INTO payment (
         receipt_no, shop_id, customer_id, shift_id, received_by_employee_id,
         payment_date, amount_paid, payment_method, reference_no, status
       ) VALUES (?, ?, ?, ?, ?, NOW(), ?, ?, ?, 'posted')`,
      [
        receiptNo,
        order.shop_id,
        order.customer_id,
        shiftId,
        session.employee_id,
        input.amount,
        input.method,
        optionalText(input.referenceNo),
      ],
    );
    const paymentId = Number((paymentResult as { insertId: number }).insertId);
    await connection.query(
      `INSERT INTO payment_allocation (payment_id, order_id, amount_applied)
       VALUES (?, ?, ?)`,
      [paymentId, input.orderId, input.amount],
    );
    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId: Number(order.shop_id),
      action: "payment.collect",
      tableName: "payment",
      rowId: paymentId,
      detail: `Receipt ${receiptNo} (${input.method}) applied to order #${input.orderId}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    failDuplicate(error, "That receipt is already in use.");
  } finally {
    connection.release();
  }

  return catalogAfterWrite(session);
}

async function assertBookableSlot(shopId: number, scheduledAt: string) {
  const shops = await queryRows<RowDataPacket>(
    `SELECT shop_id, open_time, close_time, slot_minutes, slot_capacity
     FROM shop WHERE shop_id = ? AND is_active = 1`,
    [shopId],
  );
  const shop = shops[0];
  if (!shop) throw new Error("Shop not found.");

  const slot = new Date(scheduledAt.replace(" ", "T"));
  if (Number.isNaN(slot.getTime())) throw new Error("Choose a valid drop-off time.");
  if (slot.getTime() <= Date.now()) {
    throw new Error("Choose a later drop-off time.");
  }
  const limit = new Date();
  limit.setDate(limit.getDate() + 7);
  if (slot.getTime() > limit.getTime()) {
    throw new Error("Appointments can be booked up to 7 days ahead.");
  }

  const open = minutesOf(String(shop.open_time));
  const close = minutesOf(String(shop.close_time));
  const step = Math.max(15, Number(shop.slot_minutes ?? 60));
  const minute = slot.getHours() * 60 + slot.getMinutes();
  if (minute < open || minute + step > close || (minute - open) % step !== 0) {
    throw new Error("That time is outside the shop drop-off slots.");
  }

  return {
    capacity: Math.max(1, Number(shop.slot_capacity ?? 4)),
  };
}

export async function bookAppointment(input: {
  serviceId: number;
  fulfillment?: FulfillmentType;
  scheduledAt: string;
  quantity?: number;
  notes?: string;
}) {
  const session = await requireRole(["customer"]);
  if (!session.customer_id) throw new Error("Sign in with a customer account to book.");

  const fulfillment: FulfillmentType =
    input.fulfillment && ["counter", "pickup", "delivery"].includes(input.fulfillment)
      ? input.fulfillment
      : "counter";

  const shops = await queryRows<RowDataPacket>(
    "SELECT shop_id FROM shop WHERE is_active = 1 ORDER BY shop_id LIMIT 1",
  );
  const shopId = Number(shops[0]?.shop_id ?? 0);
  if (!shopId) throw new Error("The laundry shop is not on file.");

  const scheduledAt = normalizeSlot(input.scheduledAt);
  const { capacity } = await assertBookableSlot(shopId, scheduledAt);

  const prices = await queryRows<RowDataPacket>(
    `SELECT ss.unit_price
     FROM shop_service ss
     JOIN service s ON s.service_id = ss.service_id
     WHERE ss.shop_id = ? AND ss.service_id = ? AND ss.is_active = 1 AND s.is_active = 1`,
    [shopId, input.serviceId],
  );
  if (!prices[0] || !(Number(prices[0].unit_price) > 0)) {
    throw new Error("That service is not available right now.");
  }

  const quantity =
    input.quantity == null || input.quantity === 0 ? null : Number(input.quantity);
  if (quantity != null && !(quantity > 0)) {
    throw new Error("Estimated quantity must be greater than zero.");
  }

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("SELECT shop_id FROM shop WHERE shop_id = ? FOR UPDATE", [
      shopId,
    ]);
    const [countRows] = await connection.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS booked
       FROM appointment
       WHERE shop_id = ? AND scheduled_at = ? AND status = 'booked'`,
      [shopId, scheduledAt],
    );
    if (Number(countRows[0]?.booked ?? 0) >= capacity) {
      throw new Error("That time is fully booked. Choose another slot.");
    }
    const [ownRows] = await connection.query<RowDataPacket[]>(
      `SELECT appointment_id FROM appointment
       WHERE customer_id = ? AND scheduled_at = ? AND status = 'booked'`,
      [session.customer_id, scheduledAt],
    );
    if (ownRows[0]) {
      throw new Error("You already have an appointment at that time.");
    }

    const [maxRows] = await connection.query<RowDataPacket[]>(
      "SELECT COALESCE(MAX(appointment_id), 0) AS max_id FROM appointment",
    );
    const appointmentNo = `APT-${1000 + Number(maxRows[0]?.max_id ?? 0) + 1}`;
    const [aptResult] = await connection.query(
      `INSERT INTO appointment (
         appointment_no, shop_id, customer_id, service_id, fulfillment_type, scheduled_at,
         quantity, notes, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'booked')`,
      [
        appointmentNo,
        shopId,
        session.customer_id,
        input.serviceId,
        fulfillment,
        scheduledAt,
        quantity,
        optionalText(input.notes),
      ],
    );
    const aptId = Number((aptResult as { insertId: number }).insertId);
    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId,
      action: "appointment.book",
      tableName: "appointment",
      rowId: aptId,
      detail: `Booked ${appointmentNo} (${fulfillment}) for ${scheduledAt}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error instanceof Error && !("code" in error)) throw error;
    failDuplicate(error, "That appointment number is already in use.");
  } finally {
    connection.release();
  }

  return catalogAfterWrite(session);
}

export async function cancelAppointment(input: {
  appointmentId: number;
}) {
  const session = await requireSession();
  const rows = await queryRows<RowDataPacket>(
    "SELECT appointment_id, customer_id, shop_id, status FROM appointment WHERE appointment_id = ?",
    [input.appointmentId],
  );
  const appointment = rows[0];
  if (!appointment) throw new Error("Appointment not found.");
  if (String(appointment.status) !== "booked") {
    throw new Error("Only a booked appointment can be cancelled.");
  }
  if (session.role === "customer") {
    if (session.customer_id !== Number(appointment.customer_id)) {
      throw new Error("You can cancel only your own appointment.");
    }
  } else {
    assertLocalMode();
    if (!["admin", "manager", "cashier", "attendant"].includes(session.role)) {
      throw new Error("This role cannot cancel appointments.");
    }
    requireShopAccess(session, Number(appointment.shop_id));
  }

  await executeSql(
    "UPDATE appointment SET status = 'cancelled' WHERE appointment_id = ?",
    [input.appointmentId],
  );
  await writeAuditLog(null, {
    userId: session.user_id,
    shopId: Number(appointment.shop_id),
    action: "appointment.cancel",
    tableName: "appointment",
    rowId: input.appointmentId,
    detail: `Cancelled appointment #${input.appointmentId}`,
  });
  return catalogAfterWrite(session);
}

export async function markAppointmentNoShow(input: {
  appointmentId: number;
}) {
  assertLocalMode();
  const session = await requireRole([
    "admin",
    "manager",
    "cashier",
    "attendant",
  ]);
  const rows = await queryRows<RowDataPacket>(
    "SELECT appointment_id, shop_id, status FROM appointment WHERE appointment_id = ?",
    [input.appointmentId],
  );
  const appointment = rows[0];
  if (!appointment) throw new Error("Appointment not found.");
  requireShopAccess(session, Number(appointment.shop_id));
  if (String(appointment.status) !== "booked") {
    throw new Error("Only a booked appointment can be marked as a no-show.");
  }
  await executeSql(
    "UPDATE appointment SET status = 'no_show' WHERE appointment_id = ?",
    [input.appointmentId],
  );
  await writeAuditLog(null, {
    userId: session.user_id,
    shopId: Number(appointment.shop_id),
    action: "appointment.no_show",
    tableName: "appointment",
    rowId: input.appointmentId,
    detail: `Marked appointment #${input.appointmentId} as no-show`,
  });
  return catalogAfterWrite(session);
}

export async function receiveAppointment(input: {
  appointmentId: number;
  quantity: number;
  fulfillment?: FulfillmentType;
}) {
  assertLocalMode();
  const session = await requireRole([
    "admin",
    "manager",
    "cashier",
    "attendant",
  ]);
  if (!session.employee_id) throw new Error("Only staff can receive laundry.");
  if (!(input.quantity > 0)) {
    throw new Error("Quantity must be greater than zero.");
  }

  const rows = await queryRows<RowDataPacket>(
    `SELECT a.appointment_id, a.shop_id, a.customer_id, a.service_id, a.fulfillment_type,
            a.scheduled_at, a.status, c.address AS customer_address
     FROM appointment a
     JOIN customer c ON c.customer_id = a.customer_id
     WHERE a.appointment_id = ?`,
    [input.appointmentId],
  );
  const appointment = rows[0];
  if (!appointment) throw new Error("Appointment not found.");
  requireShopAccess(session, Number(appointment.shop_id));
  if (String(appointment.status) !== "booked") {
    throw new Error("This appointment is no longer waiting for drop-off.");
  }

  const fulfillment: FulfillmentType =
    input.fulfillment && ["counter", "pickup", "delivery"].includes(input.fulfillment)
      ? input.fulfillment
      : ((appointment.fulfillment_type || "counter") as FulfillmentType);

  const shops = await queryRows<RowDataPacket>(
    "SELECT shop_id, shop_code FROM shop WHERE shop_id = ? AND is_active = 1",
    [appointment.shop_id],
  );
  const shop = shops[0];
  if (!shop) throw new Error("Shop not found.");

  const prices = await queryRows<RowDataPacket>(
    `SELECT ss.unit_price, s.pricing_unit, s.turnaround_hours
     FROM shop_service ss
     JOIN service s ON s.service_id = ss.service_id
     WHERE ss.shop_id = ? AND ss.service_id = ? AND ss.is_active = 1 AND s.is_active = 1`,
    [appointment.shop_id, appointment.service_id],
  );
  const priceRow = prices[0];
  if (!priceRow) throw new Error("That service is not offered at this shop.");

  const unitPrice = Number(priceRow.unit_price);
  const quantity = Number(input.quantity);
  const subtotal = Number((unitPrice * quantity).toFixed(2));
  const weightKg = priceRow.pricing_unit === "kg" ? quantity : null;
  const turnaround = Math.max(1, Math.round(Number(priceRow.turnaround_hours ?? 24)));
  const prefix = String(shop.shop_code).split("-")[0] || "ORD";

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [locked] = await connection.query<RowDataPacket[]>(
      "SELECT status FROM appointment WHERE appointment_id = ? FOR UPDATE",
      [input.appointmentId],
    );
    if (String(locked[0]?.status) !== "booked") {
      throw new Error("This appointment is no longer waiting for drop-off.");
    }
    await connection.query("SELECT shop_id FROM shop WHERE shop_id = ? FOR UPDATE", [
      appointment.shop_id,
    ]);
    const [maxRows] = await connection.query<RowDataPacket[]>(
      "SELECT COALESCE(MAX(order_id), 0) AS max_id FROM laundry_order",
    );
    const orderNo = `${prefix}-${1000 + Number(maxRows[0]?.max_id ?? 0) + 1}`;
    const [orderResult] = await connection.query(
      `INSERT INTO laundry_order (
         order_no, shop_id, customer_id, received_by_employee_id,
         fulfillment_type, order_date, due_at, weight_kg,
         subtotal, discount_amount, total_amount, status
       ) VALUES (?, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? HOUR), ?, ?, 0, ?, 'received')`,
      [
        orderNo,
        appointment.shop_id,
        appointment.customer_id,
        session.employee_id,
        fulfillment,
        turnaround,
        weightKg,
        subtotal,
        subtotal,
      ],
    );
    const orderId = Number((orderResult as { insertId: number }).insertId);
    await connection.query(
      `INSERT INTO order_service (
         order_id, service_id, weight_kg, quantity, unit_price, subtotal
       ) VALUES (?, ?, ?, ?, ?, ?)`,
      [orderId, appointment.service_id, weightKg, quantity, unitPrice, subtotal],
    );
    await connection.query(
      `INSERT INTO order_status_log (order_id, employee_id, status, changed_at)
       VALUES (?, ?, 'received', NOW())`,
      [orderId, session.employee_id],
    );
    if (fulfillment !== "counter") {
      await connection.query(
        `INSERT INTO delivery
           (order_id, employee_id, vehicle_id, delivery_type, scheduled_at, completed_at, delivery_status, address)
         VALUES (?, NULL, NULL, ?, ?, NULL, 'scheduled', ?)`,
        [
          orderId,
          fulfillment === "pickup" ? "pickup" : "dropoff",
          appointment.scheduled_at,
          String(appointment.customer_address || "Shop pickup/delivery"),
        ],
      );
    }
    await connection.query(
      `UPDATE appointment
       SET status = 'arrived', order_id = ?, quantity = ?, fulfillment_type = ?
       WHERE appointment_id = ?`,
      [orderId, quantity, fulfillment, input.appointmentId],
    );
    await writeAuditLog(connection, {
      userId: session.user_id,
      shopId: Number(appointment.shop_id),
      action: "order.create",
      tableName: "laundry_order",
      rowId: orderId,
      detail: `Created ${fulfillment} order ${orderNo} from appointment #${input.appointmentId}`,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error instanceof Error && !("code" in error)) throw error;
    failDuplicate(error, "That order number is already in use.");
  } finally {
    connection.release();
  }

  return catalogAfterWrite(session);
}
