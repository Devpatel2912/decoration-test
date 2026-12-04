-- Add year-level feature flags for UI yes/no choices
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'years' AND column_name = 'has_design'
    ) THEN
        ALTER TABLE years ADD COLUMN has_design BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'years' AND column_name = 'has_inventory'
    ) THEN
        ALTER TABLE years ADD COLUMN has_inventory BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'years' AND column_name = 'has_costs'
    ) THEN
        ALTER TABLE years ADD COLUMN has_costs BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;
END $$;
