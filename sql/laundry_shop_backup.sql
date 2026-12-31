/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19  Distrib 10.11.20-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: laundry_shop
-- ------------------------------------------------------
-- Server version	10.11.20-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `laundry_shop`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `laundry_shop` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `laundry_shop`;

--
-- Table structure for table `appointment`
--

DROP TABLE IF EXISTS `appointment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointment` (
  `appointment_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `appointment_no` varchar(30) NOT NULL,
  `shop_id` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `service_id` int(10) unsigned NOT NULL,
  `scheduled_at` datetime NOT NULL,
  `quantity` decimal(10,2) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `status` enum('booked','arrived','cancelled','no_show') NOT NULL DEFAULT 'booked',
  `order_id` int(10) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`appointment_id`),
  UNIQUE KEY `uk_appointment_no` (`appointment_no`),
  KEY `idx_appointment_shop_time` (`shop_id`,`scheduled_at`,`status`),
  KEY `idx_appointment_customer` (`customer_id`,`scheduled_at`),
  KEY `idx_appointment_service` (`service_id`),
  KEY `idx_appointment_order` (`order_id`),
  CONSTRAINT `fk_appointment_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`customer_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_appointment_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_appointment_service` FOREIGN KEY (`service_id`) REFERENCES `service` (`service_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_appointment_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_appointment_qty` CHECK (`quantity` is null or `quantity` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointment`
--

LOCK TABLES `appointment` WRITE;
/*!40000 ALTER TABLE `appointment` DISABLE KEYS */;
INSERT INTO `appointment` VALUES
(1,'APT-1001',1,1,1,'2026-12-21 15:00:00',3.00,'Drop off after work','arrived',21,'2026-12-21 14:59:08'),
(2,'APT-1002',1,1,1,'2026-12-21 16:00:00',10.00,NULL,'arrived',22,'2026-12-21 15:04:13'),
(3,'APT-1003',1,1,1,'2026-12-21 16:00:00',2.00,NULL,'arrived',23,'2026-12-21 15:49:31'),
(4,'APT-1004',1,1,1,'2026-12-22 08:00:00',3.00,NULL,'arrived',24,'2026-12-21 16:00:12'),
(5,'APT-1005',1,1,1,'2026-12-22 09:00:00',2.00,NULL,'arrived',25,'2026-12-21 16:46:54'),
(6,'APT-1006',1,1,1,'2026-12-22 10:00:00',2.00,'poll test','arrived',26,'2026-12-21 16:47:25'),
(11,'APT-1007',1,1,1,'2026-12-22 08:00:00',2.00,NULL,'arrived',27,'2026-12-21 22:30:03'),
(12,'APT-DEMO-1',1,1,1,'2026-12-27 09:00:00',4.00,'Scheduled morning drop-off for student query test','booked',NULL,'2026-12-26 21:39:49'),
(13,'APT-DEMO-2',1,10,1,'2026-12-27 09:00:00',3.00,'Second booking in the same slot to test remaining capacity','booked',NULL,'2026-12-26 21:39:49');
/*!40000 ALTER TABLE `appointment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_log`
--

DROP TABLE IF EXISTS `audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_log` (
  `audit_id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `shop_id` int(10) unsigned DEFAULT NULL,
  `action` varchar(40) NOT NULL,
  `table_name` varchar(60) NOT NULL,
  `row_id` int(10) unsigned DEFAULT NULL,
  `detail` varchar(500) DEFAULT NULL,
  `changed_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`audit_id`),
  KEY `idx_audit_user_time` (`user_id`,`changed_at`),
  KEY `idx_audit_shop_time` (`shop_id`,`changed_at`),
  CONSTRAINT `fk_audit_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `user_account` (`user_id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_log`
--

LOCK TABLES `audit_log` WRITE;
/*!40000 ALTER TABLE `audit_log` DISABLE KEYS */;
INSERT INTO `audit_log` VALUES
(1,7,1,'payment.collect','payment',1,'Receipt RCP-SMP-1001 allocated to SMP-1001','2026-12-21 09:41:29');
/*!40000 ALTER TABLE `audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cashier_shift`
--

DROP TABLE IF EXISTS `cashier_shift`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cashier_shift` (
  `shift_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `shop_id` int(10) unsigned NOT NULL,
  `employee_id` int(10) unsigned NOT NULL,
  `opened_at` datetime NOT NULL,
  `closed_at` datetime DEFAULT NULL,
  `opening_cash` decimal(12,2) NOT NULL,
  `counted_cash` decimal(12,2) DEFAULT NULL,
  `status` enum('open','closed') NOT NULL,
  PRIMARY KEY (`shift_id`),
  KEY `idx_shift_shop_status` (`shop_id`,`status`),
  KEY `idx_shift_employee` (`employee_id`),
  CONSTRAINT `fk_shift_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_shift_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_shift_cash` CHECK (`opening_cash` >= 0 and (`counted_cash` is null or `counted_cash` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cashier_shift`
--

LOCK TABLES `cashier_shift` WRITE;
/*!40000 ALTER TABLE `cashier_shift` DISABLE KEYS */;
INSERT INTO `cashier_shift` VALUES
(1,1,7,'2026-12-18 08:00:00','2026-12-18 18:00:00',2000.00,2450.00,'closed'),
(5,1,7,'2026-12-20 08:00:00',NULL,2000.00,NULL,'open'),
(8,1,1,'2026-12-21 16:00:45',NULL,0.00,NULL,'open');
/*!40000 ALTER TABLE `cashier_shift` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `complaint`
--

DROP TABLE IF EXISTS `complaint`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `complaint` (
  `complaint_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `shop_id` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `order_id` int(10) unsigned DEFAULT NULL,
  `handled_by_employee_id` int(10) unsigned DEFAULT NULL,
  `description` varchar(500) NOT NULL,
  `claim_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `status` enum('open','in_review','resolved','rejected') NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `resolved_at` datetime DEFAULT NULL,
  PRIMARY KEY (`complaint_id`),
  KEY `idx_complaint_customer` (`customer_id`),
  KEY `idx_complaint_shop_status` (`shop_id`,`status`),
  KEY `fk_complaint_order` (`order_id`),
  KEY `fk_complaint_handler` (`handled_by_employee_id`),
  CONSTRAINT `fk_complaint_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`customer_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_complaint_handler` FOREIGN KEY (`handled_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_complaint_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_complaint_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_complaint_claim` CHECK (`claim_amount` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `complaint`
--

LOCK TABLES `complaint` WRITE;
/*!40000 ALTER TABLE `complaint` DISABLE KEYS */;
INSERT INTO `complaint` VALUES
(1,1,3,2,2,'Gown came back with a loose button',50.00,'resolved','2026-12-19 16:30:00','2026-12-19 17:00:00');
/*!40000 ALTER TABLE `complaint` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customer`
--

DROP TABLE IF EXISTS `customer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer` (
  `customer_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `email` varchar(120) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `uk_customer_phone` (`phone`),
  CONSTRAINT `chk_customer_active` CHECK (`is_active` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer`
--

LOCK TABLES `customer` WRITE;
/*!40000 ALTER TABLE `customer` DISABLE KEYS */;
INSERT INTO `customer` VALUES
(1,'Ana Villanueva','09171001001','ana@example.com','Poblacion, Lupon',NULL,1,'2026-12-21 09:41:29'),
(2,'Ben Walkin','09171001002',NULL,'Counter pickup, Lupon','Walk-in, no login',1,'2026-12-21 09:41:29'),
(3,'Carla Mendoza','09171001003','carla@example.com','Poblacion, Banaybanay',NULL,1,'2026-12-21 09:41:29'),
(4,'Diego Ramos','09171001004','diego@example.com','Barol, Lupon',NULL,1,'2026-12-21 09:41:29'),
(5,'Elena Cruz','09171001005','elena@example.com','Cocornon, Lupon',NULL,1,'2026-12-21 09:41:29'),
(6,'Felix Tan','09171001006',NULL,'Langka, Banaybanay','Prefers afternoon pickup',1,'2026-12-21 09:41:29'),
(7,'Gina Lopez','09171001007','gina@example.com','Poblacion, Lupon',NULL,1,'2026-12-21 09:41:29'),
(8,'Hugo Perez','09171001008',NULL,'Barol, Lupon',NULL,1,'2026-12-21 09:41:29'),
(9,'Ivy Santos','09171001009','ivy@example.com','Cocornon, Lupon',NULL,1,'2026-12-21 09:41:29'),
(10,'Joel Navarro','09171001010','joel@example.com','Langka, Banaybanay',NULL,1,'2026-12-21 09:41:29');
/*!40000 ALTER TABLE `customer` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery`
--

DROP TABLE IF EXISTS `delivery`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery` (
  `delivery_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `employee_id` int(10) unsigned DEFAULT NULL,
  `vehicle_id` int(10) unsigned DEFAULT NULL,
  `delivery_type` enum('pickup','dropoff') NOT NULL,
  `scheduled_at` datetime NOT NULL,
  `completed_at` datetime DEFAULT NULL,
  `delivery_status` enum('scheduled','assigned','completed','failed','cancelled') NOT NULL,
  `address` varchar(255) NOT NULL,
  PRIMARY KEY (`delivery_id`),
  KEY `idx_delivery_order` (`order_id`),
  KEY `idx_delivery_employee` (`employee_id`),
  KEY `fk_delivery_vehicle` (`vehicle_id`),
  CONSTRAINT `fk_delivery_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_delivery_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_delivery_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicle` (`vehicle_id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery`
--

LOCK TABLES `delivery` WRITE;
/*!40000 ALTER TABLE `delivery` DISABLE KEYS */;
INSERT INTO `delivery` VALUES
(4,18,17,1,'dropoff','2026-12-26 21:39:49',NULL,'assigned','Poblacion, Banaybanay');
/*!40000 ALTER TABLE `delivery` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_delivery_shop_ins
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
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `employee`
--

DROP TABLE IF EXISTS `employee`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `employee` (
  `employee_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `position` varchar(60) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`employee_id`),
  CONSTRAINT `chk_employee_active` CHECK (`is_active` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employee`
--

LOCK TABLES `employee` WRITE;
/*!40000 ALTER TABLE `employee` DISABLE KEYS */;
INSERT INTO `employee` VALUES
(1,'Fresh and Fold','Admin',NULL,1),
(2,'Banaybanay Manager','manager','09789284902',1),
(7,'Banaybanay Cashier','cashier','09172000007',1),
(12,'Banaybanay Attendant','attendant','09172000012',1),
(17,'Banaybanay Driver','driver','09172000017',1);
/*!40000 ALTER TABLE `employee` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employee_shop`
--

DROP TABLE IF EXISTS `employee_shop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `employee_shop` (
  `employee_id` int(10) unsigned NOT NULL,
  `shop_id` int(10) unsigned NOT NULL,
  `is_primary` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`employee_id`,`shop_id`),
  KEY `idx_employee_shop_shop` (`shop_id`),
  CONSTRAINT `fk_employee_shop_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_employee_shop_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_employee_shop_primary` CHECK (`is_primary` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employee_shop`
--

LOCK TABLES `employee_shop` WRITE;
/*!40000 ALTER TABLE `employee_shop` DISABLE KEYS */;
INSERT INTO `employee_shop` VALUES
(1,1,1),
(2,1,1),
(7,1,1),
(12,1,1),
(17,1,1);
/*!40000 ALTER TABLE `employee_shop` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `garment_tag`
--

DROP TABLE IF EXISTS `garment_tag`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `garment_tag` (
  `tag_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `order_service_id` int(10) unsigned NOT NULL,
  `garment_type_id` int(10) unsigned NOT NULL,
  `barcode` varchar(40) NOT NULL,
  `quantity` int(10) unsigned NOT NULL,
  `surcharge` decimal(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`tag_id`),
  UNIQUE KEY `uk_garment_barcode` (`barcode`),
  KEY `idx_tag_order` (`order_id`),
  KEY `idx_tag_order_service` (`order_service_id`),
  KEY `fk_tag_type` (`garment_type_id`),
  CONSTRAINT `fk_tag_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_tag_order_service` FOREIGN KEY (`order_service_id`) REFERENCES `order_service` (`order_service_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_tag_type` FOREIGN KEY (`garment_type_id`) REFERENCES `garment_type` (`garment_type_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_tag_qty` CHECK (`quantity` > 0 and `surcharge` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `garment_tag`
--

LOCK TABLES `garment_tag` WRITE;
/*!40000 ALTER TABLE `garment_tag` DISABLE KEYS */;
INSERT INTO `garment_tag` VALUES
(1,2,2,2,'TAG-SMP-1002-1',2,0.00);
/*!40000 ALTER TABLE `garment_tag` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `garment_type`
--

DROP TABLE IF EXISTS `garment_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `garment_type` (
  `garment_type_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `type_name` varchar(60) NOT NULL,
  `surcharge` decimal(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`garment_type_id`),
  UNIQUE KEY `uk_garment_type_name` (`type_name`),
  CONSTRAINT `chk_garment_surcharge` CHECK (`surcharge` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `garment_type`
--

LOCK TABLES `garment_type` WRITE;
/*!40000 ALTER TABLE `garment_type` DISABLE KEYS */;
INSERT INTO `garment_type` VALUES
(1,'Shirt',0.00),
(2,'Gown',80.00),
(3,'Uniform',20.00);
/*!40000 ALTER TABLE `garment_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_item`
--

DROP TABLE IF EXISTS `inventory_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_item` (
  `item_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `sku` varchar(40) NOT NULL,
  `item_name` varchar(120) NOT NULL,
  `category` varchar(60) NOT NULL,
  `unit` varchar(20) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`item_id`),
  UNIQUE KEY `uk_item_sku` (`sku`),
  CONSTRAINT `chk_item_active` CHECK (`is_active` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_item`
--

LOCK TABLES `inventory_item` WRITE;
/*!40000 ALTER TABLE `inventory_item` DISABLE KEYS */;
INSERT INTO `inventory_item` VALUES
(1,'DET-5L','Laundry detergent','chemical','liter',1),
(2,'BAG-LRG','Large laundry bag','packaging','piece',1),
(3,'SOF-1L','Fabric softener','chemical','liter',1);
/*!40000 ALTER TABLE `inventory_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `laundry_order`
--

DROP TABLE IF EXISTS `laundry_order`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `laundry_order` (
  `order_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_no` varchar(30) NOT NULL,
  `shop_id` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `received_by_employee_id` int(10) unsigned NOT NULL,
  `discount_approved_by_employee_id` int(10) unsigned DEFAULT NULL,
  `fulfillment_type` enum('counter','pickup','delivery') NOT NULL,
  `order_date` datetime NOT NULL,
  `due_at` datetime DEFAULT NULL,
  `weight_kg` decimal(10,2) DEFAULT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  `discount_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(12,2) NOT NULL,
  `status` enum('received','washing','drying','folding','ready','out_for_delivery','completed','cancelled') NOT NULL,
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `uk_order_shop_no` (`shop_id`,`order_no`),
  KEY `idx_order_customer` (`customer_id`),
  KEY `idx_order_shop_status_date` (`shop_id`,`status`,`order_date`),
  KEY `idx_order_received_by` (`received_by_employee_id`),
  KEY `fk_order_discount_by` (`discount_approved_by_employee_id`),
  CONSTRAINT `fk_order_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`customer_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_order_discount_by` FOREIGN KEY (`discount_approved_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_order_received_by` FOREIGN KEY (`received_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_order_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_order_money` CHECK (`subtotal` >= 0 and `discount_amount` >= 0 and `total_amount` >= 0),
  CONSTRAINT `chk_order_weight` CHECK (`weight_kg` is null or `weight_kg` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `laundry_order`
--

LOCK TABLES `laundry_order` WRITE;
/*!40000 ALTER TABLE `laundry_order` DISABLE KEYS */;
INSERT INTO `laundry_order` VALUES
(1,'SMP-1001',1,1,7,NULL,'counter','2026-12-18 09:10:00','2026-12-19 09:10:00',5.00,200.00,0.00,200.00,'completed'),
(2,'SMP-1002',1,3,7,NULL,'counter','2026-12-18 09:20:00','2026-12-20 09:20:00',NULL,250.00,0.00,250.00,'completed'),
(6,'SMP-1006',1,1,7,NULL,'counter','2026-12-20 08:40:00','2026-12-21 08:40:00',3.00,120.00,0.00,120.00,'washing'),
(9,'SMP-1009',1,2,7,NULL,'counter','2026-12-21 08:10:00','2026-12-22 08:10:00',3.00,120.00,0.00,120.00,'received'),
(13,'SMP-1013',1,1,7,NULL,'counter','2026-12-21 09:15:00','2026-12-22 09:15:00',6.00,240.00,0.00,240.00,'washing'),
(18,'SMP-1018',1,3,7,NULL,'counter','2026-12-20 16:00:00','2026-12-21 16:00:00',4.00,160.00,0.00,160.00,'ready'),
(21,'BNB-1019',1,1,1,NULL,'counter','2026-12-21 15:00:11','2026-12-22 15:00:11',3.00,120.00,0.00,120.00,'received'),
(22,'BNB-1022',1,1,7,NULL,'counter','2026-12-21 15:10:03','2026-12-22 15:10:03',10.00,400.00,0.00,400.00,'received'),
(23,'BNB-1023',1,1,1,NULL,'counter','2026-12-21 15:49:50','2026-12-22 15:49:50',2.00,80.00,0.00,80.00,'received'),
(24,'BNB-1024',1,1,1,NULL,'counter','2026-12-21 16:00:32','2026-12-22 16:00:32',3.00,120.00,0.00,120.00,'received'),
(25,'BNB-1025',1,1,1,NULL,'counter','2026-12-21 16:47:50','2026-12-22 16:47:50',2.00,80.00,0.00,80.00,'received'),
(26,'BNB-1026',1,1,1,NULL,'counter','2026-12-21 16:49:19','2026-12-22 16:49:19',2.00,80.00,0.00,80.00,'received'),
(27,'BNB-1027',1,1,1,NULL,'counter','2026-12-21 22:30:30','2026-12-22 22:30:30',2.00,80.00,0.00,80.00,'received');
/*!40000 ALTER TABLE `laundry_order` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `machine`
--

DROP TABLE IF EXISTS `machine`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `machine` (
  `machine_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `shop_id` int(10) unsigned NOT NULL,
  `machine_type` enum('washer','dryer','press') NOT NULL,
  `capacity_kg` decimal(8,2) NOT NULL,
  `status` enum('available','in_use','maintenance','offline') NOT NULL,
  PRIMARY KEY (`machine_id`),
  KEY `idx_machine_shop_status` (`shop_id`,`status`),
  CONSTRAINT `fk_machine_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_machine_capacity` CHECK (`capacity_kg` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `machine`
--

LOCK TABLES `machine` WRITE;
/*!40000 ALTER TABLE `machine` DISABLE KEYS */;
INSERT INTO `machine` VALUES
(1,1,'washer',12.00,'in_use'),
(2,1,'dryer',12.00,'available');
/*!40000 ALTER TABLE `machine` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `machine_maintenance`
--

DROP TABLE IF EXISTS `machine_maintenance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `machine_maintenance` (
  `maintenance_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `machine_id` int(10) unsigned NOT NULL,
  `employee_id` int(10) unsigned DEFAULT NULL,
  `service_date` date NOT NULL,
  `issue` varchar(255) NOT NULL,
  `cost` decimal(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`maintenance_id`),
  KEY `idx_maintenance_machine` (`machine_id`),
  KEY `fk_maintenance_employee` (`employee_id`),
  CONSTRAINT `fk_maintenance_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_maintenance_machine` FOREIGN KEY (`machine_id`) REFERENCES `machine` (`machine_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_maintenance_cost` CHECK (`cost` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `machine_maintenance`
--

LOCK TABLES `machine_maintenance` WRITE;
/*!40000 ALTER TABLE `machine_maintenance` DISABLE KEYS */;
INSERT INTO `machine_maintenance` VALUES
(1,2,12,'2026-12-17','Dryer belt replaced',850.00);
/*!40000 ALTER TABLE `machine_maintenance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_machine`
--

DROP TABLE IF EXISTS `order_machine`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_machine` (
  `order_machine_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `machine_id` int(10) unsigned NOT NULL,
  `employee_id` int(10) unsigned NOT NULL,
  `started_at` datetime NOT NULL,
  `ended_at` datetime DEFAULT NULL,
  PRIMARY KEY (`order_machine_id`),
  KEY `idx_order_machine_order` (`order_id`),
  KEY `idx_order_machine_machine` (`machine_id`),
  KEY `fk_order_machine_employee` (`employee_id`),
  CONSTRAINT `fk_order_machine_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_order_machine_machine` FOREIGN KEY (`machine_id`) REFERENCES `machine` (`machine_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_order_machine_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_machine`
--

LOCK TABLES `order_machine` WRITE;
/*!40000 ALTER TABLE `order_machine` DISABLE KEYS */;
INSERT INTO `order_machine` VALUES
(1,6,1,12,'2026-12-20 09:10:00',NULL),
(3,13,1,12,'2026-12-21 09:30:00',NULL);
/*!40000 ALTER TABLE `order_machine` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_order_machine_shop_ins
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
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `order_service`
--

DROP TABLE IF EXISTS `order_service`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_service` (
  `order_service_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `service_id` int(10) unsigned NOT NULL,
  `weight_kg` decimal(10,2) DEFAULT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  PRIMARY KEY (`order_service_id`),
  KEY `idx_order_service_order` (`order_id`),
  KEY `idx_order_service_service` (`service_id`),
  CONSTRAINT `fk_order_service_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_order_service_service` FOREIGN KEY (`service_id`) REFERENCES `service` (`service_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_order_service_qty` CHECK (`quantity` > 0 and `unit_price` >= 0 and `subtotal` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_service`
--

LOCK TABLES `order_service` WRITE;
/*!40000 ALTER TABLE `order_service` DISABLE KEYS */;
INSERT INTO `order_service` VALUES
(1,1,1,5.00,5.00,40.00,200.00),
(2,2,2,NULL,2.00,125.00,250.00),
(6,6,1,3.00,3.00,40.00,120.00),
(9,9,1,3.00,3.00,40.00,120.00),
(13,13,1,6.00,6.00,40.00,240.00),
(18,18,1,4.00,4.00,40.00,160.00),
(21,21,1,3.00,3.00,40.00,120.00),
(22,22,1,10.00,10.00,40.00,400.00),
(23,23,1,2.00,2.00,40.00,80.00),
(24,24,1,3.00,3.00,40.00,120.00),
(25,25,1,2.00,2.00,40.00,80.00),
(26,26,1,2.00,2.00,40.00,80.00),
(27,27,1,2.00,2.00,40.00,80.00);
/*!40000 ALTER TABLE `order_service` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_status_log`
--

DROP TABLE IF EXISTS `order_status_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_status_log` (
  `log_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `employee_id` int(10) unsigned NOT NULL,
  `status` enum('received','washing','drying','folding','ready','out_for_delivery','completed','cancelled') NOT NULL,
  `changed_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`log_id`),
  KEY `idx_status_log_order_time` (`order_id`,`changed_at`),
  KEY `fk_status_log_employee` (`employee_id`),
  CONSTRAINT `fk_status_log_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_status_log_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=57 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_status_log`
--

LOCK TABLES `order_status_log` WRITE;
/*!40000 ALTER TABLE `order_status_log` DISABLE KEYS */;
INSERT INTO `order_status_log` VALUES
(1,1,7,'received','2026-12-18 09:10:00'),
(2,1,12,'washing','2026-12-18 10:00:00'),
(3,1,12,'ready','2026-12-19 08:00:00'),
(4,1,7,'completed','2026-12-19 16:00:00'),
(5,2,7,'received','2026-12-18 09:20:00'),
(6,2,12,'ready','2026-12-19 16:00:00'),
(7,2,7,'completed','2026-12-20 10:00:00'),
(17,6,7,'received','2026-12-20 08:40:00'),
(18,6,12,'washing','2026-12-20 09:10:00'),
(26,9,7,'received','2026-12-21 08:10:00'),
(30,13,7,'received','2026-12-21 09:15:00'),
(31,13,12,'washing','2026-12-21 09:30:00'),
(43,18,7,'received','2026-12-20 16:00:00'),
(44,18,12,'ready','2026-12-21 11:00:00'),
(50,21,1,'received','2026-12-21 15:00:11'),
(51,22,7,'received','2026-12-21 15:10:03'),
(52,23,1,'received','2026-12-21 15:49:50'),
(53,24,1,'received','2026-12-21 16:00:32'),
(54,25,1,'received','2026-12-21 16:47:50'),
(55,27,1,'received','2026-12-21 22:30:30'),
(56,26,1,'received','2026-12-21 16:49:19');
/*!40000 ALTER TABLE `order_status_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment`
--

DROP TABLE IF EXISTS `payment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment` (
  `payment_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `receipt_no` varchar(30) NOT NULL,
  `shop_id` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `shift_id` int(10) unsigned NOT NULL,
  `received_by_employee_id` int(10) unsigned NOT NULL,
  `payment_date` datetime NOT NULL,
  `amount_paid` decimal(12,2) NOT NULL,
  `payment_method` enum('cash','card','ewallet','transfer') NOT NULL,
  `reference_no` varchar(60) DEFAULT NULL,
  `status` enum('posted','void') NOT NULL,
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `uk_payment_receipt` (`receipt_no`),
  KEY `idx_payment_customer` (`customer_id`),
  KEY `idx_payment_shop_date` (`shop_id`,`payment_date`),
  KEY `fk_payment_shift` (`shift_id`),
  KEY `fk_payment_employee` (`received_by_employee_id`),
  CONSTRAINT `fk_payment_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`customer_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_payment_employee` FOREIGN KEY (`received_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_payment_shift` FOREIGN KEY (`shift_id`) REFERENCES `cashier_shift` (`shift_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_payment_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_payment_amount` CHECK (`amount_paid` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment`
--

LOCK TABLES `payment` WRITE;
/*!40000 ALTER TABLE `payment` DISABLE KEYS */;
INSERT INTO `payment` VALUES
(1,'RCP-SMP-1001',1,1,1,7,'2026-12-18 09:25:00',200.00,'cash',NULL,'posted'),
(2,'RCP-SMP-1002',1,3,1,7,'2026-12-18 09:30:00',250.00,'ewallet','GCASH-1002','posted'),
(6,'RCP-SMP-1006',1,1,5,7,'2026-12-20 08:45:00',120.00,'cash',NULL,'posted'),
(9,'RCP-SMP-1018',1,3,5,7,'2026-12-20 16:10:00',160.00,'ewallet','MAYA-1018','posted'),
(10,'RCP-1797840045434',1,1,8,1,'2026-12-21 16:00:45',120.00,'cash',NULL,'posted'),
(11,'RCP-1797842893668',1,1,8,1,'2026-12-21 16:48:13',30.00,'cash',NULL,'posted'),
(12,'RCP-POLL-1025',1,1,8,1,'2026-12-21 16:48:49',50.00,'cash',NULL,'posted');
/*!40000 ALTER TABLE `payment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_allocation`
--

DROP TABLE IF EXISTS `payment_allocation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_allocation` (
  `allocation_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `payment_id` int(10) unsigned NOT NULL,
  `order_id` int(10) unsigned NOT NULL,
  `amount_applied` decimal(12,2) NOT NULL,
  PRIMARY KEY (`allocation_id`),
  UNIQUE KEY `uk_allocation_payment_order` (`payment_id`,`order_id`),
  KEY `idx_allocation_order` (`order_id`),
  CONSTRAINT `fk_allocation_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_allocation_payment` FOREIGN KEY (`payment_id`) REFERENCES `payment` (`payment_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_allocation_amount` CHECK (`amount_applied` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_allocation`
--

LOCK TABLES `payment_allocation` WRITE;
/*!40000 ALTER TABLE `payment_allocation` DISABLE KEYS */;
INSERT INTO `payment_allocation` VALUES
(1,1,1,200.00),
(2,2,2,250.00),
(6,6,6,120.00),
(9,9,18,160.00),
(10,10,24,120.00),
(11,11,25,30.00),
(12,12,25,50.00);
/*!40000 ALTER TABLE `payment_allocation` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_allocation_scope_ins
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
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `permission`
--

DROP TABLE IF EXISTS `permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `permission` (
  `permission_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `permission_code` varchar(60) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`permission_id`),
  UNIQUE KEY `uk_permission_code` (`permission_code`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permission`
--

LOCK TABLES `permission` WRITE;
/*!40000 ALTER TABLE `permission` DISABLE KEYS */;
INSERT INTO `permission` VALUES
(1,'customer.read','Read customer records'),
(2,'customer.write','Create or update customers'),
(3,'customer.read_own','Read own customer profile'),
(4,'order.create','Create laundry orders'),
(5,'order.update_status','Update order status'),
(6,'order.assign_machine','Assign machines to an order'),
(7,'order.read_own','Read own orders'),
(8,'payment.collect','Collect a payment'),
(9,'payment.void','Void a payment'),
(10,'refund.approve','Post a refund'),
(11,'shift.close','Close a cashier shift'),
(12,'inventory.receive','Receive supplier stock'),
(13,'inventory.consume','Consume stock for an order'),
(14,'inventory.adjust','Adjust or waste stock'),
(15,'inventory.transfer','Transfer stock between shops'),
(16,'role.manage','Manage roles and permissions'),
(17,'user.manage','Manage user accounts'),
(18,'audit.read','Read the audit log'),
(19,'delivery.complete','Complete an assigned delivery');
/*!40000 ALTER TABLE `permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refund`
--

DROP TABLE IF EXISTS `refund`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `refund` (
  `refund_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `payment_id` int(10) unsigned NOT NULL,
  `order_id` int(10) unsigned DEFAULT NULL,
  `shift_id` int(10) unsigned NOT NULL,
  `processed_by_employee_id` int(10) unsigned NOT NULL,
  `refund_date` datetime NOT NULL,
  `refund_amount` decimal(12,2) NOT NULL,
  `reason` varchar(255) NOT NULL,
  `status` enum('pending','posted','rejected') NOT NULL,
  PRIMARY KEY (`refund_id`),
  KEY `idx_refund_payment` (`payment_id`),
  KEY `idx_refund_order` (`order_id`),
  KEY `fk_refund_shift` (`shift_id`),
  KEY `fk_refund_employee` (`processed_by_employee_id`),
  CONSTRAINT `fk_refund_employee` FOREIGN KEY (`processed_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_refund_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_refund_payment` FOREIGN KEY (`payment_id`) REFERENCES `payment` (`payment_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_refund_shift` FOREIGN KEY (`shift_id`) REFERENCES `cashier_shift` (`shift_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_refund_amount` CHECK (`refund_amount` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refund`
--

LOCK TABLES `refund` WRITE;
/*!40000 ALTER TABLE `refund` DISABLE KEYS */;
INSERT INTO `refund` VALUES
(1,2,2,1,2,'2026-12-19 17:00:00',50.00,'One gown returned before cleaning','posted');
/*!40000 ALTER TABLE `refund` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_refund_rules_ins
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
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `role`
--

DROP TABLE IF EXISTS `role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `role` (
  `role_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `role_name` varchar(40) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `uk_role_name` (`role_name`),
  CONSTRAINT `chk_role_name` CHECK (`role_name` in ('admin','manager','cashier','attendant','driver','customer'))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role`
--

LOCK TABLES `role` WRITE;
/*!40000 ALTER TABLE `role` DISABLE KEYS */;
INSERT INTO `role` VALUES
(1,'admin','All shops, roles, and accounts'),
(2,'manager','Assigned shop operations'),
(3,'cashier','Customers, orders, and payments'),
(4,'attendant','Order processing and stock consume'),
(5,'driver','Assigned deliveries'),
(6,'customer','Own profile, orders, payments, complaints');
/*!40000 ALTER TABLE `role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permission`
--

DROP TABLE IF EXISTS `role_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permission` (
  `role_id` int(10) unsigned NOT NULL,
  `permission_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `idx_role_permission_permission` (`permission_id`),
  CONSTRAINT `fk_role_permission_permission` FOREIGN KEY (`permission_id`) REFERENCES `permission` (`permission_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_role_permission_role` FOREIGN KEY (`role_id`) REFERENCES `role` (`role_id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permission`
--

LOCK TABLES `role_permission` WRITE;
/*!40000 ALTER TABLE `role_permission` DISABLE KEYS */;
INSERT INTO `role_permission` VALUES
(1,1),
(1,2),
(1,3),
(1,4),
(1,5),
(1,6),
(1,7),
(1,8),
(1,9),
(1,10),
(1,11),
(1,12),
(1,13),
(1,14),
(1,15),
(1,16),
(1,17),
(1,18),
(1,19),
(2,1),
(2,2),
(2,4),
(2,5),
(2,6),
(2,8),
(2,9),
(2,10),
(2,11),
(2,12),
(2,13),
(2,14),
(2,15),
(2,17),
(2,18),
(2,19),
(3,1),
(3,2),
(3,4),
(3,5),
(3,8),
(3,10),
(3,11),
(4,4),
(4,5),
(4,6),
(4,13),
(4,14),
(5,19),
(6,3),
(6,7);
/*!40000 ALTER TABLE `role_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service`
--

DROP TABLE IF EXISTS `service`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `service` (
  `service_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `service_name` varchar(80) NOT NULL,
  `pricing_unit` enum('kg','piece','load') NOT NULL,
  `turnaround_hours` int(10) unsigned NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`service_id`),
  UNIQUE KEY `uk_service_name` (`service_name`),
  CONSTRAINT `chk_service_active` CHECK (`is_active` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service`
--

LOCK TABLES `service` WRITE;
/*!40000 ALTER TABLE `service` DISABLE KEYS */;
INSERT INTO `service` VALUES
(1,'Wash and fold','kg',24,1),
(2,'Dry clean','piece',48,1),
(3,'Ironing','piece',12,1),
(4,'Pickup and delivery','load',24,1),
(5,'Wash only','kg',12,1),
(6,'Dry only','kg',8,1),
(7,'Fold only','kg',6,1),
(8,'Stain treatment','piece',24,1),
(9,'Blanket wash','piece',36,1),
(10,'Comforter wash','piece',48,1),
(11,'Curtain wash','piece',48,1),
(12,'Shoe cleaning','piece',36,1),
(13,'Bag cleaning','piece',36,1),
(14,'Uniform press','piece',12,1),
(15,'Bedsheet set','piece',24,1),
(16,'Towel wash','kg',24,1),
(17,'Delicate wash','kg',36,1),
(18,'Express wash','kg',8,1),
(19,'Steam press','piece',12,1),
(20,'Alteration hem','piece',48,1);
/*!40000 ALTER TABLE `service` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_supply`
--

DROP TABLE IF EXISTS `service_supply`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_supply` (
  `service_id` int(10) unsigned NOT NULL,
  `item_id` int(10) unsigned NOT NULL,
  `qty_per_unit` decimal(12,3) NOT NULL,
  PRIMARY KEY (`service_id`,`item_id`),
  KEY `idx_service_supply_item` (`item_id`),
  CONSTRAINT `fk_service_supply_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_item` (`item_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_service_supply_service` FOREIGN KEY (`service_id`) REFERENCES `service` (`service_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_service_supply_qty` CHECK (`qty_per_unit` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_supply`
--

LOCK TABLES `service_supply` WRITE;
/*!40000 ALTER TABLE `service_supply` DISABLE KEYS */;
INSERT INTO `service_supply` VALUES
(1,1,0.100),
(1,3,0.050);
/*!40000 ALTER TABLE `service_supply` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shop`
--

DROP TABLE IF EXISTS `shop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `shop` (
  `shop_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `shop_code` varchar(20) NOT NULL,
  `shop_name` varchar(120) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `open_time` time NOT NULL DEFAULT '08:00:00',
  `close_time` time NOT NULL DEFAULT '17:00:00',
  `slot_minutes` int(10) unsigned NOT NULL DEFAULT 60,
  `slot_capacity` int(10) unsigned NOT NULL DEFAULT 4,
  PRIMARY KEY (`shop_id`),
  UNIQUE KEY `uk_shop_code` (`shop_code`),
  CONSTRAINT `chk_shop_active` CHECK (`is_active` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shop`
--

LOCK TABLES `shop` WRITE;
/*!40000 ALTER TABLE `shop` DISABLE KEYS */;
INSERT INTO `shop` VALUES
(1,'BNB-0001','FreshFolds Banaybanay','092932099023','Poblacion, Banaybanay Davao Oriental',1,'08:00:00','17:00:00',60,4);
/*!40000 ALTER TABLE `shop` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_shop_single_ins
BEFORE INSERT ON shop
FOR EACH ROW
BEGIN
  IF (SELECT COUNT(*) FROM shop) >= 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This system uses one laundry shop';
  END IF;
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `shop_service`
--

DROP TABLE IF EXISTS `shop_service`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `shop_service` (
  `shop_id` int(10) unsigned NOT NULL,
  `service_id` int(10) unsigned NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`shop_id`,`service_id`),
  KEY `idx_shop_service_service` (`service_id`),
  CONSTRAINT `fk_shop_service_service` FOREIGN KEY (`service_id`) REFERENCES `service` (`service_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_shop_service_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_shop_service_price` CHECK (`unit_price` >= 0),
  CONSTRAINT `chk_shop_service_active` CHECK (`is_active` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shop_service`
--

LOCK TABLES `shop_service` WRITE;
/*!40000 ALTER TABLE `shop_service` DISABLE KEYS */;
INSERT INTO `shop_service` VALUES
(1,1,40.00,1),
(1,2,125.00,1),
(1,3,25.00,1),
(1,4,80.00,1),
(1,5,30.00,1),
(1,6,25.00,1),
(1,7,15.00,1),
(1,8,50.00,1),
(1,9,180.00,1),
(1,10,220.00,1),
(1,11,160.00,1),
(1,12,90.00,1),
(1,13,110.00,1),
(1,14,30.00,1),
(1,15,70.00,1),
(1,16,35.00,1),
(1,17,55.00,1),
(1,18,60.00,1),
(1,19,35.00,1),
(1,20,80.00,1);
/*!40000 ALTER TABLE `shop_service` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shop_stock`
--

DROP TABLE IF EXISTS `shop_stock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `shop_stock` (
  `shop_id` int(10) unsigned NOT NULL,
  `item_id` int(10) unsigned NOT NULL,
  `qty_on_hand` decimal(12,3) NOT NULL DEFAULT 0.000,
  `reorder_level` decimal(12,3) NOT NULL DEFAULT 0.000,
  `unit_cost` decimal(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`shop_id`,`item_id`),
  KEY `idx_shop_stock_item` (`item_id`),
  CONSTRAINT `fk_shop_stock_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_item` (`item_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_shop_stock_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_shop_stock_qty` CHECK (`qty_on_hand` >= 0 and `reorder_level` >= 0 and `unit_cost` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shop_stock`
--

LOCK TABLES `shop_stock` WRITE;
/*!40000 ALTER TABLE `shop_stock` DISABLE KEYS */;
INSERT INTO `shop_stock` VALUES
(1,1,17.200,5.000,80.00),
(1,2,0.000,20.000,6.00),
(1,3,0.000,4.000,70.00);
/*!40000 ALTER TABLE `shop_stock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_movement`
--

DROP TABLE IF EXISTS `stock_movement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_movement` (
  `movement_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `shop_id` int(10) unsigned NOT NULL,
  `item_id` int(10) unsigned NOT NULL,
  `order_id` int(10) unsigned DEFAULT NULL,
  `order_service_id` int(10) unsigned DEFAULT NULL,
  `receipt_line_id` int(10) unsigned DEFAULT NULL,
  `transfer_line_id` int(10) unsigned DEFAULT NULL,
  `employee_id` int(10) unsigned NOT NULL,
  `approved_by_employee_id` int(10) unsigned DEFAULT NULL,
  `movement_type` enum('receipt','consume','adjust','waste','transfer_out','transfer_in') NOT NULL,
  `quantity` decimal(12,3) NOT NULL,
  `moved_at` datetime NOT NULL,
  `notes` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`movement_id`),
  KEY `idx_movement_shop_item_time` (`shop_id`,`item_id`,`moved_at`),
  KEY `idx_movement_order` (`order_id`),
  KEY `fk_movement_item` (`item_id`),
  KEY `fk_movement_order_service` (`order_service_id`),
  KEY `fk_movement_receipt_line` (`receipt_line_id`),
  KEY `fk_movement_transfer_line` (`transfer_line_id`),
  KEY `fk_movement_employee` (`employee_id`),
  KEY `fk_movement_approver` (`approved_by_employee_id`),
  CONSTRAINT `fk_movement_approver` FOREIGN KEY (`approved_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_movement_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_movement_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_item` (`item_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_movement_order` FOREIGN KEY (`order_id`) REFERENCES `laundry_order` (`order_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_movement_order_service` FOREIGN KEY (`order_service_id`) REFERENCES `order_service` (`order_service_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_movement_receipt_line` FOREIGN KEY (`receipt_line_id`) REFERENCES `stock_receipt_line` (`receipt_line_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_movement_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_movement_transfer_line` FOREIGN KEY (`transfer_line_id`) REFERENCES `stock_transfer_line` (`transfer_line_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_movement_qty` CHECK (`movement_type` = 'adjust' and `quantity` <> 0 or `movement_type` <> 'adjust' and `quantity` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_movement`
--

LOCK TABLES `stock_movement` WRITE;
/*!40000 ALTER TABLE `stock_movement` DISABLE KEYS */;
INSERT INTO `stock_movement` VALUES
(1,1,1,NULL,NULL,1,NULL,2,NULL,'receipt',20.000,'2026-12-17 14:05:00','Supplier receipt INV-7781'),
(6,1,1,1,1,NULL,NULL,12,NULL,'consume',0.500,'2026-12-18 10:40:00','Wash for SMP-1001'),
(7,1,1,6,6,NULL,NULL,12,NULL,'consume',0.300,'2026-12-20 09:15:00','Wash for SMP-1006'),
(8,1,1,NULL,NULL,NULL,1,2,NULL,'transfer_out',2.000,'2026-12-19 09:00:00','Transfer to Banaybanay');
/*!40000 ALTER TABLE `stock_movement` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_stock_movement_ins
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
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `stock_receipt`
--

DROP TABLE IF EXISTS `stock_receipt`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_receipt` (
  `receipt_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `shop_id` int(10) unsigned NOT NULL,
  `supplier_id` int(10) unsigned NOT NULL,
  `received_by_employee_id` int(10) unsigned NOT NULL,
  `received_at` datetime NOT NULL,
  `invoice_no` varchar(40) NOT NULL,
  `total_cost` decimal(12,2) NOT NULL,
  PRIMARY KEY (`receipt_id`),
  UNIQUE KEY `uk_receipt_supplier_invoice` (`supplier_id`,`invoice_no`),
  KEY `idx_receipt_shop` (`shop_id`),
  KEY `fk_receipt_employee` (`received_by_employee_id`),
  CONSTRAINT `fk_receipt_employee` FOREIGN KEY (`received_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_receipt_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_receipt_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `supplier` (`supplier_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_receipt_cost` CHECK (`total_cost` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_receipt`
--

LOCK TABLES `stock_receipt` WRITE;
/*!40000 ALTER TABLE `stock_receipt` DISABLE KEYS */;
INSERT INTO `stock_receipt` VALUES
(1,1,1,2,'2026-12-17 14:00:00','INV-7781',1600.00);
/*!40000 ALTER TABLE `stock_receipt` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_receipt_line`
--

DROP TABLE IF EXISTS `stock_receipt_line`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_receipt_line` (
  `receipt_line_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `receipt_id` int(10) unsigned NOT NULL,
  `item_id` int(10) unsigned NOT NULL,
  `quantity` decimal(12,3) NOT NULL,
  `unit_cost` decimal(12,2) NOT NULL,
  `line_total` decimal(12,2) NOT NULL,
  PRIMARY KEY (`receipt_line_id`),
  KEY `idx_receipt_line_receipt` (`receipt_id`),
  KEY `idx_receipt_line_item` (`item_id`),
  CONSTRAINT `fk_receipt_line_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_item` (`item_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_receipt_line_receipt` FOREIGN KEY (`receipt_id`) REFERENCES `stock_receipt` (`receipt_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_receipt_line_qty` CHECK (`quantity` > 0 and `unit_cost` >= 0 and `line_total` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_receipt_line`
--

LOCK TABLES `stock_receipt_line` WRITE;
/*!40000 ALTER TABLE `stock_receipt_line` DISABLE KEYS */;
INSERT INTO `stock_receipt_line` VALUES
(1,1,1,20.000,80.00,1600.00);
/*!40000 ALTER TABLE `stock_receipt_line` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_transfer`
--

DROP TABLE IF EXISTS `stock_transfer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_transfer` (
  `transfer_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `from_shop_id` int(10) unsigned NOT NULL,
  `to_shop_id` int(10) unsigned NOT NULL,
  `sent_by_employee_id` int(10) unsigned NOT NULL,
  `received_by_employee_id` int(10) unsigned DEFAULT NULL,
  `sent_at` datetime NOT NULL,
  `received_at` datetime DEFAULT NULL,
  `status` enum('sent','received','cancelled') NOT NULL,
  PRIMARY KEY (`transfer_id`),
  KEY `idx_transfer_from` (`from_shop_id`),
  KEY `idx_transfer_to` (`to_shop_id`),
  KEY `fk_transfer_sender` (`sent_by_employee_id`),
  KEY `fk_transfer_receiver` (`received_by_employee_id`),
  CONSTRAINT `fk_transfer_from` FOREIGN KEY (`from_shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_transfer_receiver` FOREIGN KEY (`received_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_transfer_sender` FOREIGN KEY (`sent_by_employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_transfer_to` FOREIGN KEY (`to_shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_transfer`
--

LOCK TABLES `stock_transfer` WRITE;
/*!40000 ALTER TABLE `stock_transfer` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_transfer` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_transfer_shops_ins
BEFORE INSERT ON stock_transfer
FOR EACH ROW
BEGIN
  IF NEW.from_shop_id = NEW.to_shop_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transfer shops must be different';
  END IF;
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `stock_transfer_line`
--

DROP TABLE IF EXISTS `stock_transfer_line`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_transfer_line` (
  `transfer_line_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `transfer_id` int(10) unsigned NOT NULL,
  `item_id` int(10) unsigned NOT NULL,
  `quantity` decimal(12,3) NOT NULL,
  PRIMARY KEY (`transfer_line_id`),
  KEY `idx_transfer_line_transfer` (`transfer_id`),
  KEY `fk_transfer_line_item` (`item_id`),
  CONSTRAINT `fk_transfer_line_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_item` (`item_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_transfer_line_transfer` FOREIGN KEY (`transfer_id`) REFERENCES `stock_transfer` (`transfer_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_transfer_line_qty` CHECK (`quantity` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_transfer_line`
--

LOCK TABLES `stock_transfer_line` WRITE;
/*!40000 ALTER TABLE `stock_transfer_line` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_transfer_line` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supplier`
--

DROP TABLE IF EXISTS `supplier`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier` (
  `supplier_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `email` varchar(120) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`supplier_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier`
--

LOCK TABLES `supplier` WRITE;
/*!40000 ALTER TABLE `supplier` DISABLE KEYS */;
INSERT INTO `supplier` VALUES
(1,'CleanSupply Co','09178881000','orders@cleansupply.example','Davao City');
/*!40000 ALTER TABLE `supplier` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_account`
--

DROP TABLE IF EXISTS `user_account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_account` (
  `user_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `role_id` int(10) unsigned NOT NULL,
  `employee_id` int(10) unsigned DEFAULT NULL,
  `customer_id` int(10) unsigned DEFAULT NULL,
  `username` varchar(60) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login` datetime DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_user_username` (`username`),
  UNIQUE KEY `uk_user_employee` (`employee_id`),
  UNIQUE KEY `uk_user_customer` (`customer_id`),
  KEY `idx_user_role` (`role_id`),
  CONSTRAINT `fk_user_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`customer_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_user_employee` FOREIGN KEY (`employee_id`) REFERENCES `employee` (`employee_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_user_role` FOREIGN KEY (`role_id`) REFERENCES `role` (`role_id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_user_active` CHECK (`is_active` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_account`
--

LOCK TABLES `user_account` WRITE;
/*!40000 ALTER TABLE `user_account` DISABLE KEYS */;
INSERT INTO `user_account` VALUES
(1,1,1,NULL,'fresh@fold','scrypt$e9cb6f49057fddbeba0b254ba3eb095d$a7766df0a85ff91b5e81ebe257917d0512af0e67fe2c29173041e29828611d79499d585a2a2187aed3bce14e806714e8869bd35cf68d66cf48eec7ca30acf8b2',1,'2026-12-26 10:25:26'),
(2,2,2,NULL,'banaybanay@freshfolds','scrypt$3e58025a3342d028e8e85f7f3161492e$6722e7e169a388b27011be751dd5b6e4bce7e43d0d76f0ab7bd27d683042563a231f699ca4aa607887ba13c3c7151ed4df86b875f0873d728e91c938dc31bbb4',1,'2026-12-26 23:50:27'),
(7,3,7,NULL,'cashier.banaybanay','scrypt$0f88c5303bac229af7bd1a94ccd230a0$3a50933f6749b65192eac40f92cbaa001963256fc46c03a33b22818bb5d2efef7b8578410a6145844873616c54f86b9e10394e22b41be138c998e708646c4067',1,'2026-12-26 10:23:48'),
(12,4,12,NULL,'attendant.banaybanay','scrypt$0f88c5303bac229af7bd1a94ccd230a0$3a50933f6749b65192eac40f92cbaa001963256fc46c03a33b22818bb5d2efef7b8578410a6145844873616c54f86b9e10394e22b41be138c998e708646c4067',1,'2026-12-21 13:33:26'),
(17,5,17,NULL,'driver.banaybanay','scrypt$0f88c5303bac229af7bd1a94ccd230a0$3a50933f6749b65192eac40f92cbaa001963256fc46c03a33b22818bb5d2efef7b8578410a6145844873616c54f86b9e10394e22b41be138c998e708646c4067',1,'2026-12-21 13:33:33'),
(22,6,NULL,1,'ana.customer','scrypt$51119b3e36e8ac2c318a3b77d38af32a$35c9f63360802542b74d24166794ab0a4a3ab9828e3dff048723e608e809ec833aef1bd51aa760ae83984af3bf0070589a3aa69405a852003a8ab6b1e475cf3a',1,'2026-12-21 22:34:37'),
(23,6,NULL,3,'carla.customer','scrypt$51119b3e36e8ac2c318a3b77d38af32a$35c9f63360802542b74d24166794ab0a4a3ab9828e3dff048723e608e809ec833aef1bd51aa760ae83984af3bf0070589a3aa69405a852003a8ab6b1e475cf3a',1,NULL),
(24,6,NULL,4,'diego.customer','scrypt$51119b3e36e8ac2c318a3b77d38af32a$35c9f63360802542b74d24166794ab0a4a3ab9828e3dff048723e608e809ec833aef1bd51aa760ae83984af3bf0070589a3aa69405a852003a8ab6b1e475cf3a',1,NULL),
(25,6,NULL,7,'gina.customer','scrypt$51119b3e36e8ac2c318a3b77d38af32a$35c9f63360802542b74d24166794ab0a4a3ab9828e3dff048723e608e809ec833aef1bd51aa760ae83984af3bf0070589a3aa69405a852003a8ab6b1e475cf3a',1,NULL);
/*!40000 ALTER TABLE `user_account` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_user_account_role_ins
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
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_user_account_role_upd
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
END 
*/;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Temporary table structure for view `v_customer_orders`
--

DROP TABLE IF EXISTS `v_customer_orders`;
/*!50001 DROP VIEW IF EXISTS `v_customer_orders`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `v_customer_orders` AS SELECT
 NULL AS `username`,
 NULL AS `customer_id`,
 NULL AS `order_id`,
 NULL AS `order_no`,
 NULL AS `shop_code`,
 NULL AS `order_date`,
 NULL AS `total_amount`,
 NULL AS `status` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `v_order_balance`
--

DROP TABLE IF EXISTS `v_order_balance`;
/*!50001 DROP VIEW IF EXISTS `v_order_balance`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `v_order_balance` AS SELECT
 NULL AS `order_id`,
 NULL AS `order_no`,
 NULL AS `shop_id`,
 NULL AS `customer_id`,
 NULL AS `total_amount`,
 NULL AS `amount_paid`,
 NULL AS `amount_refunded`,
 NULL AS `balance_due` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `v_role_permission`
--

DROP TABLE IF EXISTS `v_role_permission`;
/*!50001 DROP VIEW IF EXISTS `v_role_permission`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `v_role_permission` AS SELECT
 NULL AS `username`,
 NULL AS `role_name`,
 NULL AS `permission_code` */;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `vehicle`
--

DROP TABLE IF EXISTS `vehicle`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle` (
  `vehicle_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `shop_id` int(10) unsigned NOT NULL,
  `plate_number` varchar(20) NOT NULL,
  `vehicle_type` varchar(40) NOT NULL,
  `status` enum('available','on_trip','maintenance') NOT NULL,
  PRIMARY KEY (`vehicle_id`),
  UNIQUE KEY `uk_vehicle_plate` (`plate_number`),
  KEY `idx_vehicle_shop` (`shop_id`),
  CONSTRAINT `fk_vehicle_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop` (`shop_id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle`
--

LOCK TABLES `vehicle` WRITE;
/*!40000 ALTER TABLE `vehicle` DISABLE KEYS */;
INSERT INTO `vehicle` VALUES
(1,1,'DAV-1101','motorcycle','available');
/*!40000 ALTER TABLE `vehicle` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'laundry_shop'
--

--
-- Dumping routines for database 'laundry_shop'
--

--
-- Current Database: `laundry_shop`
--

USE `laundry_shop`;

--
-- Final view structure for view `v_customer_orders`
--

/*!50001 DROP VIEW IF EXISTS `v_customer_orders`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_customer_orders` AS select `u`.`username` AS `username`,`u`.`customer_id` AS `customer_id`,`o`.`order_id` AS `order_id`,`o`.`order_no` AS `order_no`,`s`.`shop_code` AS `shop_code`,`o`.`order_date` AS `order_date`,`o`.`total_amount` AS `total_amount`,`o`.`status` AS `status` from ((`user_account` `u` join `laundry_order` `o` on(`o`.`customer_id` = `u`.`customer_id`)) join `shop` `s` on(`s`.`shop_id` = `o`.`shop_id`)) where `u`.`customer_id` is not null */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_order_balance`
--

/*!50001 DROP VIEW IF EXISTS `v_order_balance`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_order_balance` AS select `o`.`order_id` AS `order_id`,`o`.`order_no` AS `order_no`,`o`.`shop_id` AS `shop_id`,`o`.`customer_id` AS `customer_id`,`o`.`total_amount` AS `total_amount`,coalesce(`paid`.`amount_paid`,0.00) AS `amount_paid`,coalesce(`ref`.`amount_refunded`,0.00) AS `amount_refunded`,`o`.`total_amount` - coalesce(`paid`.`amount_paid`,0.00) + coalesce(`ref`.`amount_refunded`,0.00) AS `balance_due` from ((`laundry_order` `o` left join (select `a`.`order_id` AS `order_id`,sum(`a`.`amount_applied`) AS `amount_paid` from (`payment_allocation` `a` join `payment` `p` on(`p`.`payment_id` = `a`.`payment_id`)) where `p`.`status` = 'posted' group by `a`.`order_id`) `paid` on(`paid`.`order_id` = `o`.`order_id`)) left join (select `r`.`order_id` AS `order_id`,sum(`r`.`refund_amount`) AS `amount_refunded` from `refund` `r` where `r`.`status` = 'posted' and `r`.`order_id` is not null group by `r`.`order_id`) `ref` on(`ref`.`order_id` = `o`.`order_id`)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_role_permission`
--

/*!50001 DROP VIEW IF EXISTS `v_role_permission`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_role_permission` AS select `u`.`username` AS `username`,`r`.`role_name` AS `role_name`,`p`.`permission_code` AS `permission_code` from (((`user_account` `u` join `role` `r` on(`r`.`role_id` = `u`.`role_id`)) join `role_permission` `rp` on(`rp`.`role_id` = `r`.`role_id`)) join `permission` `p` on(`p`.`permission_id` = `rp`.`permission_id`)) where `u`.`is_active` = 1 */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-29 21:18:15
