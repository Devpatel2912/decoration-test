-- Add fcm_token column to users table for Firebase push notifications
ALTER TABLE users ADD COLUMN IF NOT EXISTS fcm_token TEXT DEFAULT NULL;
