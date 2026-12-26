-- FreshFold phpMyAdmin Query Test Suite
-- Open http://localhost/phpmyadmin -> select laundry_shop -> SQL tab -> paste one section -> Go.

USE laundry_shop;

-- =====================================================================
-- SECTION A: CUSTOMER PORTAL QUERIES
-- =====================================================================

-- A1. Available services and current shop prices (public landing page)
SELECT
  s.service_id,
  s.service_name,
  s.pricing_unit,
  s.turnaround_hours,
  ss.unit_price
FROM service s
JOIN shop_service ss ON ss.service_id = s.service_id
JOIN shop sh ON sh.shop_id = ss.shop_id
WHERE sh.is_active = 1
  AND s.is_active = 1
  AND ss.is_active = 1
  AND ss.unit_price > 0
ORDER BY s.service_name;

-- A2. Customer login order history (view: v_customer_orders)
SELECT username, order_no, shop_code, order_date, total_amount, status
FROM v_customer_orders
WHERE username = 'ana.customer'
ORDER BY order_date DESC, order_no;

-- A3. Drop-off appointments with linked ticket status
SELECT
  a.appointment_no,
  c.name AS customer,
  s.service_name,
  a.scheduled_at,
  a.quantity,
  a.status AS appointment_status,
  o.order_no,
  o.status AS order_status
FROM appointment a
JOIN customer c ON c.customer_id = a.customer_id
JOIN service s ON s.service_id = a.service_id
LEFT JOIN laundry_order o ON o.order_id = a.order_id
ORDER BY a.scheduled_at DESC, a.appointment_id DESC;

-- A4. Booked slot counts vs. shop slot capacity
SELECT
  sh.shop_name,
  a.scheduled_at,
  COUNT(*) AS booked_count,
  sh.slot_capacity,
  GREATEST(0, sh.slot_capacity - COUNT(*)) AS remaining_slots
FROM appointment a
JOIN shop sh ON sh.shop_id = a.shop_id
WHERE a.status = 'booked'
GROUP BY sh.shop_name, a.scheduled_at, sh.slot_capacity
ORDER BY a.scheduled_at;

-- =====================================================================
-- SECTION B: ORDER BALANCES & PROCESSING WORKFLOW
-- =====================================================================

-- B1. Order balances: paid, refunded, and balance due (view: v_order_balance)
SELECT order_no, total_amount, amount_paid, amount_refunded, balance_due
FROM v_order_balance
ORDER BY order_no;

-- B2. Unpaid and partial tickets still open
SELECT
  o.order_no,
  c.name AS customer,
  o.status AS order_status,
  b.total_amount,
  b.amount_paid,
  b.balance_due,
  CASE
    WHEN b.balance_due <= 0 THEN 'paid'
    WHEN b.amount_paid > 0 THEN 'partial'
    ELSE 'unpaid'
  END AS payment_status
FROM v_order_balance b
JOIN laundry_order o ON o.order_id = b.order_id
JOIN customer c ON c.customer_id = o.customer_id
WHERE b.balance_due > 0
  AND o.status <> 'cancelled'
ORDER BY o.order_date;

-- B3. Active shop work queue
SELECT o.order_no, c.name AS customer, o.status, o.due_at
FROM laundry_order o
JOIN customer c ON c.customer_id = o.customer_id
WHERE o.status IN ('received', 'washing', 'drying', 'folding', 'ready', 'out_for_delivery')
ORDER BY o.status, o.due_at;

-- B4. Completed and fully paid tickets
SELECT o.order_no, o.total_amount, b.amount_paid, b.amount_refunded
FROM laundry_order o
JOIN v_order_balance b ON b.order_id = o.order_id
WHERE o.status = 'completed'
  AND b.balance_due = 0
ORDER BY o.order_no;

-- B5. Order status transition log (audit trail per ticket)
SELECT
  o.order_no,
  osl.status,
  e.name AS updated_by,
  osl.changed_at
FROM order_status_log osl
JOIN laundry_order o ON o.order_id = osl.order_id
JOIN employee e ON e.employee_id = osl.employee_id
ORDER BY o.order_no, osl.changed_at;

-- B6. Driver delivery assignments with order and vehicle details
SELECT
  d.delivery_id,
  o.order_no,
  o.status AS order_status,
  d.delivery_type,
  d.delivery_status,
  e.name AS driver,
  v.plate_number,
  d.address,
  d.scheduled_at,
  d.completed_at
FROM delivery d
JOIN laundry_order o ON o.order_id = d.order_id
LEFT JOIN employee e ON e.employee_id = d.employee_id
LEFT JOIN vehicle v ON v.vehicle_id = d.vehicle_id
ORDER BY d.scheduled_at DESC;

-- =====================================================================
-- SECTION C: MULTI-ROLE ACCOUNTS & PERMISSIONS
-- =====================================================================

-- C1. All user accounts mapped to role and person (staff or customer)
SELECT
  ua.username,
  r.role_name,
  COALESCE(e.name, c.name) AS full_name,
  CASE
    WHEN ua.employee_id IS NOT NULL THEN 'staff'
    ELSE 'customer'
  END AS account_type,
  ua.is_active,
  ua.last_login
FROM user_account ua
JOIN role r ON r.role_id = ua.role_id
LEFT JOIN employee e ON e.employee_id = ua.employee_id
LEFT JOIN customer c ON c.customer_id = ua.customer_id
ORDER BY account_type DESC, r.role_name, ua.username;

-- C2. Effective permissions for a specific staff login (view: v_role_permission)
SELECT username, role_name, permission_code
FROM v_role_permission
WHERE username = 'cashier.banaybanay'
ORDER BY permission_code;

-- C2b. Full role-permission summary across all 6 roles
SELECT
  r.role_name,
  COUNT(rp.permission_id) AS permission_count,
  GROUP_CONCAT(p.permission_code ORDER BY p.permission_code SEPARATOR ', ') AS permissions
FROM role r
LEFT JOIN role_permission rp ON rp.role_id = r.role_id
LEFT JOIN permission p ON p.permission_id = rp.permission_id
GROUP BY r.role_id, r.role_name
ORDER BY r.role_id;

-- C3. Staff directory and assigned shop
SELECT e.name, e.position, s.shop_code, u.username
FROM employee e
LEFT JOIN employee_shop es ON es.employee_id = e.employee_id
LEFT JOIN shop s ON s.shop_id = es.shop_id
LEFT JOIN user_account u ON u.employee_id = e.employee_id
ORDER BY e.position, e.name;

-- C4. Audit log entries
SELECT
  al.changed_at,
  ua.username,
  al.action,
  al.table_name,
  al.row_id,
  al.detail
FROM audit_log al
JOIN user_account ua ON ua.user_id = al.user_id
ORDER BY al.changed_at DESC;

-- =====================================================================
-- SECTION D: PAYMENTS, ALLOCATIONS, REFUNDS & CASHIER SHIFTS
-- =====================================================================

-- D1. Posted collections grouped by payment method
SELECT
  payment_method,
  COUNT(*) AS receipt_count,
  SUM(amount_paid) AS total_collected
FROM payment
WHERE status = 'posted'
GROUP BY payment_method
ORDER BY total_collected DESC;

-- D2. Payment-to-order allocation breakdown
SELECT
  p.receipt_no,
  p.payment_method,
  p.amount_paid AS receipt_total,
  o.order_no,
  pa.amount_applied,
  p.payment_date
FROM payment_allocation pa
JOIN payment p ON p.payment_id = pa.payment_id
JOIN laundry_order o ON o.order_id = pa.order_id
ORDER BY p.payment_date DESC, p.receipt_no;

-- D3. Posted refunds linked to payments and orders
SELECT
  r.refund_id,
  p.receipt_no,
  o.order_no,
  r.refund_amount,
  r.reason,
  r.status,
  r.refund_date
FROM refund r
JOIN payment p ON p.payment_id = r.payment_id
LEFT JOIN laundry_order o ON o.order_id = r.order_id
ORDER BY r.refund_date DESC;

-- D4. Cashier shift summary
SELECT
  cs.shift_id,
  e.name AS cashier,
  cs.opened_at,
  cs.closed_at,
  cs.opening_cash,
  cs.counted_cash,
  cs.status
FROM cashier_shift cs
JOIN employee e ON e.employee_id = cs.employee_id
ORDER BY cs.opened_at DESC;

-- =====================================================================
-- SECTION E: INVENTORY, STOCK MOVEMENTS & SERVICE RECIPES
-- =====================================================================

-- E1. Current stock levels with low-stock alert flag
SELECT
  i.sku,
  i.item_name,
  i.category,
  ss.qty_on_hand,
  ss.reorder_level,
  i.unit,
  CASE
    WHEN ss.qty_on_hand <= ss.reorder_level THEN 'LOW STOCK'
    ELSE 'OK'
  END AS stock_status
FROM shop_stock ss
JOIN inventory_item i ON i.item_id = ss.item_id
ORDER BY (ss.qty_on_hand <= ss.reorder_level) DESC, i.item_name;

-- E2. Stock movement ledger (trigger trg_stock_movement_ins maintains shop_stock)
SELECT
  sm.moved_at,
  i.sku,
  sm.movement_type,
  sm.quantity,
  o.order_no,
  e.name AS recorded_by,
  sm.notes
FROM stock_movement sm
JOIN inventory_item i ON i.item_id = sm.item_id
JOIN employee e ON e.employee_id = sm.employee_id
LEFT JOIN laundry_order o ON o.order_id = sm.order_id
ORDER BY sm.moved_at DESC, sm.movement_id DESC;

-- E3. Supply consumption recipe per service
SELECT
  s.service_name,
  i.sku,
  i.item_name,
  sp.qty_per_unit,
  i.unit
FROM service_supply sp
JOIN service s ON s.service_id = sp.service_id
JOIN inventory_item i ON i.item_id = sp.item_id
ORDER BY s.service_name, i.sku;
