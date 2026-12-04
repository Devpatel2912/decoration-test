# Database Migration System Guide

This guide explains how to use the updated migration system that now matches your `dump-decorationdb1.sql` database structure.

## Overview

The migration system has been completely updated to work with your current database structure. It includes:

- **Base Migration**: `000_complete_base_schema.sql` - Complete database schema matching your dump
- **Migration Templates**: For creating new migrations easily
- **Smart Migration Detection**: Automatically handles existing database structures
- **Migration Tools**: Scripts to create and manage migrations

## Migration Files Structure

```
migrations/
├── 000_complete_base_schema.sql    # Base schema (matches your dump)
├── 001_create_base_schema.sql      # Old base schema (will be skipped)
├── add_total_stock_column.sql      # Existing migrations
├── MIGRATION_TEMPLATE.sql          # Template for new migrations
└── [future migrations...]          # Your new migrations
```

## Quick Start

### 1. For Fresh Database Setup

```bash
# Run all migrations (including base schema)
node scripts/sync-database.js migrate

# Or run full sync
node scripts/sync-database.js sync
```

### 2. For Existing Database

```bash
# The system will automatically detect existing tables and skip base schema
node scripts/sync-database.js migrate
```

### 3. Create New Migration

```bash
# Create a new migration
node scripts/create-migration.js "add_user_preferences"

# List existing migrations
node scripts/create-migration.js list
```

## Migration System Features

### ✅ Smart Detection
- Automatically detects if base schema is already applied
- Skips migrations that are already applied
- Handles conflicts gracefully

### ✅ Base Schema Migration
The `000_complete_base_schema.sql` includes:
- All 23 tables from your database dump
- Custom PostgreSQL types (`document_type`, `tool_condition`, `user_role`)
- All foreign key relationships
- Indexes for performance
- Table and column comments
- Default data (categories)

### ✅ Migration Templates
- Pre-built template with best practices
- Automatic numbering system
- Safety checks included
- Rollback documentation

## Creating New Migrations

### Step 1: Generate Migration File

```bash
node scripts/create-migration.js "your_migration_name"
```

This creates a new file like `002_your_migration_name.sql` with:
- Proper sequential numbering
- Template structure
- Placeholder replacements
- Safety checks

### Step 2: Edit Migration File

Open the generated file and add your changes in the "MIGRATION CHANGES" section:

```sql
-- ============================================================================
-- MIGRATION CHANGES
-- ============================================================================

-- Example: Add new column
ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 1;

-- Example: Create new table
CREATE TABLE IF NOT EXISTS user_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    preference_key VARCHAR(100) NOT NULL,
    preference_value TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_preferences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Example: Create index
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);
```

### Step 3: Test Migration

```bash
# Test the migration
node scripts/sync-database.js migrate

# Validate the result
node scripts/sync-database.js validate
```

## Migration Best Practices

### ✅ Always Use Safety Checks

```sql
-- Check if table exists
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'new_table') THEN
        CREATE TABLE new_table (...);
    END IF;
END $$;

-- Check if column exists
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'existing_table' AND column_name = 'new_column') THEN
        ALTER TABLE existing_table ADD COLUMN new_column VARCHAR(255);
    END IF;
END $$;
```

### ✅ Use Proper Constraints

```sql
-- Add foreign key with error handling
DO $$ BEGIN
    ALTER TABLE child_table ADD CONSTRAINT fk_constraint_name 
        FOREIGN KEY (parent_id) REFERENCES parent_table(id) ON DELETE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
```

### ✅ Create Indexes for Performance

```sql
-- Create index if not exists
CREATE INDEX IF NOT EXISTS idx_table_column ON table_name USING btree (column_name);
```

### ✅ Handle Data Migration

```sql
-- Insert default data safely
INSERT INTO categories (name, description) VALUES 
    ('New Category', 'Description')
ON CONFLICT (name) DO NOTHING;

-- Update existing data with conditions
UPDATE inventory_items 
SET storage_location = 'Warehouse A' 
WHERE storage_location IS NULL;
```

## Migration Commands

### Available Commands

```bash
# Run all pending migrations
node scripts/sync-database.js migrate

# Create new migration
node scripts/create-migration.js "migration_name"

# List existing migrations
node scripts/create-migration.js list

# Full database sync (backup + migrate + validate)
node scripts/sync-database.js sync

# Validate database schema
node scripts/sync-database.js validate

# Mark existing migrations as completed (for setup)
node scripts/sync-database.js mark-completed
```

### Migration Options

```bash
# Run sync without migrations
node scripts/sync-database.js sync --no-migrations

# Run sync without backup
node scripts/sync-database.js sync --no-backup

# Run sync without validation
node scripts/sync-database.js sync --no-validation
```

## Common Migration Scenarios

### 1. Add New Column

```sql
-- Migration: 002_add_priority_to_inventory.sql
ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 1;

-- Add index if needed
CREATE INDEX IF NOT EXISTS idx_inventory_items_priority ON inventory_items(priority);
```

### 2. Create New Table

```sql
-- Migration: 003_create_user_sessions.sql
CREATE TABLE IF NOT EXISTS user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    session_token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(session_token);
```

### 3. Modify Existing Column

```sql
-- Migration: 004_extend_description_length.sql
ALTER TABLE inventory_items ALTER COLUMN notes TYPE TEXT;
```

### 4. Add New Relationship

```sql
-- Migration: 005_add_supplier_to_inventory.sql

-- Create suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    contact_info TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add supplier_id to inventory_items
ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS supplier_id INTEGER;

-- Add foreign key constraint
DO $$ BEGIN
    ALTER TABLE inventory_items ADD CONSTRAINT fk_inventory_items_supplier 
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
```

## Troubleshooting

### Common Issues

1. **Migration Already Applied**
   ```
   ⚠️ Migration skipped (already applied): 002_add_column.sql
   ```
   This is normal - the system detected the changes are already in place.

2. **Table Already Exists**
   ```
   ERROR: relation "table_name" already exists
   ```
   Use `CREATE TABLE IF NOT EXISTS` or add safety checks.

3. **Column Already Exists**
   ```
   ERROR: column "column_name" of relation "table_name" already exists
   ```
   Use `ADD COLUMN IF NOT EXISTS` or add safety checks.

### Debug Migration Issues

```bash
# Check migration status
node scripts/sync-database.js validate

# View database statistics
node scripts/sync-database.js stats

# Test database connection
node scripts/sync-database.js test
```

## Migration Rollback

While the system doesn't have automatic rollback, each migration template includes rollback instructions:

```sql
-- ============================================================================
-- ROLLBACK INSTRUCTIONS
-- ============================================================================
-- To rollback this migration:
-- 1. DROP TABLE new_table;
-- 2. ALTER TABLE existing_table DROP COLUMN new_column;
-- 3. DELETE FROM schema_migrations WHERE migration_name = '002_migration_name.sql';
```

For manual rollback:
1. Execute the rollback SQL commands
2. Remove the migration record from `schema_migrations` table
3. Test the database state

## Advanced Usage

### Custom Migration Checks

You can add custom logic to check if a migration should be skipped:

```sql
-- Check if specific data exists
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM categories WHERE name = 'New Category') THEN
        INSERT INTO categories (name) VALUES ('New Category');
    END IF;
END $$;
```

### Data Migration with Validation

```sql
-- Migrate data with validation
DO $$ 
DECLARE
    record_count INTEGER;
BEGIN
    -- Perform data migration
    UPDATE inventory_items SET category_id = 1 WHERE category_id IS NULL;
    
    -- Validate the migration
    SELECT COUNT(*) INTO record_count FROM inventory_items WHERE category_id IS NULL;
    
    IF record_count > 0 THEN
        RAISE EXCEPTION 'Data migration failed: % records still have NULL category_id', record_count;
    END IF;
    
    RAISE NOTICE 'Data migration completed successfully';
END $$;
```

## Summary

The migration system is now fully aligned with your database structure and provides:

- ✅ **Complete Base Schema**: Matches your `dump-decorationdb1.sql` exactly
- ✅ **Smart Detection**: Automatically handles existing databases
- ✅ **Easy Migration Creation**: Templates and helper scripts
- ✅ **Safety Features**: Conflict detection and graceful handling
- ✅ **Best Practices**: Built-in safety checks and patterns

You can now easily manage database changes through migrations while maintaining compatibility with your existing database structure.
