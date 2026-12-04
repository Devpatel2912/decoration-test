import { google } from 'googleapis';
import './dotenv.js';

/**
 * Returns true if Google Apps Script Web App URL is configured.
 */
export const isAppsScriptConfigured = () => {
  return Boolean(process.env.GOOGLE_APPS_SCRIPT_URL && process.env.GOOGLE_APPS_SCRIPT_URL.trim());
};

/**
 * Returns the configured Google Apps Script Web App URL.
 */
export const getAppsScriptUrl = () => {
  if (!isAppsScriptConfigured()) {
    throw new Error('Google Apps Script URL is not configured (GOOGLE_APPS_SCRIPT_URL).');
  }
  return process.env.GOOGLE_APPS_SCRIPT_URL.trim();
};

/**
 * Validates Google Drive environment configuration.
 * Throws a sanitized error without revealing secret values.
 */
export const verifyGoogleDriveConfig = () => {
  if (isAppsScriptConfigured()) {
    return;
  }

  const missing = [];
  if (!process.env.GOOGLE_CLIENT_ID) missing.push('GOOGLE_CLIENT_ID');
  if (!process.env.GOOGLE_CLIENT_SECRET) missing.push('GOOGLE_CLIENT_SECRET');
  if (!process.env.GOOGLE_REFRESH_TOKEN) missing.push('GOOGLE_REFRESH_TOKEN');
  if (!process.env.GOOGLE_DRIVE_FOLDER_ID) missing.push('GOOGLE_DRIVE_FOLDER_ID');

  if (missing.length > 0) {
    throw new Error(
      `Google Drive configuration error: Missing environment variable(s): ${missing.join(', ')} (or set GOOGLE_APPS_SCRIPT_URL)`
    );
  }
};

/**
 * Returns the configured target folder ID in Google Drive (optional when using Apps Script).
 */
export const getGoogleDriveFolderId = () => {
  let folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!folderId) {
    if (isAppsScriptConfigured()) {
      return null;
    }
    throw new Error('Google Drive folder ID is not configured (GOOGLE_DRIVE_FOLDER_ID).');
  }
  folderId = folderId.trim();

  // If full Drive URL was provided (e.g. https://drive.google.com/drive/folders/ID), extract the ID
  const urlMatch = folderId.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) {
    folderId = urlMatch[1];
  }

  return folderId;
};

let cachedDriveClient = null;

/**
 * Initializes and returns an authenticated Google Drive API v3 client.
 */
export const getGoogleDriveClient = () => {
  verifyGoogleDriveConfig();

  if (cachedDriveClient) {
    return cachedDriveClient;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET.trim();
  const redirectUri = (
    process.env.GOOGLE_REDIRECT_URI || 'https://developers.google.com/oauthplayground'
  ).trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN.trim();

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

  oauth2Client.setCredentials({
    refresh_token: refreshToken,
  });

  cachedDriveClient = google.drive({
    version: 'v3',
    auth: oauth2Client,
  });

  return cachedDriveClient;
};

export default {
  isAppsScriptConfigured,
  getAppsScriptUrl,
  verifyGoogleDriveConfig,
  getGoogleDriveFolderId,
  getGoogleDriveClient,
};
