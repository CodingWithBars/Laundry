-- Laundry shop centralized MySQL schema
-- Multi-shop, payment allocation across orders, role-aware access, inventory.
-- Target: MySQL 8.0.16+ or MariaDB 10.11, InnoDB, utf8mb4.
-- MariaDB cannot put a CHECK on a foreign-key column, so the login identity,
-- transfer-shop, and stock-approval rules are enforced with triggers.
--
-- Load:
--   mysql -h 127.0.0.1 -P 3306 -u root < laundry_schema.sql
--
-- This script creates database laundry_shop only.
-- If laundry_shop already exists, it drops and recreates the tables in that database.
-- It does not drop laundry_shop itself, and it does not drop any other database.

CREATE DATABASE IF NOT EXISTS laundry_shop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE laundry_shop;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS stock_movement;
DROP TABLE IF EXISTS stock_transfer_line;
DROP TABLE IF EXISTS stock_transfer;
DROP TABLE IF EXISTS service_supply;
DROP TABLE IF EXISTS stock_receipt_line;
DROP TABLE IF EXISTS stock_receipt;
DROP TABLE IF EXISTS shop_stock;
DROP TABLE IF EXISTS inventory_item;
DROP TABLE IF EXISTS supplier;
DROP TABLE IF EXISTS refund;
DROP TABLE IF EXISTS payment_allocation;
DROP TABLE IF EXISTS payment;
DROP TABLE IF EXISTS cashier_shift;
DROP TABLE IF EXISTS complaint;
DROP TABLE IF EXISTS delivery;
DROP TABLE IF EXISTS vehicle;
DROP TABLE IF EXISTS machine_maintenance;
DROP TABLE IF EXISTS order_machine;
DROP TABLE IF EXISTS machine;
DROP TABLE IF EXISTS garment_tag;
DROP TABLE IF EXISTS garment_type;
DROP TABLE IF EXISTS order_status_log;
DROP TABLE IF EXISTS order_service;
DROP TABLE IF EXISTS laundry_order;
DROP TABLE IF EXISTS shop_service;
DROP TABLE IF EXISTS service;
DROP TABLE IF EXISTS user_account;
DROP TABLE IF EXISTS employee_shop;
DROP TABLE IF EXISTS employee;
DROP TABLE IF EXISTS customer;
DROP TABLE IF EXISTS role_permission;
DROP TABLE IF EXISTS permission;
DROP TABLE IF EXISTS role;
DROP TABLE IF EXISTS shop;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE shop (
  shop_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  shop_code VARCHAR(20) NOT NULL,
  shop_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  address VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (shop_id),
  UNIQUE KEY uk_shop_code (shop_code),
  CONSTRAINT chk_shop_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE role (
  role_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_name VARCHAR(40) NOT NULL,
  description VARCHAR(255) NULL,
  PRIMARY KEY (role_id),
  UNIQUE KEY uk_role_name (role_name),
  CONSTRAINT chk_role_name CHECK (role_name IN ('admin', 'manager', 'cashier', 'attendant', 'driver', 'customer'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE permission (
  permission_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  permission_code VARCHAR(60) NOT NULL,
  description VARCHAR(255) NULL,
  PRIMARY KEY (permission_id),
  UNIQUE KEY uk_permission_code (permission_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE role_permission (
  role_id INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  KEY idx_role_permission_permission (permission_id),
  CONSTRAINT fk_role_permission_role FOREIGN KEY (role_id) REFERENCES role (role_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_role_permission_permission FOREIGN KEY (permission_id) REFERENCES permission (permission_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE employee (
  employee_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  position VARCHAR(60) NOT NULL,
  phone VARCHAR(30) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (employee_id),
  CONSTRAINT chk_employee_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE employee_shop (
  employee_id INT UNSIGNED NOT NULL,
  shop_id INT UNSIGNED NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (employee_id, shop_id),
  KEY idx_employee_shop_shop (shop_id),
  CONSTRAINT fk_employee_shop_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_employee_shop_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_employee_shop_primary CHECK (is_primary IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE customer (
  customer_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(120) NULL,
  address VARCHAR(255) NULL,
  notes VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (customer_id),
  UNIQUE KEY uk_customer_phone (phone),
  CONSTRAINT chk_customer_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_account (
  user_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NULL,
  customer_id INT UNSIGNED NULL,
  username VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login DATETIME NULL,
  PRIMARY KEY (user_id),
  UNIQUE KEY uk_user_username (username),
  UNIQUE KEY uk_user_employee (employee_id),
  UNIQUE KEY uk_user_customer (customer_id),
  KEY idx_user_role (role_id),
  CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES role (role_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_user_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_user_customer FOREIGN KEY (customer_id) REFERENCES customer (customer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_user_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_log (
  audit_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  shop_id INT UNSIGNED NULL,
  action VARCHAR(40) NOT NULL,
  table_name VARCHAR(60) NOT NULL,
  row_id INT UNSIGNED NULL,
  detail VARCHAR(500) NULL,
  changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (audit_id),
  KEY idx_audit_user_time (user_id, changed_at),
  KEY idx_audit_shop_time (shop_id, changed_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES user_account (user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_audit_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE service (
  service_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_name VARCHAR(80) NOT NULL,
  pricing_unit ENUM('kg', 'piece', 'load') NOT NULL,
  turnaround_hours INT UNSIGNED NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (service_id),
  UNIQUE KEY uk_service_name (service_name),
  CONSTRAINT chk_service_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE shop_service (
  shop_id INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (shop_id, service_id),
  KEY idx_shop_service_service (service_id),
  CONSTRAINT fk_shop_service_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_shop_service_service FOREIGN KEY (service_id) REFERENCES service (service_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_shop_service_price CHECK (unit_price >= 0),
  CONSTRAINT chk_shop_service_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE laundry_order (
  order_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_no VARCHAR(30) NOT NULL,
  shop_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  received_by_employee_id INT UNSIGNED NOT NULL,
  discount_approved_by_employee_id INT UNSIGNED NULL,
  fulfillment_type ENUM('counter', 'pickup', 'delivery') NOT NULL,
  order_date DATETIME NOT NULL,
  due_at DATETIME NULL,
  weight_kg DECIMAL(10,2) NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12,2) NOT NULL,
  status ENUM('received', 'washing', 'drying', 'folding', 'ready', 'out_for_delivery', 'completed', 'cancelled') NOT NULL,
  PRIMARY KEY (order_id),
  UNIQUE KEY uk_order_shop_no (shop_id, order_no),
  KEY idx_order_customer (customer_id),
  KEY idx_order_shop_status_date (shop_id, status, order_date),
  KEY idx_order_received_by (received_by_employee_id),
  CONSTRAINT fk_order_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_customer FOREIGN KEY (customer_id) REFERENCES customer (customer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_received_by FOREIGN KEY (received_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_discount_by FOREIGN KEY (discount_approved_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_order_money CHECK (subtotal >= 0 AND discount_amount >= 0 AND total_amount >= 0),
  CONSTRAINT chk_order_weight CHECK (weight_kg IS NULL OR weight_kg >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_service (
  order_service_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  weight_kg DECIMAL(10,2) NULL,
  quantity DECIMAL(10,2) NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (order_service_id),
  KEY idx_order_service_order (order_id),
  KEY idx_order_service_service (service_id),
  CONSTRAINT fk_order_service_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_service_service FOREIGN KEY (service_id) REFERENCES service (service_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_order_service_qty CHECK (quantity > 0 AND unit_price >= 0 AND subtotal >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_status_log (
  log_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NOT NULL,
  status ENUM('received', 'washing', 'drying', 'folding', 'ready', 'out_for_delivery', 'completed', 'cancelled') NOT NULL,
  changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  KEY idx_status_log_order_time (order_id, changed_at),
  CONSTRAINT fk_status_log_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_status_log_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE garment_type (
  garment_type_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  type_name VARCHAR(60) NOT NULL,
  surcharge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (garment_type_id),
  UNIQUE KEY uk_garment_type_name (type_name),
  CONSTRAINT chk_garment_surcharge CHECK (surcharge >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE garment_tag (
  tag_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  order_service_id INT UNSIGNED NOT NULL,
  garment_type_id INT UNSIGNED NOT NULL,
  barcode VARCHAR(40) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  surcharge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (tag_id),
  UNIQUE KEY uk_garment_barcode (barcode),
  KEY idx_tag_order (order_id),
  KEY idx_tag_order_service (order_service_id),
  CONSTRAINT fk_tag_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_tag_order_service FOREIGN KEY (order_service_id) REFERENCES order_service (order_service_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_tag_type FOREIGN KEY (garment_type_id) REFERENCES garment_type (garment_type_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_tag_qty CHECK (quantity > 0 AND surcharge >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE machine (
  machine_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  shop_id INT UNSIGNED NOT NULL,
  machine_type ENUM('washer', 'dryer', 'press') NOT NULL,
  capacity_kg DECIMAL(8,2) NOT NULL,
  status ENUM('available', 'in_use', 'maintenance', 'offline') NOT NULL,
  PRIMARY KEY (machine_id),
  KEY idx_machine_shop_status (shop_id, status),
  CONSTRAINT fk_machine_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_machine_capacity CHECK (capacity_kg > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_machine (
  order_machine_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  machine_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NOT NULL,
  started_at DATETIME NOT NULL,
  ended_at DATETIME NULL,
  PRIMARY KEY (order_machine_id),
  KEY idx_order_machine_order (order_id),
  KEY idx_order_machine_machine (machine_id),
  CONSTRAINT fk_order_machine_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_machine_machine FOREIGN KEY (machine_id) REFERENCES machine (machine_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_machine_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE machine_maintenance (
  maintenance_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  machine_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NULL,
  service_date DATE NOT NULL,
  issue VARCHAR(255) NOT NULL,
  cost DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (maintenance_id),
  KEY idx_maintenance_machine (machine_id),
  CONSTRAINT fk_maintenance_machine FOREIGN KEY (machine_id) REFERENCES machine (machine_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_maintenance_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_maintenance_cost CHECK (cost >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE vehicle (
  vehicle_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  shop_id INT UNSIGNED NOT NULL,
  plate_number VARCHAR(20) NOT NULL,
  vehicle_type VARCHAR(40) NOT NULL,
  status ENUM('available', 'on_trip', 'maintenance') NOT NULL,
  PRIMARY KEY (vehicle_id),
  UNIQUE KEY uk_vehicle_plate (plate_number),
  KEY idx_vehicle_shop (shop_id),
  CONSTRAINT fk_vehicle_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE delivery (
  delivery_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NULL,
  vehicle_id INT UNSIGNED NULL,
  delivery_type ENUM('pickup', 'dropoff') NOT NULL,
  scheduled_at DATETIME NOT NULL,
  completed_at DATETIME NULL,
  delivery_status ENUM('scheduled', 'assigned', 'completed', 'failed', 'cancelled') NOT NULL,
  address VARCHAR(255) NOT NULL,
  PRIMARY KEY (delivery_id),
  KEY idx_delivery_order (order_id),
  KEY idx_delivery_employee (employee_id),
  CONSTRAINT fk_delivery_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_delivery_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_delivery_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicle (vehicle_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE complaint (
  complaint_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  shop_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED NULL,
  handled_by_employee_id INT UNSIGNED NULL,
  description VARCHAR(500) NOT NULL,
  claim_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status ENUM('open', 'in_review', 'resolved', 'rejected') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  PRIMARY KEY (complaint_id),
  KEY idx_complaint_customer (customer_id),
  KEY idx_complaint_shop_status (shop_id, status),
  CONSTRAINT fk_complaint_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_complaint_customer FOREIGN KEY (customer_id) REFERENCES customer (customer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_complaint_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_complaint_handler FOREIGN KEY (handled_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_complaint_claim CHECK (claim_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cashier_shift (
  shift_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  shop_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NOT NULL,
  opened_at DATETIME NOT NULL,
  closed_at DATETIME NULL,
  opening_cash DECIMAL(12,2) NOT NULL,
  counted_cash DECIMAL(12,2) NULL,
  status ENUM('open', 'closed') NOT NULL,
  PRIMARY KEY (shift_id),
  KEY idx_shift_shop_status (shop_id, status),
  KEY idx_shift_employee (employee_id),
  CONSTRAINT fk_shift_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_shift_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_shift_cash CHECK (opening_cash >= 0 AND (counted_cash IS NULL OR counted_cash >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payment (
  payment_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  receipt_no VARCHAR(30) NOT NULL,
  shop_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  shift_id INT UNSIGNED NOT NULL,
  received_by_employee_id INT UNSIGNED NOT NULL,
  payment_date DATETIME NOT NULL,
  amount_paid DECIMAL(12,2) NOT NULL,
  payment_method ENUM('cash', 'card', 'ewallet', 'transfer') NOT NULL,
  reference_no VARCHAR(60) NULL,
  status ENUM('posted', 'void') NOT NULL,
  PRIMARY KEY (payment_id),
  UNIQUE KEY uk_payment_receipt (receipt_no),
  KEY idx_payment_customer (customer_id),
  KEY idx_payment_shop_date (shop_id, payment_date),
  CONSTRAINT fk_payment_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_payment_customer FOREIGN KEY (customer_id) REFERENCES customer (customer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_payment_shift FOREIGN KEY (shift_id) REFERENCES cashier_shift (shift_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_payment_employee FOREIGN KEY (received_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_payment_amount CHECK (amount_paid > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payment_allocation (
  allocation_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED NOT NULL,
  amount_applied DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (allocation_id),
  UNIQUE KEY uk_allocation_payment_order (payment_id, order_id),
  KEY idx_allocation_order (order_id),
  CONSTRAINT fk_allocation_payment FOREIGN KEY (payment_id) REFERENCES payment (payment_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_allocation_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_allocation_amount CHECK (amount_applied > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE refund (
  refund_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED NULL,
  shift_id INT UNSIGNED NOT NULL,
  processed_by_employee_id INT UNSIGNED NOT NULL,
  refund_date DATETIME NOT NULL,
  refund_amount DECIMAL(12,2) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  status ENUM('pending', 'posted', 'rejected') NOT NULL,
  PRIMARY KEY (refund_id),
  KEY idx_refund_payment (payment_id),
  KEY idx_refund_order (order_id),
  CONSTRAINT fk_refund_payment FOREIGN KEY (payment_id) REFERENCES payment (payment_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_refund_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_refund_shift FOREIGN KEY (shift_id) REFERENCES cashier_shift (shift_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_refund_employee FOREIGN KEY (processed_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_refund_amount CHECK (refund_amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE supplier (
  supplier_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  email VARCHAR(120) NULL,
  address VARCHAR(255) NULL,
  PRIMARY KEY (supplier_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE inventory_item (
  item_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  sku VARCHAR(40) NOT NULL,
  item_name VARCHAR(120) NOT NULL,
  category VARCHAR(60) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (item_id),
  UNIQUE KEY uk_item_sku (sku),
  CONSTRAINT chk_item_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE shop_stock (
  shop_id INT UNSIGNED NOT NULL,
  item_id INT UNSIGNED NOT NULL,
  qty_on_hand DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  reorder_level DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  unit_cost DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (shop_id, item_id),
  KEY idx_shop_stock_item (item_id),
  CONSTRAINT fk_shop_stock_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_shop_stock_item FOREIGN KEY (item_id) REFERENCES inventory_item (item_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_shop_stock_qty CHECK (qty_on_hand >= 0 AND reorder_level >= 0 AND unit_cost >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stock_receipt (
  receipt_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  shop_id INT UNSIGNED NOT NULL,
  supplier_id INT UNSIGNED NOT NULL,
  received_by_employee_id INT UNSIGNED NOT NULL,
  received_at DATETIME NOT NULL,
  invoice_no VARCHAR(40) NOT NULL,
  total_cost DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (receipt_id),
  UNIQUE KEY uk_receipt_supplier_invoice (supplier_id, invoice_no),
  KEY idx_receipt_shop (shop_id),
  CONSTRAINT fk_receipt_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_receipt_supplier FOREIGN KEY (supplier_id) REFERENCES supplier (supplier_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_receipt_employee FOREIGN KEY (received_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_receipt_cost CHECK (total_cost >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stock_receipt_line (
  receipt_line_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  receipt_id INT UNSIGNED NOT NULL,
  item_id INT UNSIGNED NOT NULL,
  quantity DECIMAL(12,3) NOT NULL,
  unit_cost DECIMAL(12,2) NOT NULL,
  line_total DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (receipt_line_id),
  KEY idx_receipt_line_receipt (receipt_id),
  KEY idx_receipt_line_item (item_id),
  CONSTRAINT fk_receipt_line_receipt FOREIGN KEY (receipt_id) REFERENCES stock_receipt (receipt_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_receipt_line_item FOREIGN KEY (item_id) REFERENCES inventory_item (item_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_receipt_line_qty CHECK (quantity > 0 AND unit_cost >= 0 AND line_total >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stock_transfer (
  transfer_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  from_shop_id INT UNSIGNED NOT NULL,
  to_shop_id INT UNSIGNED NOT NULL,
  sent_by_employee_id INT UNSIGNED NOT NULL,
  received_by_employee_id INT UNSIGNED NULL,
  sent_at DATETIME NOT NULL,
  received_at DATETIME NULL,
  status ENUM('sent', 'received', 'cancelled') NOT NULL,
  PRIMARY KEY (transfer_id),
  KEY idx_transfer_from (from_shop_id),
  KEY idx_transfer_to (to_shop_id),
  CONSTRAINT fk_transfer_from FOREIGN KEY (from_shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_transfer_to FOREIGN KEY (to_shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_transfer_sender FOREIGN KEY (sent_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_transfer_receiver FOREIGN KEY (received_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stock_transfer_line (
  transfer_line_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  transfer_id INT UNSIGNED NOT NULL,
  item_id INT UNSIGNED NOT NULL,
  quantity DECIMAL(12,3) NOT NULL,
  PRIMARY KEY (transfer_line_id),
  KEY idx_transfer_line_transfer (transfer_id),
  CONSTRAINT fk_transfer_line_transfer FOREIGN KEY (transfer_id) REFERENCES stock_transfer (transfer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_transfer_line_item FOREIGN KEY (item_id) REFERENCES inventory_item (item_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_transfer_line_qty CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stock_movement (
  movement_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  shop_id INT UNSIGNED NOT NULL,
  item_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED NULL,
  order_service_id INT UNSIGNED NULL,
  receipt_line_id INT UNSIGNED NULL,
  transfer_line_id INT UNSIGNED NULL,
  employee_id INT UNSIGNED NOT NULL,
  approved_by_employee_id INT UNSIGNED NULL,
  movement_type ENUM('receipt', 'consume', 'adjust', 'waste', 'transfer_out', 'transfer_in') NOT NULL,
  quantity DECIMAL(12,3) NOT NULL,
  moved_at DATETIME NOT NULL,
  notes VARCHAR(255) NULL,
  PRIMARY KEY (movement_id),
  KEY idx_movement_shop_item_time (shop_id, item_id, moved_at),
  KEY idx_movement_order (order_id),
  CONSTRAINT fk_movement_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movement_item FOREIGN KEY (item_id) REFERENCES inventory_item (item_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movement_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movement_order_service FOREIGN KEY (order_service_id) REFERENCES order_service (order_service_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movement_receipt_line FOREIGN KEY (receipt_line_id) REFERENCES stock_receipt_line (receipt_line_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movement_transfer_line FOREIGN KEY (transfer_line_id) REFERENCES stock_transfer_line (transfer_line_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movement_employee FOREIGN KEY (employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movement_approver FOREIGN KEY (approved_by_employee_id) REFERENCES employee (employee_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_movement_qty CHECK (
    (movement_type = 'adjust' AND quantity <> 0)
    OR (movement_type <> 'adjust' AND quantity > 0)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE service_supply (
  service_id INT UNSIGNED NOT NULL,
  item_id INT UNSIGNED NOT NULL,
  qty_per_unit DECIMAL(12,3) NOT NULL,
  PRIMARY KEY (service_id, item_id),
  KEY idx_service_supply_item (item_id),
  CONSTRAINT fk_service_supply_service FOREIGN KEY (service_id) REFERENCES service (service_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_service_supply_item FOREIGN KEY (item_id) REFERENCES inventory_item (item_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_service_supply_qty CHECK (qty_per_unit > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER $$

CREATE TRIGGER trg_user_account_role_ins
BEFORE INSERT ON user_account
FOR EACH ROW
BEGIN
  DECLARE v_role VARCHAR(40);
  IF (NEW.employee_id IS NULL AND NEW.customer_id IS NULL)
     OR (NEW.employee_id IS NOT NULL AND NEW.customer_id IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'chk_user_identity: login must be exactly one of employee or customer';
  END IF;
  SELECT role_name INTO v_role FROM role WHERE role_id = NEW.role_id;
  IF NEW.employee_id IS NOT NULL AND v_role = 'customer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff login cannot use the customer role';
  END IF;
  IF NEW.customer_id IS NOT NULL AND v_role <> 'customer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Customer login must use the customer role';
  END IF;
END$$

CREATE TRIGGER trg_user_account_role_upd
BEFORE UPDATE ON user_account
FOR EACH ROW
BEGIN
  DECLARE v_role VARCHAR(40);
  IF (NEW.employee_id IS NULL AND NEW.customer_id IS NULL)
     OR (NEW.employee_id IS NOT NULL AND NEW.customer_id IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'chk_user_identity: login must be exactly one of employee or customer';
  END IF;
  SELECT role_name INTO v_role FROM role WHERE role_id = NEW.role_id;
  IF NEW.employee_id IS NOT NULL AND v_role = 'customer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff login cannot use the customer role';
  END IF;
  IF NEW.customer_id IS NOT NULL AND v_role <> 'customer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Customer login must use the customer role';
  END IF;
END$$

CREATE TRIGGER trg_allocation_scope_ins
BEFORE INSERT ON payment_allocation
FOR EACH ROW
BEGIN
  DECLARE v_pay_shop INT UNSIGNED;
  DECLARE v_pay_customer INT UNSIGNED;
  DECLARE v_pay_amount DECIMAL(12,2);
  DECLARE v_pay_status VARCHAR(10);
  DECLARE v_order_shop INT UNSIGNED;
  DECLARE v_order_customer INT UNSIGNED;
  DECLARE v_allocated DECIMAL(12,2);

  SELECT shop_id, customer_id, amount_paid, status
    INTO v_pay_shop, v_pay_customer, v_pay_amount, v_pay_status
  FROM payment WHERE payment_id = NEW.payment_id;

  SELECT shop_id, customer_id
    INTO v_order_shop, v_order_customer
  FROM laundry_order WHERE order_id = NEW.order_id;

  IF v_pay_status <> 'posted' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Allocation requires a posted payment';
  END IF;
  IF v_pay_shop <> v_order_shop OR v_pay_customer <> v_order_customer THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment allocation must stay on the same customer and shop';
  END IF;

  SELECT COALESCE(SUM(amount_applied), 0) INTO v_allocated
  FROM payment_allocation WHERE payment_id = NEW.payment_id;

  IF v_allocated + NEW.amount_applied > v_pay_amount THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Allocations cannot exceed the payment amount';
  END IF;
END$$

CREATE TRIGGER trg_refund_rules_ins
BEFORE INSERT ON refund
FOR EACH ROW
BEGIN
  DECLARE v_pay_status VARCHAR(10);
  DECLARE v_pay_amount DECIMAL(12,2);
  DECLARE v_pay_customer INT UNSIGNED;
  DECLARE v_pay_shop INT UNSIGNED;
  DECLARE v_refunded DECIMAL(12,2);
  DECLARE v_order_customer INT UNSIGNED;
  DECLARE v_order_shop INT UNSIGNED;

  SELECT status, amount_paid, customer_id, shop_id
    INTO v_pay_status, v_pay_amount, v_pay_customer, v_pay_shop
  FROM payment WHERE payment_id = NEW.payment_id;

  IF NEW.status = 'posted' AND v_pay_status = 'void' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A voided payment cannot be refunded';
  END IF;

  IF NEW.order_id IS NOT NULL THEN
    SELECT customer_id, shop_id INTO v_order_customer, v_order_shop
    FROM laundry_order WHERE order_id = NEW.order_id;
    IF v_order_customer <> v_pay_customer OR v_order_shop <> v_pay_shop THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Refund order must match the payment customer and shop';
    END IF;
  END IF;

  IF NEW.status = 'posted' THEN
    SELECT COALESCE(SUM(refund_amount), 0) INTO v_refunded
    FROM refund
    WHERE payment_id = NEW.payment_id AND status = 'posted';
    IF v_refunded + NEW.refund_amount > v_pay_amount THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Posted refunds cannot exceed the payment';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_order_machine_shop_ins
BEFORE INSERT ON order_machine
FOR EACH ROW
BEGIN
  DECLARE v_order_shop INT UNSIGNED;
  DECLARE v_machine_shop INT UNSIGNED;
  SELECT shop_id INTO v_order_shop FROM laundry_order WHERE order_id = NEW.order_id;
  SELECT shop_id INTO v_machine_shop FROM machine WHERE machine_id = NEW.machine_id;
  IF v_order_shop <> v_machine_shop THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Machine and order must belong to the same shop';
  END IF;
END$$

CREATE TRIGGER trg_delivery_shop_ins
BEFORE INSERT ON delivery
FOR EACH ROW
BEGIN
  DECLARE v_order_shop INT UNSIGNED;
  DECLARE v_vehicle_shop INT UNSIGNED;
  IF NEW.vehicle_id IS NOT NULL THEN
    SELECT shop_id INTO v_order_shop FROM laundry_order WHERE order_id = NEW.order_id;
    SELECT shop_id INTO v_vehicle_shop FROM vehicle WHERE vehicle_id = NEW.vehicle_id;
    IF v_order_shop <> v_vehicle_shop THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Vehicle and order must belong to the same shop';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_transfer_shops_ins
BEFORE INSERT ON stock_transfer
FOR EACH ROW
BEGIN
  IF NEW.from_shop_id = NEW.to_shop_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transfer shops must be different';
  END IF;
END$$

CREATE TRIGGER trg_stock_movement_ins
BEFORE INSERT ON stock_movement
FOR EACH ROW
BEGIN
  DECLARE v_delta DECIMAL(12,3);
  DECLARE v_qty DECIMAL(12,3);

  IF NEW.movement_type IN ('adjust', 'waste') AND NEW.approved_by_employee_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Adjust and waste require an approving employee';
  END IF;

  IF NEW.movement_type IN ('receipt', 'transfer_in') THEN
    SET v_delta = NEW.quantity;
  ELSEIF NEW.movement_type IN ('consume', 'waste', 'transfer_out') THEN
    SET v_delta = -NEW.quantity;
  ELSE
    SET v_delta = NEW.quantity;
  END IF;

  INSERT INTO shop_stock (shop_id, item_id, qty_on_hand, reorder_level, unit_cost)
  VALUES (NEW.shop_id, NEW.item_id, 0.000, 0.000, 0.00)
  ON DUPLICATE KEY UPDATE shop_id = shop_id;

  SELECT qty_on_hand INTO v_qty
  FROM shop_stock
  WHERE shop_id = NEW.shop_id AND item_id = NEW.item_id
  FOR UPDATE;

  IF v_qty + v_delta < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Stock movement would make quantity negative';
  END IF;

  UPDATE shop_stock
  SET qty_on_hand = qty_on_hand + v_delta
  WHERE shop_id = NEW.shop_id AND item_id = NEW.item_id;
END$$

DELIMITER ;

CREATE VIEW v_order_balance AS
SELECT
  o.order_id,
  o.order_no,
  o.shop_id,
  o.customer_id,
  o.total_amount,
  COALESCE(paid.amount_paid, 0.00) AS amount_paid,
  COALESCE(ref.amount_refunded, 0.00) AS amount_refunded,
  o.total_amount - COALESCE(paid.amount_paid, 0.00) + COALESCE(ref.amount_refunded, 0.00) AS balance_due
FROM laundry_order o
LEFT JOIN (
  SELECT a.order_id, SUM(a.amount_applied) AS amount_paid
  FROM payment_allocation a
  JOIN payment p ON p.payment_id = a.payment_id
  WHERE p.status = 'posted'
  GROUP BY a.order_id
) paid ON paid.order_id = o.order_id
LEFT JOIN (
  SELECT r.order_id, SUM(r.refund_amount) AS amount_refunded
  FROM refund r
  WHERE r.status = 'posted' AND r.order_id IS NOT NULL
  GROUP BY r.order_id
) ref ON ref.order_id = o.order_id;

CREATE VIEW v_customer_orders AS
SELECT
  u.username,
  u.customer_id,
  o.order_id,
  o.order_no,
  s.shop_code,
  o.order_date,
  o.total_amount,
  o.status
FROM user_account u
JOIN laundry_order o ON o.customer_id = u.customer_id
JOIN shop s ON s.shop_id = o.shop_id
WHERE u.customer_id IS NOT NULL;

CREATE VIEW v_role_permission AS
SELECT
  u.username,
  r.role_name,
  p.permission_code
FROM user_account u
JOIN role r ON r.role_id = u.role_id
JOIN role_permission rp ON rp.role_id = r.role_id
JOIN permission p ON p.permission_id = rp.permission_id
WHERE u.is_active = 1;

-- Seed
INSERT INTO shop (shop_id, shop_code, shop_name, phone, address, is_active) VALUES
  (1, 'QC-01', 'Laundry Cubao', '02-8555-0101', 'Aurora Blvd, Quezon City', 1),
  (2, 'MKT-02', 'Laundry Makati', '02-8555-0202', 'Jupiter St, Makati', 1);

INSERT INTO role (role_id, role_name, description) VALUES
  (1, 'admin', 'All shops, roles, and accounts'),
  (2, 'manager', 'Assigned shop operations'),
  (3, 'cashier', 'Customers, orders, and payments'),
  (4, 'attendant', 'Order processing and stock consume'),
  (5, 'driver', 'Assigned deliveries'),
  (6, 'customer', 'Own profile, orders, payments, complaints');

INSERT INTO permission (permission_id, permission_code, description) VALUES
  (1, 'customer.read', 'Read customer records'),
  (2, 'customer.write', 'Create or update customers'),
  (3, 'customer.read_own', 'Read own customer profile'),
  (4, 'order.create', 'Create laundry orders'),
  (5, 'order.update_status', 'Update order status'),
  (6, 'order.assign_machine', 'Assign machines to an order'),
  (7, 'order.read_own', 'Read own orders'),
  (8, 'payment.collect', 'Collect a payment'),
  (9, 'payment.void', 'Void a payment'),
  (10, 'refund.approve', 'Post a refund'),
  (11, 'shift.close', 'Close a cashier shift'),
  (12, 'inventory.receive', 'Receive supplier stock'),
  (13, 'inventory.consume', 'Consume stock for an order'),
  (14, 'inventory.adjust', 'Adjust or waste stock'),
  (15, 'inventory.transfer', 'Transfer stock between shops'),
  (16, 'role.manage', 'Manage roles and permissions'),
  (17, 'user.manage', 'Manage user accounts'),
  (18, 'audit.read', 'Read the audit log'),
  (19, 'delivery.complete', 'Complete an assigned delivery');

INSERT INTO role_permission (role_id, permission_id)
SELECT 1, permission_id FROM permission;

INSERT INTO role_permission (role_id, permission_id) VALUES
  (2, 1), (2, 2), (2, 4), (2, 5), (2, 6), (2, 8), (2, 9), (2, 10), (2, 11),
  (2, 12), (2, 13), (2, 14), (2, 15), (2, 17), (2, 18), (2, 19),
  (3, 1), (3, 2), (3, 4), (3, 5), (3, 8), (3, 10), (3, 11),
  (4, 4), (4, 5), (4, 6), (4, 13), (4, 14),
  (5, 19),
  (6, 3), (6, 7);

INSERT INTO employee (employee_id, name, position, phone, is_active) VALUES
  (1, 'Leah Admin', 'Owner', '09170000001', 1),
  (2, 'Marco Reyes', 'Shop manager', '09170000002', 1),
  (3, 'Nina Cruz', 'Cashier', '09170000003', 1),
  (4, 'Paolo Santos', 'Attendant', '09170000004', 1),
  (5, 'Diego Lim', 'Driver', '09170000005', 1),
  (6, 'Rita Gomez', 'Makati attendant', '09170000006', 1);

INSERT INTO employee_shop (employee_id, shop_id, is_primary) VALUES
  (1, 1, 1), (1, 2, 0),
  (2, 1, 1),
  (3, 1, 1),
  (4, 1, 1),
  (5, 1, 1),
  (6, 2, 1);

INSERT INTO customer (customer_id, name, phone, email, address, notes, is_active) VALUES
  (1, 'Ana Villanueva', '09171110001', 'ana@example.com', '12 Katipunan Ave, Quezon City', NULL, 1),
  (2, 'Ben Walkin', '09171110002', NULL, 'Counter pickup', 'Walk-in, no login', 1),
  (3, 'Carla Mendoza', '09171110003', 'carla@example.com', '8 Jupiter St, Makati', NULL, 1);

INSERT INTO user_account (user_id, role_id, employee_id, customer_id, username, password_hash, is_active) VALUES
  (1, 1, 1, NULL, 'admin.lei', 'demo-hash-not-for-login', 1),
  (2, 2, 2, NULL, 'manager.qc', 'demo-hash-not-for-login', 1),
  (3, 3, 3, NULL, 'cashier.qc', 'demo-hash-not-for-login', 1),
  (4, 4, 4, NULL, 'attendant.qc', 'demo-hash-not-for-login', 1),
  (5, 5, 5, NULL, 'driver.qc', 'demo-hash-not-for-login', 1),
  (6, 6, NULL, 1, 'ana.customer', 'demo-hash-not-for-login', 1),
  (7, 6, NULL, 3, 'carla.customer', 'demo-hash-not-for-login', 1);

INSERT INTO service (service_id, service_name, pricing_unit, turnaround_hours, is_active) VALUES
  (1, 'Wash and fold', 'kg', 24, 1),
  (2, 'Dry clean', 'piece', 48, 1);

INSERT INTO shop_service (shop_id, service_id, unit_price, is_active) VALUES
  (1, 1, 40.00, 1),
  (1, 2, 125.00, 1),
  (2, 1, 45.00, 1),
  (2, 2, 130.00, 1);

INSERT INTO garment_type (garment_type_id, type_name, surcharge) VALUES
  (1, 'Shirt', 0.00),
  (2, 'Gown', 80.00);

INSERT INTO laundry_order (
  order_id, order_no, shop_id, customer_id, received_by_employee_id,
  discount_approved_by_employee_id, fulfillment_type, order_date, due_at,
  weight_kg, subtotal, discount_amount, total_amount, status
) VALUES
  (1, 'QC-1001', 1, 1, 3, NULL, 'counter', '2026-12-18 09:10:00', '2026-12-19 09:10:00', 5.00, 200.00, 0.00, 200.00, 'ready'),
  (2, 'QC-1002', 1, 1, 3, NULL, 'counter', '2026-12-18 09:20:00', '2026-12-20 09:20:00', NULL, 250.00, 0.00, 250.00, 'ready'),
  (3, 'QC-1003', 1, 2, 3, NULL, 'counter', '2026-12-18 10:00:00', '2026-12-19 10:00:00', 3.00, 120.00, 0.00, 120.00, 'washing'),
  (4, 'MKT-2001', 2, 3, 6, NULL, 'pickup', '2026-12-18 11:00:00', '2026-12-19 11:00:00', 4.00, 180.00, 0.00, 180.00, 'received');

INSERT INTO order_service (order_service_id, order_id, service_id, weight_kg, quantity, unit_price, subtotal) VALUES
  (1, 1, 1, 5.00, 5.00, 40.00, 200.00),
  (2, 2, 2, NULL, 2.00, 125.00, 250.00),
  (3, 3, 1, 3.00, 3.00, 40.00, 120.00),
  (4, 4, 1, 4.00, 4.00, 45.00, 180.00);

INSERT INTO order_status_log (order_id, employee_id, status, changed_at) VALUES
  (1, 3, 'received', '2026-12-18 09:10:00'),
  (1, 4, 'ready', '2026-12-19 08:00:00'),
  (2, 3, 'received', '2026-12-18 09:20:00'),
  (2, 4, 'ready', '2026-12-19 16:00:00'),
  (3, 3, 'received', '2026-12-18 10:00:00'),
  (3, 4, 'washing', '2026-12-18 10:30:00'),
  (4, 6, 'received', '2026-12-18 11:00:00');

INSERT INTO garment_tag (order_id, order_service_id, garment_type_id, barcode, quantity, surcharge) VALUES
  (2, 2, 2, 'TAG-QC-1002-1', 2, 0.00);

INSERT INTO machine (machine_id, shop_id, machine_type, capacity_kg, status) VALUES
  (1, 1, 'washer', 12.00, 'available'),
  (2, 1, 'dryer', 12.00, 'available'),
  (3, 2, 'washer', 10.00, 'available');

INSERT INTO order_machine (order_id, machine_id, employee_id, started_at, ended_at) VALUES
  (3, 1, 4, '2026-12-18 10:30:00', NULL);

INSERT INTO vehicle (vehicle_id, shop_id, plate_number, vehicle_type, status) VALUES
  (1, 1, 'NCR-1101', 'van', 'available'),
  (2, 2, 'NCR-2202', 'motorcycle', 'available');

INSERT INTO delivery (order_id, employee_id, vehicle_id, delivery_type, scheduled_at, completed_at, delivery_status, address) VALUES
  (4, NULL, NULL, 'pickup', '2026-12-19 09:00:00', NULL, 'scheduled', '8 Jupiter St, Makati');

INSERT INTO cashier_shift (shift_id, shop_id, employee_id, opened_at, closed_at, opening_cash, counted_cash, status) VALUES
  (1, 1, 3, '2026-12-18 08:00:00', NULL, 2000.00, NULL, 'open');

INSERT INTO payment (
  payment_id, receipt_no, shop_id, customer_id, shift_id, received_by_employee_id,
  payment_date, amount_paid, payment_method, reference_no, status
) VALUES
  (1, 'R-204', 1, 1, 1, 3, '2026-12-18 09:25:00', 450.00, 'cash', NULL, 'posted');

INSERT INTO payment_allocation (payment_id, order_id, amount_applied) VALUES
  (1, 1, 200.00),
  (1, 2, 250.00);

INSERT INTO refund (
  payment_id, order_id, shift_id, processed_by_employee_id,
  refund_date, refund_amount, reason, status
) VALUES
  (1, 2, 1, 2, '2026-12-19 17:00:00', 50.00, 'One gown returned before cleaning', 'posted');

INSERT INTO supplier (supplier_id, name, phone, email, address) VALUES
  (1, 'CleanSupply Co', '02-8888-1000', 'orders@cleansupply.example', 'Valenzuela');

INSERT INTO inventory_item (item_id, sku, item_name, category, unit, is_active) VALUES
  (1, 'DET-5L', 'Laundry detergent', 'chemical', 'liter', 1),
  (2, 'BAG-LRG', 'Large laundry bag', 'packaging', 'piece', 1);

INSERT INTO shop_stock (shop_id, item_id, qty_on_hand, reorder_level, unit_cost) VALUES
  (1, 1, 0.000, 5.000, 80.00),
  (1, 2, 0.000, 20.000, 6.00),
  (2, 1, 0.000, 5.000, 80.00),
  (2, 2, 0.000, 20.000, 6.00);

INSERT INTO stock_receipt (receipt_id, shop_id, supplier_id, received_by_employee_id, received_at, invoice_no, total_cost) VALUES
  (1, 1, 1, 2, '2026-12-17 14:00:00', 'INV-7781', 1600.00);

INSERT INTO stock_receipt_line (receipt_line_id, receipt_id, item_id, quantity, unit_cost, line_total) VALUES
  (1, 1, 1, 20.000, 80.00, 1600.00);

INSERT INTO service_supply (service_id, item_id, qty_per_unit) VALUES
  (1, 1, 0.100);

INSERT INTO stock_movement (
  shop_id, item_id, order_id, order_service_id, receipt_line_id, transfer_line_id,
  employee_id, approved_by_employee_id, movement_type, quantity, moved_at, notes
) VALUES
  (1, 1, NULL, NULL, 1, NULL, 2, NULL, 'receipt', 20.000, '2026-12-17 14:05:00', 'Supplier receipt INV-7781'),
  (1, 1, 1, 1, NULL, NULL, 4, NULL, 'consume', 0.500, '2026-12-18 10:40:00', 'Wash for QC-1001');

INSERT INTO stock_transfer (
  transfer_id, from_shop_id, to_shop_id, sent_by_employee_id, received_by_employee_id,
  sent_at, received_at, status
) VALUES
  (1, 1, 2, 2, 6, '2026-12-19 09:00:00', '2026-12-19 11:00:00', 'received');

INSERT INTO stock_transfer_line (transfer_line_id, transfer_id, item_id, quantity) VALUES
  (1, 1, 1, 2.000);

INSERT INTO stock_movement (
  shop_id, item_id, order_id, order_service_id, receipt_line_id, transfer_line_id,
  employee_id, approved_by_employee_id, movement_type, quantity, moved_at, notes
) VALUES
  (1, 1, NULL, NULL, NULL, 1, 2, NULL, 'transfer_out', 2.000, '2026-12-19 09:00:00', 'Transfer to Makati'),
  (2, 1, NULL, NULL, NULL, 1, 6, NULL, 'transfer_in', 2.000, '2026-12-19 11:00:00', 'Transfer from Cubao');

INSERT INTO complaint (
  shop_id, customer_id, order_id, handled_by_employee_id,
  description, claim_amount, status, created_at, resolved_at
) VALUES
  (1, 1, 2, 2, 'Gown came back with a loose button', 50.00, 'resolved', '2026-12-19 16:30:00', '2026-12-19 17:00:00');

INSERT INTO audit_log (user_id, shop_id, action, table_name, row_id, detail) VALUES
  (3, 1, 'payment.collect', 'payment', 1, 'Receipt R-204 allocated to QC-1001 and QC-1002');

-- Verification queries. These SELECT statements print the proof rows.
-- The two rejection checks are run separately so a failed insert does not stop the load.

SELECT 'order_balance' AS check_name, order_no, total_amount, amount_paid, amount_refunded, balance_due
FROM v_order_balance
WHERE order_no IN ('QC-1001', 'QC-1002', 'QC-1003')
ORDER BY order_no;

SELECT 'stock_on_hand' AS check_name, s.shop_code, i.sku, ss.qty_on_hand
FROM shop_stock ss
JOIN shop s ON s.shop_id = ss.shop_id
JOIN inventory_item i ON i.item_id = ss.item_id
WHERE i.sku = 'DET-5L'
ORDER BY s.shop_code;

SELECT 'customer_orders' AS check_name, username, order_no, shop_code, total_amount
FROM v_customer_orders
WHERE username = 'ana.customer'
ORDER BY order_no;

SELECT 'role_permission' AS check_name, username, role_name, permission_code
FROM v_role_permission
WHERE username = 'cashier.qc'
  AND permission_code IN ('payment.collect', 'inventory.adjust')
ORDER BY permission_code;

SELECT 'shop_transfer' AS check_name, t.transfer_id, fs.shop_code AS from_shop, ts.shop_code AS to_shop, i.sku, tl.quantity, t.status
FROM stock_transfer t
JOIN shop fs ON fs.shop_id = t.from_shop_id
JOIN shop ts ON ts.shop_id = t.to_shop_id
JOIN stock_transfer_line tl ON tl.transfer_id = t.transfer_id
JOIN inventory_item i ON i.item_id = tl.item_id
WHERE t.transfer_id = 1;
