-- Keep one laundry shop and remove the other branches.
-- Keeps the one remaining shop (shop_id 1), its staff, orders, payments, and stock.
-- Leaves sql/laundry_schema.sql in place; this script updates the live database.

USE laundry_shop;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Branch operational rows
DELETE FROM payment_allocation
WHERE order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1)
   OR payment_id IN (SELECT payment_id FROM payment WHERE shop_id <> 1);

DELETE FROM refund
WHERE payment_id IN (SELECT payment_id FROM payment WHERE shop_id <> 1)
   OR order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1);

DELETE FROM complaint WHERE shop_id <> 1;
DELETE FROM delivery
WHERE order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1);

DELETE FROM garment_tag
WHERE order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1);

DELETE FROM order_machine
WHERE order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1)
   OR machine_id IN (SELECT machine_id FROM machine WHERE shop_id <> 1);

DELETE FROM order_status_log
WHERE order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1);

DELETE FROM order_service
WHERE order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1);

DELETE FROM stock_movement
WHERE shop_id <> 1
   OR order_id IN (SELECT order_id FROM laundry_order WHERE shop_id <> 1);

DELETE FROM laundry_order WHERE shop_id <> 1;
DELETE FROM payment WHERE shop_id <> 1;
DELETE FROM cashier_shift WHERE shop_id <> 1;

DELETE FROM stock_transfer_line;
DELETE FROM stock_transfer;
DELETE FROM stock_receipt_line
WHERE receipt_id IN (SELECT receipt_id FROM stock_receipt WHERE shop_id <> 1);
DELETE FROM stock_receipt WHERE shop_id <> 1;
DELETE FROM shop_stock WHERE shop_id <> 1;
DELETE FROM shop_service WHERE shop_id <> 1;

DELETE FROM machine_maintenance
WHERE machine_id IN (SELECT machine_id FROM machine WHERE shop_id <> 1);
DELETE FROM machine WHERE shop_id <> 1;
DELETE FROM vehicle WHERE shop_id <> 1;
DELETE FROM audit_log WHERE shop_id <> 1;

-- Branch staff
DELETE FROM user_account WHERE employee_id IN (3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16, 18, 19, 20, 21);
DELETE FROM employee_shop WHERE shop_id <> 1 OR employee_id IN (3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16, 18, 19, 20, 21);
DELETE FROM employee WHERE employee_id IN (3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16, 18, 19, 20, 21);

DELETE FROM shop WHERE shop_id <> 1;

INSERT INTO employee_shop (employee_id, shop_id, is_primary)
SELECT e.employee_id, 1, 1
FROM employee e
WHERE NOT EXISTS (
  SELECT 1 FROM employee_shop es WHERE es.employee_id = e.employee_id AND es.shop_id = 1
);

SET FOREIGN_KEY_CHECKS = 1;

DROP TRIGGER IF EXISTS trg_shop_single_ins;
DELIMITER //
CREATE TRIGGER trg_shop_single_ins
BEFORE INSERT ON shop
FOR EACH ROW
BEGIN
  IF (SELECT COUNT(*) FROM shop) >= 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This system uses one laundry shop';
  END IF;
END//
DELIMITER ;
