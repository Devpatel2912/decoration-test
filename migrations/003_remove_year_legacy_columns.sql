-- Remove legacy columns from years table
-- Created: 2026-02-22

ALTER TABLE years DROP COLUMN IF EXISTS description;
ALTER TABLE years DROP COLUMN IF EXISTS document_url;
