-- FreshFold sample data for phpMyAdmin and local query practice.
-- One laundry shop: FreshFolds Banaybanay.
-- Keeps the existing admin and manager logins.
--
-- Import in phpMyAdmin:
--   1. Start MySQL in XAMPP
--   2. Open http://localhost/phpmyadmin
--   3. Select laundry_shop
--   4. Import -> choose this file -> Go
--
-- Sample staff password: FreshFold1
-- Sample customer password: Customer1
-- Existing logins fresh@fold and lupon@freshfolds keep their current passwords.

USE laundry_shop;

SET NAMES utf8mb4;

UPDATE shop
SET shop_code = 'BNB-0001',
    shop_name = 'FreshFolds Banaybanay',
    address = 'Poblacion, Banaybanay Davao Oriental'
WHERE shop_id = 1;

UPDATE employee SET name = 'Banaybanay Manager' WHERE employee_id = 2;
UPDATE employee SET name = 'Banaybanay Cashier' WHERE employee_id = 7;
UPDATE employee SET name = 'Banaybanay Attendant' WHERE employee_id = 12;
UPDATE employee SET name = 'Banaybanay Driver' WHERE employee_id = 17;

INSERT INTO employee (employee_id, name, position, phone, is_active) VALUES
  (7, 'Banaybanay Cashier', 'cashier', '09172000007', 1),
  (12, 'Banaybanay Attendant', 'attendant', '09172000012', 1),
  (17, 'Banaybanay Driver', 'driver', '09172000017', 1);

INSERT INTO employee_shop (employee_id, shop_id, is_primary) VALUES
  (1, 1, 1),
  (2, 1, 1),
  (7, 1, 1),
  (12, 1, 1),
  (17, 1, 1);

INSERT INTO user_account (user_id, role_id, employee_id, customer_id, username, password_hash, is_active) VALUES
  (7, 3, 7, NULL, 'cashier.banaybanay', 'scrypt$0f88c5303bac229af7bd1a94ccd230a0$3a50933f6749b65192eac40f92cbaa001963256fc46c03a33b22818bb5d2efef7b8578410a6145844873616c54f86b9e10394e22b41be138c998e708646c4067', 1),
  (12, 4, 12, NULL, 'attendant.banaybanay', 'scrypt$0f88c5303bac229af7bd1a94ccd230a0$3a50933f6749b65192eac40f92cbaa001963256fc46c03a33b22818bb5d2efef7b8578410a6145844873616c54f86b9e10394e22b41be138c998e708646c4067', 1),
  (17, 5, 17, NULL, 'driver.banaybanay', 'scrypt$0f88c5303bac229af7bd1a94ccd230a0$3a50933f6749b65192eac40f92cbaa001963256fc46c03a33b22818bb5d2efef7b8578410a6145844873616c54f86b9e10394e22b41be138c998e708646c4067', 1);

INSERT INTO customer (customer_id, name, phone, email, address, notes, is_active) VALUES
  (1, 'Ana Villanueva', '09171001001', 'ana@example.com', 'Poblacion, Banaybanay', NULL, 1),
  (2, 'Ben Walkin', '09171001002', NULL, 'Counter pickup, Banaybanay', 'Walk-in, no login', 1),
  (3, 'Carla Mendoza', '09171001003', 'carla@example.com', 'Poblacion, Banaybanay', NULL, 1),
  (7, 'Gina Lopez', '09171001007', 'gina@example.com', 'Poblacion, Banaybanay', NULL, 1);

INSERT INTO user_account (user_id, role_id, employee_id, customer_id, username, password_hash, is_active) VALUES
  (22, 6, NULL, 1, 'ana.customer', 'scrypt$51119b3e36e8ac2c318a3b77d38af32a$35c9f63360802542b74d24166794ab0a4a3ab9828e3dff048723e608e809ec833aef1bd51aa760ae83984af3bf0070589a3aa69405a852003a8ab6b1e475cf3a', 1),
  (23, 6, NULL, 3, 'carla.customer', 'scrypt$51119b3e36e8ac2c318a3b77d38af32a$35c9f63360802542b74d24166794ab0a4a3ab9828e3dff048723e608e809ec833aef1bd51aa760ae83984af3bf0070589a3aa69405a852003a8ab6b1e475cf3a', 1),
  (25, 6, NULL, 7, 'gina.customer', 'scrypt$51119b3e36e8ac2c318a3b77d38af32a$35c9f63360802542b74d24166794ab0a4a3ab9828e3dff048723e608e809ec833aef1bd51aa760ae83984af3bf0070589a3aa69405a852003a8ab6b1e475cf3a', 1);

INSERT INTO service (service_id, service_name, pricing_unit, turnaround_hours, is_active) VALUES
  (1, 'Wash and fold', 'kg', 24, 1),
  (2, 'Dry clean', 'piece', 48, 1),
  (3, 'Ironing', 'piece', 12, 1),
  (4, 'Pickup and delivery', 'load', 24, 1),
  (5, 'Wash only', 'kg', 12, 1),
  (6, 'Dry only', 'kg', 8, 1),
  (7, 'Fold only', 'kg', 6, 1),
  (8, 'Stain treatment', 'piece', 24, 1),
  (9, 'Blanket wash', 'piece', 36, 1),
  (10, 'Comforter wash', 'piece', 48, 1),
  (11, 'Curtain wash', 'piece', 48, 1),
  (12, 'Shoe cleaning', 'piece', 36, 1),
  (13, 'Bag cleaning', 'piece', 36, 1),
  (14, 'Uniform press', 'piece', 12, 1),
  (15, 'Bedsheet set', 'piece', 24, 1),
  (16, 'Towel wash', 'kg', 24, 1),
  (17, 'Delicate wash', 'kg', 36, 1),
  (18, 'Express wash', 'kg', 8, 1),
  (19, 'Steam press', 'piece', 12, 1),
  (20, 'Alteration hem', 'piece', 48, 1);

INSERT INTO shop_service (shop_id, service_id, unit_price, is_active) VALUES
  (1, 1, 40.00, 1), (1, 2, 125.00, 1), (1, 3, 25.00, 1), (1, 4, 80.00, 1), (1, 5, 30.00, 1),
  (1, 6, 25.00, 1), (1, 7, 15.00, 1), (1, 8, 50.00, 1), (1, 9, 180.00, 1), (1, 10, 220.00, 1),
  (1, 11, 160.00, 1), (1, 12, 90.00, 1), (1, 13, 110.00, 1), (1, 14, 30.00, 1), (1, 15, 70.00, 1),
  (1, 16, 35.00, 1), (1, 17, 55.00, 1), (1, 18, 60.00, 1), (1, 19, 35.00, 1), (1, 20, 80.00, 1);

INSERT INTO garment_type (garment_type_id, type_name, surcharge) VALUES
  (1, 'Shirt', 0.00),
  (2, 'Gown', 80.00),
  (3, 'Uniform', 20.00);

INSERT INTO laundry_order (
  order_id, order_no, shop_id, customer_id, received_by_employee_id,
  discount_approved_by_employee_id, fulfillment_type, order_date, due_at,
  weight_kg, subtotal, discount_amount, total_amount, status
) VALUES
  (1, 'SMP-1001', 1, 1, 7, NULL, 'counter', '2026-12-18 09:10:00', '2026-12-19 09:10:00', 5.00, 200.00, 0.00, 200.00, 'completed'),
  (2, 'SMP-1002', 1, 3, 7, NULL, 'counter', '2026-12-18 09:20:00', '2026-12-20 09:20:00', NULL, 250.00, 0.00, 250.00, 'completed'),
  (6, 'SMP-1006', 1, 1, 7, NULL, 'counter', '2026-12-20 08:40:00', '2026-12-21 08:40:00', 3.00, 120.00, 0.00, 120.00, 'washing'),
  (9, 'SMP-1009', 1, 2, 7, NULL, 'counter', '2026-12-21 08:10:00', '2026-12-22 08:10:00', 3.00, 120.00, 0.00, 120.00, 'received'),
  (13, 'SMP-1013', 1, 1, 7, NULL, 'counter', '2026-12-21 09:15:00', '2026-12-22 09:15:00', 6.00, 240.00, 0.00, 240.00, 'washing'),
  (18, 'SMP-1018', 1, 3, 7, NULL, 'counter', '2026-12-20 16:00:00', '2026-12-21 16:00:00', 4.00, 160.00, 0.00, 160.00, 'ready');

INSERT INTO order_service (order_service_id, order_id, service_id, weight_kg, quantity, unit_price, subtotal) VALUES
  (1, 1, 1, 5.00, 5.00, 40.00, 200.00),
  (2, 2, 2, NULL, 2.00, 125.00, 250.00),
  (6, 6, 1, 3.00, 3.00, 40.00, 120.00),
  (9, 9, 1, 3.00, 3.00, 40.00, 120.00),
  (13, 13, 1, 6.00, 6.00, 40.00, 240.00),
  (18, 18, 1, 4.00, 4.00, 40.00, 160.00);

INSERT INTO order_status_log (order_id, employee_id, status, changed_at) VALUES
  (1, 7, 'received', '2026-12-18 09:10:00'), (1, 12, 'washing', '2026-12-18 10:00:00'), (1, 12, 'ready', '2026-12-19 08:00:00'), (1, 7, 'completed', '2026-12-19 16:00:00'),
  (2, 7, 'received', '2026-12-18 09:20:00'), (2, 12, 'ready', '2026-12-19 16:00:00'), (2, 7, 'completed', '2026-12-20 10:00:00'),
  (6, 7, 'received', '2026-12-20 08:40:00'), (6, 12, 'washing', '2026-12-20 09:10:00'),
  (9, 7, 'received', '2026-12-21 08:10:00'),
  (13, 7, 'received', '2026-12-21 09:15:00'), (13, 12, 'washing', '2026-12-21 09:30:00'),
  (18, 7, 'received', '2026-12-20 16:00:00'), (18, 12, 'ready', '2026-12-21 11:00:00');

INSERT INTO garment_tag (order_id, order_service_id, garment_type_id, barcode, quantity, surcharge) VALUES
  (2, 2, 2, 'TAG-SMP-1002-1', 2, 0.00);

INSERT INTO machine (machine_id, shop_id, machine_type, capacity_kg, status) VALUES
  (1, 1, 'washer', 12.00, 'in_use'),
  (2, 1, 'dryer', 12.00, 'available');

INSERT INTO order_machine (order_id, machine_id, employee_id, started_at, ended_at) VALUES
  (6, 1, 12, '2026-12-20 09:10:00', NULL),
  (13, 1, 12, '2026-12-21 09:30:00', NULL);

INSERT INTO machine_maintenance (machine_id, employee_id, service_date, issue, cost) VALUES
  (2, 12, '2026-12-17', 'Dryer belt replaced', 850.00);

INSERT INTO vehicle (vehicle_id, shop_id, plate_number, vehicle_type, status) VALUES
  (1, 1, 'DAV-1101', 'motorcycle', 'available');

INSERT INTO delivery (order_id, employee_id, vehicle_id, delivery_type, scheduled_at, completed_at, delivery_status, address) VALUES
  (18, 17, 1, 'dropoff', '2026-12-21 13:00:00', NULL, 'assigned', 'Poblacion, Banaybanay');

INSERT INTO cashier_shift (shift_id, shop_id, employee_id, opened_at, closed_at, opening_cash, counted_cash, status) VALUES
  (1, 1, 7, '2026-12-18 08:00:00', '2026-12-18 18:00:00', 2000.00, 2450.00, 'closed'),
  (5, 1, 7, '2026-12-20 08:00:00', NULL, 2000.00, NULL, 'open');

INSERT INTO payment (
  payment_id, receipt_no, shop_id, customer_id, shift_id, received_by_employee_id,
  payment_date, amount_paid, payment_method, reference_no, status
) VALUES
  (1, 'RCP-SMP-1001', 1, 1, 1, 7, '2026-12-18 09:25:00', 200.00, 'cash', NULL, 'posted'),
  (2, 'RCP-SMP-1002', 1, 3, 1, 7, '2026-12-18 09:30:00', 250.00, 'ewallet', 'GCASH-1002', 'posted'),
  (6, 'RCP-SMP-1006', 1, 1, 5, 7, '2026-12-20 08:45:00', 120.00, 'cash', NULL, 'posted'),
  (9, 'RCP-SMP-1018', 1, 3, 5, 7, '2026-12-20 16:10:00', 160.00, 'ewallet', 'MAYA-1018', 'posted');

INSERT INTO payment_allocation (payment_id, order_id, amount_applied) VALUES
  (1, 1, 200.00),
  (2, 2, 250.00),
  (6, 6, 120.00),
  (9, 18, 160.00);

INSERT INTO refund (
  payment_id, order_id, shift_id, processed_by_employee_id,
  refund_date, refund_amount, reason, status
) VALUES
  (2, 2, 1, 2, '2026-12-19 17:00:00', 50.00, 'One gown returned before cleaning', 'posted');

INSERT INTO complaint (
  shop_id, customer_id, order_id, handled_by_employee_id,
  description, claim_amount, status, created_at, resolved_at
) VALUES
  (1, 3, 2, 2, 'Gown came back with a loose button', 50.00, 'resolved', '2026-12-19 16:30:00', '2026-12-19 17:00:00');

INSERT INTO supplier (supplier_id, name, phone, email, address) VALUES
  (1, 'CleanSupply Co', '09178881000', 'orders@cleansupply.example', 'Davao City');

INSERT INTO inventory_item (item_id, sku, item_name, category, unit, is_active) VALUES
  (1, 'DET-5L', 'Laundry detergent', 'chemical', 'liter', 1),
  (2, 'BAG-LRG', 'Large laundry bag', 'packaging', 'piece', 1),
  (3, 'SOF-1L', 'Fabric softener', 'chemical', 'liter', 1);

INSERT INTO shop_stock (shop_id, item_id, qty_on_hand, reorder_level, unit_cost) VALUES
  (1, 1, 0.000, 5.000, 80.00), (1, 2, 0.000, 20.000, 6.00), (1, 3, 0.000, 4.000, 70.00);

INSERT INTO stock_receipt (receipt_id, shop_id, supplier_id, received_by_employee_id, received_at, invoice_no, total_cost) VALUES
  (1, 1, 1, 2, '2026-12-17 14:00:00', 'INV-7781', 1600.00);

INSERT INTO stock_receipt_line (receipt_line_id, receipt_id, item_id, quantity, unit_cost, line_total) VALUES
  (1, 1, 1, 20.000, 80.00, 1600.00);

INSERT INTO service_supply (service_id, item_id, qty_per_unit) VALUES
  (1, 1, 0.100),
  (1, 3, 0.050);

INSERT INTO stock_movement (
  shop_id, item_id, order_id, order_service_id, receipt_line_id, transfer_line_id,
  employee_id, approved_by_employee_id, movement_type, quantity, moved_at, notes
) VALUES
  (1, 1, NULL, NULL, 1, NULL, 2, NULL, 'receipt', 20.000, '2026-12-17 14:05:00', 'Supplier receipt INV-7781'),
  (1, 1, 1, 1, NULL, NULL, 12, NULL, 'consume', 0.500, '2026-12-18 10:40:00', 'Wash for SMP-1001'),
  (1, 1, 6, 6, NULL, NULL, 12, NULL, 'consume', 0.300, '2026-12-20 09:15:00', 'Wash for SMP-1006');

INSERT INTO audit_log (user_id, shop_id, action, table_name, row_id, detail) VALUES
  (7, 1, 'payment.collect', 'payment', 1, 'Receipt RCP-SMP-1001 allocated to SMP-1001');

-- Sample drop-off appointments (requires sql/appointments.sql to be imported first).
INSERT INTO appointment (
  appointment_no, shop_id, customer_id, service_id, scheduled_at,
  quantity, notes, status, order_id
) VALUES
  ('APT-1001', 1, 1, 1, '2026-12-18 09:00:00', 5.00, 'Morning drop-off for wash and fold', 'arrived', 1),
  ('APT-1002', 1, 1, 2, '2026-12-26 10:00:00', 2.00, 'Two jackets for dry cleaning', 'booked', NULL),
  ('APT-1003', 1, 7, 1, '2026-12-26 10:00:00', 4.00, 'Weekly family laundry', 'booked', NULL);
