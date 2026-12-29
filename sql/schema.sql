-- ============================================================
-- ENERGY SUPPORT — Contact form database schema
-- Import this once via phpMyAdmin (Hostinger hPanel → Databases
-- → phpMyAdmin → select your database → Import tab) before using
-- the site's contact form / admin panel.
-- ============================================================

CREATE TABLE IF NOT EXISTS contact_messages (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  company       VARCHAR(150) DEFAULT NULL,
  email         VARCHAR(190) NOT NULL,
  role          VARCHAR(120) DEFAULT NULL,
  message       TEXT NOT NULL,
  status        ENUM('new','read') NOT NULL DEFAULT 'new',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(100) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The first admin user is NOT included in this file (no login data in the repository).
-- After importing, create it yourself, for example in phpMyAdmin → SQL:
--   1) generate a bcrypt hash of your chosen password, e.g.
--        php -r "echo password_hash('YOUR_STRONG_PASSWORD', PASSWORD_BCRYPT);"
--   2) run:
--        INSERT INTO admin_users (username, password_hash)
--        VALUES ('YOUR_ADMIN_USERNAME', 'PASTE_THE_BCRYPT_HASH_HERE');

CREATE TABLE IF NOT EXISTS site_visits (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  page          VARCHAR(30) NOT NULL,
  visitor_id    VARCHAR(64) NULL,
  visited_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_visited_at (visited_at),
  INDEX idx_page (page),
  INDEX idx_visitor_id (visitor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
