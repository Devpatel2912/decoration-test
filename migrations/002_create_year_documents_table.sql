-- Create year_documents table for multiple files and descriptions per year
-- Created: 2026-02-22

CREATE TABLE IF NOT EXISTS year_documents (
    id SERIAL PRIMARY KEY,
    year_id INTEGER NOT NULL,
    description TEXT,
    file_url TEXT NOT NULL,
    uploaded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_year_documents_year FOREIGN KEY (year_id) REFERENCES years(id) ON DELETE CASCADE
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_year_documents_year_id ON year_documents(year_id);

-- Optional: Remove the columns we added to the years table if we want to keep it clean
-- ALTER TABLE years DROP COLUMN IF EXISTS description;
-- ALTER TABLE years DROP COLUMN IF EXISTS document_url;
