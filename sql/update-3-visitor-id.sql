-- ============================================================
-- ADD-ON: distinguishes unique visitors from raw page views, so
-- the "Views Today" card on the Analytics page counts one per
-- DEVICE instead of one per PAGE LOADED. Run this once via
-- phpMyAdmin → SQL tab (select your database first). This only
-- adds a column to the existing site_visits table — nothing else
-- is touched, and rows logged before this runs simply have no
-- visitor_id (they're still counted in "Total Page Views").
-- ============================================================

ALTER TABLE site_visits
  ADD COLUMN IF NOT EXISTS visitor_id VARCHAR(64) NULL AFTER page,
  ADD INDEX IF NOT EXISTS idx_visitor_id (visitor_id);
