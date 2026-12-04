-- Migration: 002_create_truss_table.sql
-- Description: Migration to create truss table and add Truss category
-- Date: 2026-04-08

-- ============================================================================
-- MIGRATION CHANGES
-- ============================================================================

-- 1. Insert 'Truss' category (id = 8) safely
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM categories WHERE id = 8) THEN
        INSERT INTO categories (id, name) VALUES (8, 'Truss');
    ELSE
        -- Ensure the name is 'Truss' if the ID already exists
        UPDATE categories SET name = 'Truss' WHERE id = 8;
    END IF;
END $$;

-- 2. Create truss table
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'truss') THEN
        CREATE TABLE truss (
            id SERIAL PRIMARY KEY,
            item_id INTEGER NOT NULL,
            truss_type VARCHAR(255),
            length VARCHAR(255),
            material VARCHAR(255),
            load_capacity VARCHAR(255),
            created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_truss_item FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE
        );
    END IF;
END $$;

-- 3. Create index for item_id on truss table
CREATE INDEX IF NOT EXISTS idx_truss_item_id ON truss(item_id);

-- ============================================================================
-- ROLLBACK INSTRUCTIONS
-- ============================================================================
-- To rollback this migration:
-- 1. DROP TABLE IF EXISTS truss;
-- 2. DELETE FROM categories WHERE id = 8;
-- 3. DELETE FROM schema_migrations WHERE migration_name = '002_create_truss_table.sql';