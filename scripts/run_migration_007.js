// Run migration: adds fcm_token column to users
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import pool from '../config/db.js';

const sql = `ALTER TABLE users ADD COLUMN IF NOT EXISTS fcm_token TEXT DEFAULT NULL;`;

try {
  const client = await pool.connect();
  await client.query(sql);
  client.release();
  console.log('✅ Migration 007: fcm_token column added to users table');
} catch (e) {
  console.error('❌ Migration 007 failed:', e.message);
} finally {
  await pool.end();
}
