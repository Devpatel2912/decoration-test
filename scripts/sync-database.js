#!/usr/bin/env node

import DatabaseSync from '../utils/databaseSync.js';
import { testConnection } from '../config/db.js';

/**
 * Database Synchronization Script
 * Command-line interface for database operations
 */

const sync = new DatabaseSync();

// Command line argument parsing
const args = process.argv.slice(2);
const command = args[0];
const options = args.slice(1);

// Help text
const showHelp = () => {
  console.log(`
🔄 Database Synchronization Tool

Usage: node scripts/sync-database.js <command> [options]

Commands:
  sync                    - Full database synchronization (default)
  migrate                 - Run pending migrations only
  mark-completed          - Mark existing migrations as completed (for initial setup)
  reset-migrations        - Reset migration tracking (for development)
  backup [name]           - Create database backup
  restore <file>          - Restore database from backup
  validate                - Validate database schema
  stats                   - Show database statistics
  test                    - Test database connection
  help                    - Show this help message

Options:
  --no-backup            - Skip backup creation during sync
  --no-migrations        - Skip migrations during sync
  --no-validation        - Skip schema validation during sync
  --no-stats             - Skip statistics display during sync

Examples:
  node scripts/sync-database.js sync
  node scripts/sync-database.js backup my-backup
  node scripts/sync-database.js restore backups/backup_2024-01-15.sql
  node scripts/sync-database.js migrate
  node scripts/sync-database.js validate
  node scripts/sync-database.js stats
  node scripts/sync-database.js test

Environment Variables:
  DATABASE_URL           - Full database connection string
  DB_HOST               - Database host (default: localhost)
  DB_PORT               - Database port (default: 5432)
  DB_NAME               - Database name (default: decorationdb1)
  DB_USER               - Database user (default: postgres)
  DB_PASSWORD           - Database password (default: postgres)
`);
};

// Parse options
const parseOptions = (options) => {
  const parsed = {
    createBackup: !options.includes('--no-backup'),
    runMigrations: !options.includes('--no-migrations'),
    validateSchema: !options.includes('--no-validation'),
    showStats: !options.includes('--no-stats')
  };
  return parsed;
};

// Main execution
const main = async () => {
  try {
    console.log('🚀 Database Synchronization Tool');
    console.log('================================\n');

    switch (command) {
      case 'sync':
      case undefined:
        console.log('🔄 Running full database synchronization...');
        const syncOptions = parseOptions(options);
        await sync.syncDatabase(syncOptions);
        break;

      case 'migrate':
        console.log('🔄 Running database migrations...');
        await sync.runMigrations();
        break;

      case 'mark-completed':
        console.log('🔄 Marking existing migrations as completed...');
        await sync.markMigrationsAsCompleted();
        break;

      case 'reset-migrations':
        console.log('🔄 Resetting migration tracking...');
        await sync.resetMigrationTracking();
        break;

      case 'backup':
        const backupName = options[0] || null;
        console.log('🔄 Creating database backup...');
        const backupPath = await sync.createBackup(backupName);
        console.log(`✅ Backup created: ${backupPath}`);
        break;

      case 'restore':
        const restoreFile = options[0];
        if (!restoreFile) {
          console.error('❌ Please provide backup file path');
          console.log('Usage: node scripts/sync-database.js restore <backup-file>');
          process.exit(1);
        }
        console.log('🔄 Restoring database from backup...');
        await sync.restoreBackup(restoreFile);
        break;

      case 'validate':
        console.log('🔍 Validating database schema...');
        const isValid = await sync.validateSchema();
        if (isValid) {
          console.log('✅ Schema validation passed');
        } else {
          console.log('❌ Schema validation failed');
          process.exit(1);
        }
        break;

      case 'stats':
        console.log('📊 Getting database statistics...');
        const stats = await sync.getDatabaseStats();
        if (stats) {
          console.log(`\n💾 Database size: ${stats.databaseSize}`);
          console.log('\n📋 Table row counts:');
          Object.entries(stats.rowCounts).forEach(([table, count]) => {
            console.log(`  ${table}: ${count} rows`);
          });
          console.log('\n📏 Table sizes:');
          stats.tableSizes.forEach(table => {
            console.log(`  ${table.tablename}: ${table.size}`);
          });
        } else {
          console.log('❌ Failed to get database statistics');
          process.exit(1);
        }
        break;

      case 'test':
        console.log('🔍 Testing database connection...');
        const connected = await sync.testConnection();
        if (connected) {
          console.log('✅ Database connection successful');
        } else {
          console.log('❌ Database connection failed');
          process.exit(1);
        }
        break;

      case 'help':
      case '--help':
      case '-h':
        showHelp();
        break;

      default:
        console.error(`❌ Unknown command: ${command}`);
        console.log('Use "node scripts/sync-database.js help" for usage information');
        process.exit(1);
    }

    console.log('\n🎉 Operation completed successfully');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Operation failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the main function
main();
