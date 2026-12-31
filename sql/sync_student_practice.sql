-- Idempotent repair & alignment script for an existing live laundry_shop database.
-- Aligns role_permission with the app, backfills missing order_status_log rows,
-- and ensures student phpMyAdmin queries (A4 booked slots, B6 delivery, C2 permissions) return data.

USE laundry_shop;
SET NAMES utf8mb4;

-- 0. Ensure appointment table has fulfillment_type for customer pickup/delivery bookings
ALTER TABLE appointment
  ADD COLUMN IF NOT EXISTS fulfillment_type ENUM('counter', 'pickup', 'delivery') NOT NULL DEFAULT 'counter' AFTER service_id;

-- 1. Align role_permission with app RBAC
INSERT IGNORE INTO role_permission (role_id, permission_id) VALUES
  (2, 17), -- manager: user.manage
  (3, 5),  -- cashier: order.update_status
  (4, 4),  -- attendant: order.create
  (4, 14); -- attendant: inventory.adjust

-- 2. Backfill any laundry_order missing an initial order_status_log entry
INSERT INTO order_status_log (order_id, employee_id, status, changed_at)
SELECT o.order_id, o.received_by_employee_id, o.status, o.order_date
FROM laundry_order o
LEFT JOIN order_status_log l ON l.order_id = o.order_id
WHERE l.log_id IS NULL;

-- 3. Ensure at least one delivery record exists for driver/delivery SQL practice
INSERT INTO delivery (order_id, employee_id, vehicle_id, delivery_type, scheduled_at, completed_at, delivery_status, address)
SELECT
  o.order_id,
  (SELECT e.employee_id FROM employee e WHERE e.position = 'driver' AND e.is_active = 1 ORDER BY e.employee_id LIMIT 1),
  (SELECT v.vehicle_id FROM vehicle v WHERE v.shop_id = o.shop_id ORDER BY v.vehicle_id LIMIT 1),
  'dropoff',
  NOW(),
  NULL,
  'assigned',
  COALESCE(c.address, 'Poblacion, Banaybanay')
FROM laundry_order o
JOIN customer c ON c.customer_id = o.customer_id
WHERE o.status IN ('ready', 'out_for_delivery')
  AND NOT EXISTS (SELECT 1 FROM delivery LIMIT 1)
ORDER BY o.order_id DESC
LIMIT 1;

-- 4. Ensure at least two upcoming booked appointments exist for slot-capacity query A4
INSERT IGNORE INTO appointment (
  appointment_no, shop_id, customer_id, service_id, scheduled_at,
  quantity, notes, status, order_id
)
SELECT
  'APT-DEMO-1',
  (SELECT shop_id FROM shop WHERE is_active = 1 ORDER BY shop_id LIMIT 1),
  (SELECT customer_id FROM customer WHERE is_active = 1 ORDER BY customer_id LIMIT 1),
  (SELECT service_id FROM service WHERE is_active = 1 ORDER BY service_id LIMIT 1),
  CONCAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), ' 09:00:00'),
  4.00,
  'Scheduled morning drop-off for student query test',
  'booked',
  NULL
WHERE NOT EXISTS (SELECT 1 FROM appointment WHERE status = 'booked');

INSERT IGNORE INTO appointment (
  appointment_no, shop_id, customer_id, service_id, scheduled_at,
  quantity, notes, status, order_id
)
SELECT
  'APT-DEMO-2',
  (SELECT shop_id FROM shop WHERE is_active = 1 ORDER BY shop_id LIMIT 1),
  (SELECT customer_id FROM customer WHERE is_active = 1 ORDER BY customer_id DESC LIMIT 1),
  (SELECT service_id FROM service WHERE is_active = 1 ORDER BY service_id LIMIT 1),
  CONCAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), ' 09:00:00'),
  3.00,
  'Second booking in the same slot to test remaining capacity',
  'booked',
  NULL
WHERE (SELECT COUNT(*) FROM appointment WHERE status = 'booked') < 2;
