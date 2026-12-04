-- Complete Base Schema Migration
-- This migration creates the complete database schema matching dump-decorationdb1.sql
-- Created: 2025-10-02
-- Version: 1.0.0

-- ============================================================================
-- CUSTOM TYPES
-- ============================================================================

-- Create custom enum types
DO $$ BEGIN
    CREATE TYPE document_type AS ENUM ('image', 'pdf');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE tool_condition AS ENUM ('Good', 'Damaged', 'Missing');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'viewer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Event templates table
CREATE TABLE IF NOT EXISTS event_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Years table
CREATE TABLE IF NOT EXISTS years (
    id SERIAL PRIMARY KEY,
    year_name VARCHAR(10) NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    event_template_id INTEGER,
    has_design BOOLEAN NOT NULL DEFAULT FALSE,
    has_inventory BOOLEAN NOT NULL DEFAULT FALSE,
    has_costs BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT unique_year_per_template UNIQUE (year_name, event_template_id)
);

-- Events table
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    template_id INTEGER NOT NULL,
    year_id INTEGER NOT NULL,
    date DATE NOT NULL,
    location VARCHAR(255) NOT NULL,
    description TEXT,
    cover_image TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INVENTORY SYSTEM
-- ============================================================================

-- Inventory items table (main items table)
CREATE TABLE IF NOT EXISTS inventory_items (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category_id INTEGER NOT NULL,
    storage_location VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    item_image TEXT
);

-- Inventory stock table
CREATE TABLE IF NOT EXISTS inventory_stock (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    quantity_available NUMERIC(10,2) DEFAULT 0 NOT NULL,
    total_stock NUMERIC(10,2) DEFAULT 0
);

-- ============================================================================
-- CATEGORY-SPECIFIC TABLES
-- ============================================================================

-- Carpets table
CREATE TABLE IF NOT EXISTS carpets (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    size VARCHAR(100)
);

-- Fabric table
CREATE TABLE IF NOT EXISTS fabric (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    fabric_type VARCHAR(50),
    size VARCHAR(255)
);

-- Frame structures table
CREATE TABLE IF NOT EXISTS frame_structures (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    frame_type VARCHAR(50),
    dimensions VARCHAR(100)
);

-- Furniture table
CREATE TABLE IF NOT EXISTS furniture (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    dimensions VARCHAR(100),
    material VARCHAR(255)
);

-- Murti sets table
CREATE TABLE IF NOT EXISTS murti_sets (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    set_number VARCHAR(100),
    material VARCHAR(50),
    dimensions VARCHAR(100)
);

-- Stationery table
CREATE TABLE IF NOT EXISTS stationery (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    specifications VARCHAR(255)
);

-- Thermocol materials table
CREATE TABLE IF NOT EXISTS thermocol_materials (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL UNIQUE,
    thermocol_type VARCHAR(50),
    dimensions VARCHAR(100),
    density NUMERIC(10,2),
    thickness VARCHAR(255)
);

-- ============================================================================
-- TOOLS SYSTEM
-- ============================================================================

-- Tools table
CREATE TABLE IF NOT EXISTS tools (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    image_url TEXT,
    notes TEXT
);

-- Tool inventory table
CREATE TABLE IF NOT EXISTS tool_inventory (
    id SERIAL PRIMARY KEY,
    tool_id INTEGER NOT NULL UNIQUE,
    quantity_available INTEGER DEFAULT 0 NOT NULL,
    condition tool_condition DEFAULT 'Good'
);

-- ============================================================================
-- EVENT-RELATED TABLES
-- ============================================================================

-- Design images table
CREATE TABLE IF NOT EXISTS design_images (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL,
    image_url TEXT NOT NULL,
    notes TEXT,
    uploaded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Final decoration images table
CREATE TABLE IF NOT EXISTS final_decoration_images (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL,
    image_url TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Event cost items table
CREATE TABLE IF NOT EXISTS event_cost_items (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL,
    description TEXT,
    amount NUMERIC(10,2) NOT NULL,
    document_url TEXT,
    document_type document_type,
    uploaded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- ISSUANCE TABLES
-- ============================================================================

-- Material issuances table
CREATE TABLE IF NOT EXISTS material_issuances (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL,
    item_id INTEGER NOT NULL,
    quantity_issued NUMERIC(10,2) NOT NULL,
    notes TEXT,
    issued_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    transaction_type VARCHAR(10),
    CONSTRAINT material_issuances_transaction_type_check 
        CHECK (transaction_type IN ('IN', 'OUT'))
);

-- Tool issuances table
CREATE TABLE IF NOT EXISTS tool_issuances (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL,
    tool_id INTEGER NOT NULL,
    quantity_issued INTEGER NOT NULL,
    condition tool_condition DEFAULT 'Good',
    notes TEXT,
    issued_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT tool_issuances_event_id_tool_id_key UNIQUE (event_id, tool_id)
);

-- ============================================================================
-- MIGRATION TRACKING
-- ============================================================================

-- Schema migrations table
CREATE TABLE IF NOT EXISTS schema_migrations (
    id SERIAL PRIMARY KEY,
    migration_name VARCHAR(255) UNIQUE NOT NULL,
    executed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    checksum VARCHAR(64)
);

-- ============================================================================
-- FOREIGN KEY CONSTRAINTS
-- ============================================================================

-- Years table constraints
DO $$ BEGIN
    ALTER TABLE years ADD CONSTRAINT fk_years_event_template 
        FOREIGN KEY (event_template_id) REFERENCES event_templates(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Events table constraints
DO $$ BEGIN
    ALTER TABLE events ADD CONSTRAINT events_template_id_fkey 
        FOREIGN KEY (template_id) REFERENCES event_templates(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE events ADD CONSTRAINT events_year_id_fkey 
        FOREIGN KEY (year_id) REFERENCES years(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Inventory constraints
DO $$ BEGIN
    ALTER TABLE inventory_items ADD CONSTRAINT inventory_items_category_id_fkey 
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE inventory_stock ADD CONSTRAINT inventory_stock_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Category-specific table constraints
DO $$ BEGIN
    ALTER TABLE carpets ADD CONSTRAINT carpets_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE fabric ADD CONSTRAINT fabric_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE frame_structures ADD CONSTRAINT frame_structures_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE furniture ADD CONSTRAINT furniture_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE murti_sets ADD CONSTRAINT murti_sets_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE stationery ADD CONSTRAINT stationery_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE thermocol_materials ADD CONSTRAINT thermocol_materials_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Tool constraints
DO $$ BEGIN
    ALTER TABLE tool_inventory ADD CONSTRAINT tool_inventory_tool_id_fkey 
        FOREIGN KEY (tool_id) REFERENCES tools(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Event-related constraints
DO $$ BEGIN
    ALTER TABLE design_images ADD CONSTRAINT design_images_event_id_fkey 
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE final_decoration_images ADD CONSTRAINT final_decoration_images_event_id_fkey 
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE event_cost_items ADD CONSTRAINT event_cost_items_event_id_fkey 
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Issuance constraints
DO $$ BEGIN
    ALTER TABLE material_issuances ADD CONSTRAINT material_issuances_event_id_fkey 
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE material_issuances ADD CONSTRAINT material_issuances_item_id_fkey 
        FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE tool_issuances ADD CONSTRAINT tool_issuances_event_id_fkey 
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE tool_issuances ADD CONSTRAINT tool_issuances_tool_id_fkey 
        FOREIGN KEY (tool_id) REFERENCES tools(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_years_event_template_id 
    ON years USING btree (event_template_id);

CREATE INDEX IF NOT EXISTS idx_years_template_year 
    ON years USING btree (event_template_id, year_name);

CREATE INDEX IF NOT EXISTS idx_thermocol_materials_thickness 
    ON thermocol_materials USING btree (thickness);

CREATE INDEX IF NOT EXISTS idx_inventory_items_category_id 
    ON inventory_items USING btree (category_id);

CREATE INDEX IF NOT EXISTS idx_inventory_stock_item_id 
    ON inventory_stock USING btree (item_id);

CREATE INDEX IF NOT EXISTS idx_events_template_id 
    ON events USING btree (template_id);

CREATE INDEX IF NOT EXISTS idx_events_year_id 
    ON events USING btree (year_id);

CREATE INDEX IF NOT EXISTS idx_events_date 
    ON events USING btree (date);

CREATE INDEX IF NOT EXISTS idx_material_issuances_event_id 
    ON material_issuances USING btree (event_id);

CREATE INDEX IF NOT EXISTS idx_material_issuances_item_id 
    ON material_issuances USING btree (item_id);

CREATE INDEX IF NOT EXISTS idx_tool_issuances_event_id 
    ON tool_issuances USING btree (event_id);

CREATE INDEX IF NOT EXISTS idx_tool_issuances_tool_id 
    ON tool_issuances USING btree (tool_id);

CREATE INDEX IF NOT EXISTS idx_design_images_event_id 
    ON design_images USING btree (event_id);

CREATE INDEX IF NOT EXISTS idx_final_decoration_images_event_id 
    ON final_decoration_images USING btree (event_id);

CREATE INDEX IF NOT EXISTS idx_event_cost_items_event_id 
    ON event_cost_items USING btree (event_id);

-- ============================================================================
-- TABLE AND COLUMN COMMENTS
-- ============================================================================

-- Add table comments
COMMENT ON TABLE frame_structures IS 'Frame structures with type and dimensions only';
COMMENT ON TABLE furniture IS 'Furniture with dimensions only';

-- Add column comments
COMMENT ON COLUMN fabric.size IS 'Size of the fabric (e.g., 150x200cm, Standard, etc.)';
COMMENT ON COLUMN furniture.material IS 'Material used for the furniture (e.g., Wood, Metal, Plastic)';
COMMENT ON COLUMN thermocol_materials.thickness IS 'Thickness specification of the thermocol material';

-- ============================================================================
-- DEFAULT DATA
-- ============================================================================

-- Insert default categories
INSERT INTO categories (id, name) VALUES 
    (1, 'Furniture'),
    (2, 'Carpets'),
    (3, 'Fabric'),
    (4, 'Frame Structures'),
    (5, 'Murti Sets'),
    (6, 'Thermocol Materials'),
    (7, 'Stationery')
ON CONFLICT (name) DO NOTHING;

-- Update sequence to avoid conflicts
SELECT setval('categories_id_seq', COALESCE((SELECT MAX(id) FROM categories), 1));

-- ============================================================================
-- MIGRATION COMPLETION
-- ============================================================================

-- Record this migration as completed
INSERT INTO schema_migrations (migration_name, checksum) 
VALUES ('000_complete_base_schema.sql', 'base_schema_v1_0_0') 
ON CONFLICT (migration_name) DO NOTHING;