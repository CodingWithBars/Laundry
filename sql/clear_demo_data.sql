-- Remove seeded shop records from laundry_shop.
-- Keeps role, permission, and role_permission so accounts can still be created.
-- Does not change sql/laundry_schema.sql.

USE laundry_shop;

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE appointment;
TRUNCATE TABLE audit_log;
TRUNCATE TABLE stock_movement;
TRUNCATE TABLE stock_transfer_line;
TRUNCATE TABLE stock_transfer;
TRUNCATE TABLE service_supply;
TRUNCATE TABLE stock_receipt_line;
TRUNCATE TABLE stock_receipt;
TRUNCATE TABLE shop_stock;
TRUNCATE TABLE inventory_item;
TRUNCATE TABLE supplier;
TRUNCATE TABLE refund;
TRUNCATE TABLE payment_allocation;
TRUNCATE TABLE payment;
TRUNCATE TABLE cashier_shift;
TRUNCATE TABLE complaint;
TRUNCATE TABLE delivery;
TRUNCATE TABLE vehicle;
TRUNCATE TABLE machine_maintenance;
TRUNCATE TABLE order_machine;
TRUNCATE TABLE machine;
TRUNCATE TABLE garment_tag;
TRUNCATE TABLE garment_type;
TRUNCATE TABLE order_status_log;
TRUNCATE TABLE order_service;
TRUNCATE TABLE laundry_order;
TRUNCATE TABLE shop_service;
TRUNCATE TABLE service;
TRUNCATE TABLE user_account;
TRUNCATE TABLE employee_shop;
TRUNCATE TABLE employee;
TRUNCATE TABLE customer;
TRUNCATE TABLE shop;

SET FOREIGN_KEY_CHECKS = 1;
