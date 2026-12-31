-- Web drop-off appointments for the one laundry shop.
-- Customers book a service and time, then visit the shop to deliver laundry.
-- Payment stays at the shop: pay on drop-off or later.

USE laundry_shop;

SET NAMES utf8mb4;

ALTER TABLE shop
  ADD COLUMN IF NOT EXISTS open_time TIME NOT NULL DEFAULT '08:00:00',
  ADD COLUMN IF NOT EXISTS close_time TIME NOT NULL DEFAULT '17:00:00',
  ADD COLUMN IF NOT EXISTS slot_minutes INT UNSIGNED NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS slot_capacity INT UNSIGNED NOT NULL DEFAULT 4;

CREATE TABLE IF NOT EXISTS appointment (
  appointment_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_no VARCHAR(30) NOT NULL,
  shop_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  fulfillment_type ENUM('counter', 'pickup', 'delivery') NOT NULL DEFAULT 'counter',
  scheduled_at DATETIME NOT NULL,
  quantity DECIMAL(10,2) NULL,
  notes VARCHAR(255) NULL,
  status ENUM('booked', 'arrived', 'cancelled', 'no_show') NOT NULL DEFAULT 'booked',
  order_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (appointment_id),
  UNIQUE KEY uk_appointment_no (appointment_no),
  KEY idx_appointment_shop_time (shop_id, scheduled_at, status),
  KEY idx_appointment_customer (customer_id, scheduled_at),
  KEY idx_appointment_service (service_id),
  KEY idx_appointment_order (order_id),
  CONSTRAINT fk_appointment_shop FOREIGN KEY (shop_id) REFERENCES shop (shop_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_appointment_customer FOREIGN KEY (customer_id) REFERENCES customer (customer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_appointment_service FOREIGN KEY (service_id) REFERENCES service (service_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_appointment_order FOREIGN KEY (order_id) REFERENCES laundry_order (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_appointment_qty CHECK (quantity IS NULL OR quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
