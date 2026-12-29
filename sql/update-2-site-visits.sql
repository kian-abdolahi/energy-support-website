-- ============================================================
-- ADD-ON: real server-side visit tracking (for the Analytics
-- page charts — visits by hour of day, visits by day, visits
-- by page). Run this once via phpMyAdmin → SQL tab (select your
-- database first). This only ADDS a new table — it does not
-- touch contact_messages, admin_users, or login_attempts, so
-- nothing existing is affected.
-- ============================================================

CREATE TABLE IF NOT EXISTS site_visits (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  page          VARCHAR(30) NOT NULL,
  visited_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_visited_at (visited_at),
  INDEX idx_page (page)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
