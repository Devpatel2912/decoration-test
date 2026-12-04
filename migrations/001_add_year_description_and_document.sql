-- Add description and document_url to years table
-- Created: 2026-02-22

-- Add description column if it doesn't exist
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='years' AND column_name='description') THEN
        ALTER TABLE years ADD COLUMN description TEXT;
    END IF;
END $$;

-- Add document_url column if it doesn't exist
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='years' AND column_name='document_url') THEN
        ALTER TABLE years ADD COLUMN document_url TEXT;
    END IF;
END $$;
