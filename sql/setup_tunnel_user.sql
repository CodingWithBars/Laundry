-- Least-privilege MySQL user for the Vercel Customer Web Portal (Option B: Local XAMPP + Tunnel).
-- Run this in phpMyAdmin (SQL tab) as root on your local XAMPP server.
--
-- IMPORTANT: Replace CHANGE_ME_STRONG_PASSWORD with a long random password
-- before running, and put the exact same password in Vercel env var MYSQL_PASSWORD.

CREATE USER IF NOT EXISTS 'freshfold_web'@'%' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';
CREATE USER IF NOT EXISTS 'freshfold_web'@'localhost' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';

-- Grant only read/insert/update on laundry_shop (no DROP, ALTER, DELETE, GRANT, or other DBs).
GRANT SELECT, INSERT, UPDATE ON laundry_shop.* TO 'freshfold_web'@'%';
GRANT SELECT, INSERT, UPDATE ON laundry_shop.* TO 'freshfold_web'@'localhost';

FLUSH PRIVILEGES;

-- Optional verification:
-- SHOW GRANTS FOR 'freshfold_web'@'%';
