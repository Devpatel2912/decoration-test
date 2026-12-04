import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Database Synchronization Utility
 * Handles database schema management, migrations, and data synchronization
 */
class DatabaseSync {
  constructor() {
    this.migrationsPath = path.join(__dirname, '..', 'migrations');
    this.backupPath = path.join(__dirname, '..', 'backups');
    this.ensureBackupDirectory();
  }

  /**
   * Ensure backup directory exists
   */
  ensureBackupDirectory() {
    if (!fs.existsSync(this.backupPath)) {
      fs.mkdirSync(this.backupPath, { recursive: true });
    }
  }

  /**
   * Test database connection
   */
  async testConnection() {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT NOW() as current_time, version() as db_version');
      console.log('✅ Database connection successful');
      console.log(`⏰ Server time: ${result.rows[0].current_time}`);
      console.log(`📊 Database version: ${result.rows[0].db_version}`);
      return true;
    } catch (error) {
      console.error('❌ Database connection failed:', error.message);
      return false;
    } finally {
      client.release();
    }
  }

  /**
   * Get all migration files
   */
  getMigrationFiles() {
    if (!fs.existsSync(this.migrationsPath)) {
      return [];
    }
    const files = fs.readdirSync(this.migrationsPath)
      .filter(file => file.endsWith('.sql') && !file.includes('TEMPLATE'))
      .sort();
    
    // Ensure base schema migration runs first
    const baseSchema = files.find(file => file.startsWith('000_complete_base_schema'));
    if (baseSchema) {
      const otherFiles = files.filter(file => !file.startsWith('000_complete_base_schema'));
      return [baseSchema, ...otherFiles];
    }
    
    return files;
  }

  /**
   * Create migrations tracking table
   */
  async createMigrationsTable() {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          id SERIAL PRIMARY KEY,
          migration_name VARCHAR(255) UNIQUE NOT NULL,
          executed_at TIMESTAMP DEFAULT NOW(),
          checksum VARCHAR(64)
        );
      `);
      console.log('✅ Migrations table created/verified');
    } catch (error) {
      console.error('❌ Failed to create migrations table:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get executed migrations
   */
  async getExecutedMigrations() {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT migration_name FROM schema_migrations ORDER BY executed_at');
      return result.rows.map(row => row.migration_name);
    } catch (error) {
      console.error('❌ Failed to get executed migrations:', error.message);
      return [];
    } finally {
      client.release();
    }
  }

  /**
   * Check if a migration should be skipped based on current database state
   */
  async shouldSkipMigration(migrationFile) {
    const client = await pool.connect();
    try {
      // Check for base schema migration
      if (migrationFile === '000_complete_base_schema.sql') {
        const result = await client.query(`
          SELECT COUNT(*) as table_count
          FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name IN ('users', 'events', 'inventory_items', 'categories')
        `);
        const tableCount = parseInt(result.rows[0].table_count);
        
        if (tableCount >= 4) {
          console.log(`⚠️ Base schema already applied (found ${tableCount}/4 key tables)`);
          return true;
        }
        return false;
      }
      
      // Skip old base schema if new one exists
      if (migrationFile === '001_create_base_schema.sql') {
        const result = await client.query(`
          SELECT migration_name FROM schema_migrations 
          WHERE migration_name = '000_complete_base_schema.sql'
        `);
        if (result.rows.length > 0) {
          console.log(`⚠️ Skipping old base schema (new base schema exists)`);
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.warn(`⚠️ Could not check migration state for ${migrationFile}:`, error.message);
      return false;
    } finally {
      client.release();
    }
  }

  /**
   * Execute a single migration
   */
  async executeMigration(migrationFile) {
    console.log(`🔄 Executing migration: ${migrationFile}`);
    
    // Check if migration should be skipped first
    const shouldSkip = await this.shouldSkipMigration(migrationFile);
    if (shouldSkip) {
      console.log(`⚠️ Migration skipped (already applied): ${migrationFile}`);
      console.log(`   Reason: Database schema already contains required changes`);
      
      // Record it as completed using a separate connection
      const recordClient = await pool.connect();
      try {
        const migrationPath = path.join(this.migrationsPath, migrationFile);
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        const crypto = await import('crypto');
        const checksum = crypto.createHash('sha256').update(migrationSQL).digest('hex');
        
        await recordClient.query(
          'INSERT INTO schema_migrations (migration_name, checksum) VALUES ($1, $2) ON CONFLICT (migration_name) DO NOTHING',
          [migrationFile, checksum]
        );
      } finally {
        recordClient.release();
      }
      return;
    }
    
    // Use a completely fresh connection for each migration
    const client = await pool.connect();
    try {
      const migrationPath = path.join(this.migrationsPath, migrationFile);
      const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
      
      // Calculate checksum
      const crypto = await import('crypto');
      const checksum = crypto.createHash('sha256').update(migrationSQL).digest('hex');
      
      // Execute migration with proper error handling
      await client.query('BEGIN');
      
      try {
        await client.query(migrationSQL);
        console.log(`✅ Migration completed: ${migrationFile}`);
        
        // Record migration as completed
        await client.query(
          'INSERT INTO schema_migrations (migration_name, checksum) VALUES ($1, $2) ON CONFLICT (migration_name) DO NOTHING',
          [migrationFile, checksum]
        );
        
        await client.query('COMMIT');
        
      } catch (migrationError) {
        // Always rollback first to clean up the transaction state
        await client.query('ROLLBACK');
        
        // Check if it's a "already exists" error or similar schema conflicts
        if (migrationError.message.includes('already exists') || 
            migrationError.message.includes('duplicate') ||
            migrationError.message.includes('relation') && migrationError.message.includes('already exists') ||
            migrationError.message.includes('column') && migrationError.message.includes('already exists') ||
            migrationError.message.includes('constraint') && migrationError.message.includes('already exists') ||
            migrationError.message.includes('index') && migrationError.message.includes('already exists')) {
          console.log(`⚠️ Migration skipped (already applied): ${migrationFile}`);
          console.log(`   Reason: ${migrationError.message}`);
          
          // Record migration as completed (even if skipped) using a separate connection
          const recordClient = await pool.connect();
          try {
            await recordClient.query(
              'INSERT INTO schema_migrations (migration_name, checksum) VALUES ($1, $2) ON CONFLICT (migration_name) DO NOTHING',
              [migrationFile, checksum]
            );
          } finally {
            recordClient.release();
          }
        } else {
          // Re-throw if it's a different error
          throw migrationError;
        }
      }
      
    } catch (error) {
      console.error(`❌ Migration failed: ${migrationFile}`, error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Run all pending migrations
   */
  async runMigrations() {
    console.log('🔄 Starting database migration process...');
    
    await this.createMigrationsTable();
    
    const migrationFiles = this.getMigrationFiles();
    const executedMigrations = await this.getExecutedMigrations();
    
    const pendingMigrations = migrationFiles.filter(
      file => !executedMigrations.includes(file)
    );
    
    if (pendingMigrations.length === 0) {
      console.log('✅ No pending migrations found');
      return;
    }
    
    console.log(`📋 Found ${pendingMigrations.length} pending migrations`);
    
    for (const migration of pendingMigrations) {
      try {
        await this.executeMigration(migration);
      } catch (error) {
        console.error(`❌ Migration ${migration} failed:`, error.message);
        // Continue with next migration instead of stopping
        console.log(`⚠️ Continuing with remaining migrations...`);
      }
    }
    
    console.log('🎉 Migration process completed');
  }

  /**
   * Create database backup
   */
  async createBackup(backupName = null) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = backupName || `backup_${timestamp}.sql`;
    const backupFilePath = path.join(this.backupPath, backupFileName);
    
    console.log(`🔄 Creating database backup: ${backupFileName}`);
    
    const client = await pool.connect();
    try {
      // Get all table names
      const tablesResult = await client.query(`
        SELECT tablename FROM pg_tables 
        WHERE schemaname = 'public' 
        ORDER BY tablename
      `);
      
      const tables = tablesResult.rows.map(row => row.tablename);
      
      let backupSQL = '-- Database Backup\n';
      backupSQL += `-- Created: ${new Date().toISOString()}\n`;
      backupSQL += `-- Database: ${process.env.DB_NAME || 'decorationdb1'}\n\n`;
      
      // Backup schema and data for each table
      for (const table of tables) {
        try {
          // Get table structure
          const structureResult = await client.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = $1 AND table_schema = 'public'
            ORDER BY ordinal_position
          `, [table]);
          
          backupSQL += `\n-- Table: ${table}\n`;
          backupSQL += `DROP TABLE IF EXISTS ${table} CASCADE;\n`;
          
          // Create table structure
          const columns = structureResult.rows.map(col => {
            let colDef = `${col.column_name} ${col.data_type}`;
            if (col.is_nullable === 'NO') colDef += ' NOT NULL';
            if (col.column_default) colDef += ` DEFAULT ${col.column_default}`;
            return colDef;
          }).join(',\n  ');
          
          backupSQL += `CREATE TABLE ${table} (\n  ${columns}\n);\n\n`;
          
          // Get table data
          const dataResult = await client.query(`SELECT * FROM ${table}`);
          if (dataResult.rows.length > 0) {
            backupSQL += `-- Data for table: ${table}\n`;
            for (const row of dataResult.rows) {
              const values = Object.values(row).map(val => 
                val === null ? 'NULL' : `'${val.toString().replace(/'/g, "''")}'`
              ).join(', ');
              backupSQL += `INSERT INTO ${table} VALUES (${values});\n`;
            }
          }
          backupSQL += '\n';
          
        } catch (tableError) {
          console.warn(`⚠️ Warning: Could not backup table ${table}:`, tableError.message);
          backupSQL += `-- Warning: Could not backup table ${table}: ${tableError.message}\n\n`;
        }
      }
      
      // Write backup file
      fs.writeFileSync(backupFilePath, backupSQL);
      console.log(`✅ Backup created: ${backupFilePath}`);
      
      return backupFilePath;
      
    } catch (error) {
      console.error('❌ Backup creation failed:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Restore database from backup
   */
  async restoreBackup(backupFilePath) {
    console.log(`🔄 Restoring database from: ${backupFilePath}`);
    
    if (!fs.existsSync(backupFilePath)) {
      throw new Error(`Backup file not found: ${backupFilePath}`);
    }
    
    const client = await pool.connect();
    try {
      const backupSQL = fs.readFileSync(backupFilePath, 'utf8');
      
      // Split SQL into individual statements
      const statements = backupSQL
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
      
      await client.query('BEGIN');
      
      for (const statement of statements) {
        if (statement.trim()) {
          await client.query(statement);
        }
      }
      
      await client.query('COMMIT');
      console.log('✅ Database restored successfully');
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Database restore failed:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Validate database schema
   */
  async validateSchema() {
    console.log('🔍 Validating database schema...');
    
    const client = await pool.connect();
    try {
      // Check if all required tables exist based on current database dump
      const requiredTables = [
        'users', 'events', 'event_templates', 'years',
        'inventory_items', 'inventory_stock', 'categories',
        'carpets', 'fabric', 'frame_structures', 'furniture',
        'murti_sets', 'stationery', 'thermocol_materials',
        'tools', 'tool_inventory', 'tool_issuances',
        'material_issuances', 'design_images', 'final_decoration_images',
        'event_cost_items', 'schema_migrations'
      ];
      
      const existingTables = await client.query(`
        SELECT tablename FROM pg_tables 
        WHERE schemaname = 'public'
      `);
      
      const tableNames = existingTables.rows.map(row => row.tablename);
      const missingTables = requiredTables.filter(table => !tableNames.includes(table));
      
      if (missingTables.length > 0) {
        console.warn(`⚠️ Missing tables: ${missingTables.join(', ')}`);
        return false;
      }
      
      // Check table structures and key constraints
      for (const table of requiredTables) {
        const columns = await client.query(`
          SELECT column_name, data_type, is_nullable, column_default
          FROM information_schema.columns 
          WHERE table_name = $1 AND table_schema = 'public'
          ORDER BY ordinal_position
        `, [table]);
        
        console.log(`✅ Table ${table}: ${columns.rows.length} columns`);
        
        // Validate key tables have expected structure
        if (table === 'inventory_items') {
          const requiredColumns = ['id', 'name', 'category_id', 'storage_location', 'notes', 'created_at', 'item_image'];
          const existingColumns = columns.rows.map(col => col.column_name);
          const missingColumns = requiredColumns.filter(col => !existingColumns.includes(col));
          if (missingColumns.length > 0) {
            console.warn(`⚠️ Table ${table} missing columns: ${missingColumns.join(', ')}`);
          }
        }
        
        if (table === 'inventory_stock') {
          const requiredColumns = ['id', 'item_id', 'quantity_available', 'total_stock'];
          const existingColumns = columns.rows.map(col => col.column_name);
          const missingColumns = requiredColumns.filter(col => !existingColumns.includes(col));
          if (missingColumns.length > 0) {
            console.warn(`⚠️ Table ${table} missing columns: ${missingColumns.join(', ')}`);
          }
        }
      }
      
      // Check for custom types
      const customTypes = await client.query(`
        SELECT typname FROM pg_type 
        WHERE typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
        AND typtype = 'e'
      `);
      
      const expectedTypes = ['document_type', 'tool_condition', 'user_role'];
      const existingTypes = customTypes.rows.map(row => row.typname);
      const missingTypes = expectedTypes.filter(type => !existingTypes.includes(type));
      
      if (missingTypes.length > 0) {
        console.warn(`⚠️ Missing custom types: ${missingTypes.join(', ')}`);
      } else {
        console.log(`✅ Custom types: ${existingTypes.join(', ')}`);
      }
      
      console.log('✅ Schema validation completed');
      return true;
      
    } catch (error) {
      console.error('❌ Schema validation failed:', error.message);
      return false;
    } finally {
      client.release();
    }
  }

  /**
   * Get database statistics
   */
  async getDatabaseStats() {
    const client = await pool.connect();
    try {
      const stats = {};
      
      // Get table sizes
      const tableSizes = await client.query(`
        SELECT 
          schemaname,
          tablename,
          pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
        FROM pg_tables 
        WHERE schemaname = 'public'
        ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
      `);
      
      stats.tableSizes = tableSizes.rows;
      
      // Get row counts for each table
      const tables = tableSizes.rows.map(row => row.tablename);
      stats.rowCounts = {};
      
      for (const table of tables) {
        const countResult = await client.query(`SELECT COUNT(*) as count FROM ${table}`);
        stats.rowCounts[table] = parseInt(countResult.rows[0].count);
      }
      
      // Get database size
      const dbSize = await client.query(`
        SELECT pg_size_pretty(pg_database_size(current_database())) as database_size
      `);
      stats.databaseSize = dbSize.rows[0].database_size;
      
      return stats;
      
    } catch (error) {
      console.error('❌ Failed to get database stats:', error.message);
      return null;
    } finally {
      client.release();
    }
  }

  /**
   * Mark existing migrations as completed (useful for initial setup)
   */
  async markMigrationsAsCompleted() {
    console.log('🔄 Marking existing migrations as completed...');
    
    await this.createMigrationsTable();
    
    const migrationFiles = this.getMigrationFiles();
    const executedMigrations = await this.getExecutedMigrations();
    
    const unrecordedMigrations = migrationFiles.filter(
      file => !executedMigrations.includes(file)
    );
    
    if (unrecordedMigrations.length === 0) {
      console.log('✅ All migrations already recorded');
      return;
    }
    
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      for (const migration of unrecordedMigrations) {
        const migrationPath = path.join(this.migrationsPath, migration);
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        // Calculate checksum
        const crypto = await import('crypto');
        const checksum = crypto.createHash('sha256').update(migrationSQL).digest('hex');
        
        // Mark as completed without executing
        await client.query(
          'INSERT INTO schema_migrations (migration_name, checksum) VALUES ($1, $2) ON CONFLICT (migration_name) DO NOTHING',
          [migration, checksum]
        );
        
        console.log(`✅ Marked as completed: ${migration}`);
      }
      
      await client.query('COMMIT');
      console.log(`🎉 Marked ${unrecordedMigrations.length} migrations as completed`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Failed to mark migrations as completed:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Reset migration tracking (useful for development)
   */
  async resetMigrationTracking() {
    console.log('🔄 Resetting migration tracking...');
    
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      // Clear all migration records
      await client.query('DELETE FROM schema_migrations');
      console.log('✅ Migration tracking reset');
      
      await client.query('COMMIT');
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Failed to reset migration tracking:', error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Full database synchronization
   */
  async syncDatabase(options = {}) {
    console.log('🔄 Starting full database synchronization...');
    
    const {
      createBackup = true,
      runMigrations = true,
      validateSchema = true,
      showStats = true
    } = options;
    
    try {
      // Test connection
      const connected = await this.testConnection();
      if (!connected) {
        throw new Error('Database connection failed');
      }
      
      // Create backup if requested
      if (createBackup) {
        await this.createBackup();
      }
      
      // Run migrations if requested
      if (runMigrations) {
        await this.runMigrations();
      }
      
      // Validate schema if requested
      if (validateSchema) {
        const isValid = await this.validateSchema();
        if (!isValid) {
          console.warn('⚠️ Schema validation failed - some tables may be missing');
        }
      }
      
      // Show statistics if requested
      if (showStats) {
        const stats = await this.getDatabaseStats();
        if (stats) {
          console.log('\n📊 Database Statistics:');
          console.log(`💾 Database size: ${stats.databaseSize}`);
          console.log('📋 Table row counts:');
          Object.entries(stats.rowCounts).forEach(([table, count]) => {
            console.log(`  ${table}: ${count} rows`);
          });
        }
      }
      
      console.log('🎉 Database synchronization completed successfully');
      
    } catch (error) {
      console.error('❌ Database synchronization failed:', error.message);
      throw error;
    }
  }
}

export default DatabaseSync;
