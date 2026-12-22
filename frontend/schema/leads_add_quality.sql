-- Adds lead-quality columns for the quality gate middleware.
-- Run from repo root:
--   wrangler d1 execute jersey-girls-leads --remote --file=frontend/schema/leads_add_quality.sql

ALTER TABLE leads ADD COLUMN quality_flags TEXT;       -- JSON array, e.g. '["duplicate_email","fast_submit"]'
ALTER TABLE leads ADD COLUMN qualified     INTEGER NOT NULL DEFAULT 1;  -- 1 = clean, 0 = suppressed from Ads

-- All existing rows are presumed qualified (no historical flags).
UPDATE leads SET qualified = 1 WHERE qualified IS NULL;

-- Fast filter for offline Google Ads conversion upload: WHERE qualified = 1
CREATE INDEX IF NOT EXISTS idx_leads_qualified ON leads(qualified);

-- Supports duplicate-GCLID detection without a full-table scan.
CREATE INDEX IF NOT EXISTS idx_leads_gclid ON leads(json_extract(extra, '$.gclid'));
