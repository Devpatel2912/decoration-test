-- Change year_id to event_id in year_documents table
-- Created: 2026-02-22

-- Rename column
ALTER TABLE year_documents RENAME COLUMN year_id TO event_id;

-- Update foreign key constraint
ALTER TABLE year_documents DROP CONSTRAINT IF EXISTS fk_year_documents_year;
ALTER TABLE year_documents ADD CONSTRAINT fk_year_documents_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;

-- Update index
DROP INDEX IF EXISTS idx_year_documents_year_id;
CREATE INDEX IF NOT EXISTS idx_year_documents_event_id ON year_documents(event_id);
