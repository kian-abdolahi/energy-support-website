-- ============================================================
-- ADD-ON: brute-force login protection
-- Run this once via phpMyAdmin → SQL tab (select your database
-- first). This only ADDS a new table — it does not touch
-- contact_messages or admin_users, so nothing existing is
-- affected.
-- ============================================================

CREATE TABLE IF NOT EXISTS login_attempts (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip_address    VARCHAR(45) NOT NULL,
  attempted_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ip_time (ip_address, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
