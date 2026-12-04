import { Readable } from 'stream';
import {
  getGoogleDriveClient,
  getGoogleDriveFolderId,
  isAppsScriptConfigured,
  getAppsScriptUrl,
} from '../config/googleDrive.js';

/**
 * Calls the deployed Google Apps Script Web App with a JSON payload.
 */
const callAppsScript = async (payload) => {
  const scriptUrl = getAppsScriptUrl();
  const response = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (parseErr) {
    throw new Error(`Invalid response from Google Apps Script (status ${response.status}): ${text.slice(0, 200)}`);
  }

  if (!data.success) {
    throw new Error(data.message || 'Google Apps Script request failed');
  }

  return data;
};

/**
 * Uploads a buffer directly to Google Drive via streaming without writing to local disk.
 *
 * @param {Object} params
 * @param {Buffer} params.buffer - In-memory file buffer
 * @param {string} params.originalname - Original file name
 * @param {string} params.mimetype - Detected MIME type
 * @param {boolean} [params.isPublic=false] - Whether file should be publicly viewable
 * @returns {Promise<Object>} File metadata from Google Drive
 */
export const uploadFileToDrive = async ({
  buffer,
  originalname,
  mimetype,
  folderId,
  isPublic = false,
}) => {
  const sanitizedName = originalname.replace(/[^\w.-]/g, '_');

  if (isAppsScriptConfigured()) {
    const data = await callAppsScript({
      action: 'upload',
      fileName: sanitizedName,
      mimeType: mimetype || 'application/octet-stream',
      base64Data: buffer.toString('base64'),
      folderId: folderId || getGoogleDriveFolderId() || undefined,
      isPublic: Boolean(isPublic),
    });

    return {
      fileId: data.fileId,
      fileName: data.fileName,
      mimeType: data.mimeType,
      size: parseInt(data.size || buffer.length, 10),
      isPublic: Boolean(data.isPublic),
      webViewLink: data.webViewLink,
      webContentLink: data.webContentLink,
      createdAt: data.createdAt,
    };
  }

  const drive = getGoogleDriveClient();
  const targetFolderId = folderId || getGoogleDriveFolderId();

  // Create readable stream from memory buffer
  const bufferStream = Readable.from(buffer);

  const fileMetadata = {
    name: sanitizedName,
    parents: [targetFolderId],
  };

  const media = {
    mimeType: mimetype,
    body: bufferStream,
  };

  const response = await drive.files.create({
    requestBody: fileMetadata,
    media,
    fields: 'id, name, mimeType, size, webViewLink, webContentLink, createdTime',
  });

  const file = response.data;

  // By default, files are strictly private. If explicitly configured, grant public read permission.
  if (isPublic) {
    try {
      await drive.permissions.create({
        fileId: file.id,
        requestBody: {
          role: 'reader',
          type: 'anyone',
        },
      });
      file.isPublic = true;
    } catch (permError) {
      console.warn(`Failed to set public permission for file ${file.id}:`, permError.message);
      file.isPublic = false;
    }
  } else {
    file.isPublic = false;
  }

  return {
    fileId: file.id,
    fileName: file.name,
    mimeType: file.mimeType,
    size: parseInt(file.size || buffer.length, 10),
    isPublic: file.isPublic,
    webViewLink: file.webViewLink,
    webContentLink: file.webContentLink,
    createdAt: file.createdTime,
  };
};

/**
 * Retrieves metadata for a file in Google Drive.
 *
 * @param {string} fileId
 * @returns {Promise<Object>}
 */
export const getFileMetadataFromDrive = async (fileId) => {
  if (isAppsScriptConfigured()) {
    const data = await callAppsScript({ action: 'metadata', fileId });
    return {
      id: data.id,
      name: data.name,
      mimeType: data.mimeType,
      size: data.size,
      webViewLink: data.webViewLink,
      webContentLink: data.webContentLink,
      createdTime: data.createdTime,
      trashed: data.trashed,
    };
  }

  const drive = getGoogleDriveClient();

  const response = await drive.files.get({
    fileId,
    fields: 'id, name, mimeType, size, webViewLink, webContentLink, createdTime, trashed',
  });

  return response.data;
};

/**
 * Retrieves a readable stream for a file from Google Drive to stream through backend.
 *
 * @param {string} fileId
 * @returns {Promise<{ stream: Readable, metadata: Object }>}
 */
export const getFileStreamFromDrive = async (fileId) => {
  if (isAppsScriptConfigured()) {
    const data = await callAppsScript({ action: 'download', fileId });
    const fileBuffer = Buffer.from(data.base64Data, 'base64');
    return {
      stream: Readable.from(fileBuffer),
      metadata: data.metadata,
    };
  }

  const drive = getGoogleDriveClient();

  // First fetch metadata to know content-type and filename
  const metadata = await getFileMetadataFromDrive(fileId);

  const response = await drive.files.get(
    {
      fileId,
      alt: 'media',
    },
    {
      responseType: 'stream',
    }
  );

  return {
    stream: response.data,
    metadata,
  };
};

/**
 * Deletes a file from Google Drive.
 *
 * @param {string} fileId
 * @returns {Promise<void>}
 */
export const deleteFileFromDrive = async (fileId) => {
  if (isAppsScriptConfigured()) {
    await callAppsScript({ action: 'delete', fileId });
    return;
  }

  const drive = getGoogleDriveClient();
  await drive.files.delete({ fileId });
};

/**
 * Verifies connectivity to Google Drive and access to the target folder.
 *
 * @returns {Promise<Object>} Verification status
 */
export const testDriveConnectivity = async () => {
  if (isAppsScriptConfigured()) {
    const data = await callAppsScript({
      action: 'health',
      folderId: getGoogleDriveFolderId() || undefined,
    });
    return {
      connected: true,
      folderId: data.folderId,
      folderName: data.folderName,
      folderMimeType: data.folderMimeType,
    };
  }

  const drive = getGoogleDriveClient();
  const folderId = getGoogleDriveFolderId();

  // Check folder existence & access
  const folder = await drive.files.get({
    fileId: folderId,
    fields: 'id, name, mimeType',
  });

  return {
    connected: true,
    folderId: folder.data.id,
    folderName: folder.data.name,
    folderMimeType: folder.data.mimeType,
  };
};

/**
 * Finds an existing folder by name under the specified parent, or creates it if not found.
 *
 * @param {string} folderName - Name of the folder
 * @param {string} [parentFolderId] - Parent folder ID (defaults to GOOGLE_DRIVE_FOLDER_ID)
 * @returns {Promise<string>} The folder ID
 */
export const findOrCreateFolder = async (folderName, parentFolderId) => {
  if (isAppsScriptConfigured()) {
    const data = await callAppsScript({
      action: 'findOrCreateFolder',
      folderName: folderName || 'Unnamed',
      parentFolderId: parentFolderId || getGoogleDriveFolderId() || undefined,
    });
    return data.folderId;
  }

  const drive = getGoogleDriveClient();
  const parentId = parentFolderId || getGoogleDriveFolderId();
  const sanitizedName = (folderName || 'Unnamed').replace(/'/g, "\\'");

  const query = `name = '${sanitizedName}' and '${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const listRes = await drive.files.list({
    q: query,
    fields: 'files(id, name)',
    spaces: 'drive',
  });

  if (listRes.data.files && listRes.data.files.length > 0) {
    return listRes.data.files[0].id;
  }

  const createRes = await drive.files.create({
    requestBody: {
      name: folderName || 'Unnamed',
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    },
    fields: 'id, name',
  });

  return createRes.data.id;
};

/**
 * Ensures the hierarchy: Drive Root -> [Event Name] -> [Year]
 * Returns the Year folder ID where files should be uploaded.
 *
 * @param {string} eventName
 * @param {string} yearName
 * @returns {Promise<{ eventFolderId: string, yearFolderId: string }>}
 */
export const getOrCreateEventYearFolder = async (eventName, yearName) => {
  if (isAppsScriptConfigured()) {
    const data = await callAppsScript({
      action: 'getOrCreateEventYearFolder',
      eventName: eventName || 'Unnamed Event',
      yearName: yearName || 'General',
      rootFolderId: getGoogleDriveFolderId() || undefined,
    });
    return {
      eventFolderId: data.eventFolderId,
      yearFolderId: data.yearFolderId,
    };
  }

  const rootFolderId = getGoogleDriveFolderId();
  const eventFolderId = await findOrCreateFolder(eventName || 'Unnamed Event', rootFolderId);
  const yearFolderId = await findOrCreateFolder(yearName || 'General', eventFolderId);

  return {
    eventFolderId,
    yearFolderId,
  };
};

export default {
  uploadFileToDrive,
  findOrCreateFolder,
  getOrCreateEventYearFolder,
  getFileMetadataFromDrive,
  getFileStreamFromDrive,
  deleteFileFromDrive,
  testDriveConnectivity,
};
