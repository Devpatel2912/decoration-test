#!/usr/bin/env node

/**
 * Migration Creation Script
 * 
 * This script helps create new migration files with proper naming and structure.
 * 
 * Usage:
 * node scripts/create-migration.js "add_user_preferences"
 * node scripts/create-migration.js "modify_inventory_table"
 * node scripts/create-migration.js "create_reports_system"
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const migrationsPath = path.join(__dirname, '..', 'migrations');
const templatePath = path.join(migrationsPath, 'MIGRATION_TEMPLATE.sql');

function getNextMigrationNumber() {
  if (!fs.existsSync(migrationsPath)) {
    fs.mkdirSync(migrationsPath, { recursive: true });
    return '002'; // Start from 002 since 000 and 001 are base schemas
  }

  const files = fs.readdirSync(migrationsPath)
    .filter(file => file.endsWith('.sql') && !file.includes('TEMPLATE'))
    .filter(file => /^\d{3}_/.test(file))
    .sort();

  if (files.length === 0) {
    return '002'; // Start from 002 since 000 and 001 are base schemas
  }

  // Get the highest number
  const lastFile = files[files.length - 1];
  const lastNumber = parseInt(lastFile.substring(0, 3));
  const nextNumber = lastNumber + 1;

  return nextNumber.toString().padStart(3, '0');
}

function createMigration(migrationName) {
  if (!migrationName) {
    console.error('❌ Please provide a migration name');
    console.log('Usage: node scripts/create-migration.js "migration_name"');
    console.log('Examples:');
    console.log('  node scripts/create-migration.js "add_user_preferences"');
    console.log('  node scripts/create-migration.js "modify_inventory_table"');
    process.exit(1);
  }

  // Sanitize migration name
  const sanitizedName = migrationName
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

  if (!sanitizedName) {
    console.error('❌ Invalid migration name. Use only letters, numbers, and underscores.');
    process.exit(1);
  }

  const migrationNumber = getNextMigrationNumber();
  const migrationFileName = `${migrationNumber}_${sanitizedName}.sql`;
  const migrationFilePath = path.join(migrationsPath, migrationFileName);

  // Check if file already exists
  if (fs.existsSync(migrationFilePath)) {
    console.error(`❌ Migration file already exists: ${migrationFileName}`);
    process.exit(1);
  }

  // Read template
  if (!fs.existsSync(templatePath)) {
    console.error('❌ Migration template not found. Please ensure MIGRATION_TEMPLATE.sql exists.');
    process.exit(1);
  }

  let template = fs.readFileSync(templatePath, 'utf8');

  // Replace placeholders
  const currentDate = new Date().toISOString().split('T')[0];
  template = template
    .replace(/\[DESCRIPTIVE_NAME\]/g, sanitizedName.replace(/_/g, ' '))
    .replace(/\[DATE\]/g, currentDate)
    .replace(/\[YOUR_NAME\]/g, process.env.USER || process.env.USERNAME || 'Developer')
    .replace(/\[BRIEF_DESCRIPTION_OF_CHANGES\]/g, `Migration to ${sanitizedName.replace(/_/g, ' ')}`)
    .replace(/\[LIST_ANY_REQUIRED_PREVIOUS_MIGRATIONS\]/g, 'None')
    .replace(/XXX_migration_name/g, migrationFileName.replace('.sql', ''));

  // Write migration file
  fs.writeFileSync(migrationFilePath, template);

  console.log('✅ Migration created successfully!');
  console.log(`📁 File: ${migrationFilePath}`);
  console.log(`🔢 Migration number: ${migrationNumber}`);
  console.log(`📝 Migration name: ${sanitizedName}`);
  console.log('');
  console.log('Next steps:');
  console.log(`1. Edit the migration file: ${migrationFileName}`);
  console.log('2. Add your database changes in the "MIGRATION CHANGES" section');
  console.log('3. Test the migration: node scripts/sync-database.js migrate');
  console.log('4. Run full sync: node scripts/sync-database.js sync');
  console.log('');
  console.log('💡 Tips:');
  console.log('- Use IF NOT EXISTS for CREATE statements');
  console.log('- Use DO blocks for conditional operations');
  console.log('- Always test migrations on a backup first');
  console.log('- Document rollback procedures in the migration file');
}

function listMigrations() {
  console.log('📋 Existing Migrations:');
  console.log('======================');

  if (!fs.existsSync(migrationsPath)) {
    console.log('No migrations directory found.');
    return;
  }

  const files = fs.readdirSync(migrationsPath)
    .filter(file => file.endsWith('.sql') && !file.includes('TEMPLATE'))
    .sort();

  if (files.length === 0) {
    console.log('No migrations found.');
    return;
  }

  files.forEach((file, index) => {
    const number = file.substring(0, 3);
    const name = file.substring(4).replace('.sql', '').replace(/_/g, ' ');
    console.log(`${index + 1}. ${number} - ${name}`);
  });

  console.log('');
  console.log(`Total migrations: ${files.length}`);
}

// Main execution
const args = process.argv.slice(2);
const command = args[0];

if (command === 'list' || command === '--list' || command === '-l') {
  listMigrations();
} else if (command === 'help' || command === '--help' || command === '-h' || !command) {
  console.log(`
🔄 Migration Creation Tool

Usage: node scripts/create-migration.js <migration_name>

Commands:
  <migration_name>    Create a new migration with the given name
  list, -l           List all existing migrations
  help, -h           Show this help message

Examples:
  node scripts/create-migration.js "add_user_preferences"
  node scripts/create-migration.js "modify_inventory_table"
  node scripts/create-migration.js "create_reports_system"
  node scripts/create-migration.js list

Migration Naming Rules:
- Use descriptive names with underscores
- Only letters, numbers, and underscores allowed
- Examples: add_column, modify_table, create_index
- Avoid: spaces, special characters, numbers at start

The script will:
1. Generate the next sequential migration number
2. Create a new migration file from template
3. Replace placeholders with your information
4. Provide next steps and tips
`);
} else {
  createMigration(command);
}
